"""Build the Netlify (login) version of the playbook into netlify-app/public.

Input: build/site (run tools/build_site.py first). Audio for the changed slides 23-25
is reused from netlify-app/a-login; new or changed lines are generated with tools/gen.py.
"""
import json, os, re, shutil, subprocess
N = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(N)
SITE = ROOT + '/build/site'
W = ROOT + '/build/nf'          # working folder: src.html, dur.json, a/
os.makedirs(W, exist_ok=True)
s = open(SITE + '/index.html').read()

def R(a, b):
    global s
    assert s.count(a) == 1, (s.count(a), a[:80])
    s = s.replace(a, b)

# 1) quiz logic: keep data + helpers (up to shuf), swap the rest for the server client
i = s.index('/* ---------- Daily quiz')
j = s.index('\n', s.index('const shuf=', i)) + 1
k = s.index('/* inspector challenge */', j)
s = s[:j] + open(N + '/dq_nf.js').read() + '\n' + s[k:]

# 2) slides 24-26 markup
i = s.index('<section class="s eod" id="dqs">')
j = s.index('</main>', i)
prize = re.search(r'<div class="card prz">.*?</p></div>', s[i:j], re.S).group(0)
s = s[:i] + '''<section class="s eod" id="dqs"><div class="in">
<div class="tag">Daily quiz · 20 tanong</div>
<h2>Daily Quiz ng Unit Handler</h2>
<p>Iba-iba ang 20 tanong <b>araw-araw</b> at <b>bawat tao</b>. Inuuna ang mga namali mo dati, para lahat ng parte ng sistema ay maalala mo.</p>
''' + prize + '''
<div class="card" id="dqauth" hidden>
<div class="seg" id="autab"><button type="button" data-t="l" class="on">Mag-login</button><button type="button" data-t="s">Mag-sign up</button></div>
<form id="fl" class="af">
<label class="pl">Email <input id="le" type="email" autocomplete="username" inputmode="email" required></label>
<label class="pl">Password <input id="lp" type="password" autocomplete="current-password" required></label>
<button class="copy" type="submit">Mag-login</button></form>
<form id="fs" class="af" hidden>
<label class="pl">Buong pangalan <input id="sn" type="text" maxlength="40" autocomplete="name" placeholder="Pangalan at apelyido" required style="text-transform:none"></label>
<label class="pl">Email <input id="se" type="email" autocomplete="email" inputmode="email" required></label>
<label class="pl">Mobile number <input id="sm" type="tel" inputmode="tel" maxlength="16" autocomplete="tel" placeholder="09XX XXX XXXX" required></label>
<label class="pl">Password <input id="sp" type="password" autocomplete="new-password" minlength="8" placeholder="8 letra o numero pataas" required></label>
<label class="pl">Ulitin ang password <input id="sp2" type="password" autocomplete="new-password" minlength="8" required></label>
<p class="tapnote" style="margin:0;text-align:left">Pangalan at score lang ang makikita sa ranking. Hindi ipapakita ang email at mobile number mo.</p>
<button class="copy" type="submit">Gumawa ng account</button></form>
<div class="fb no ferr" role="alert"></div>
<p class="tapnote" style="margin:0">Nakalimutan ang password? Sabihan ang admin para i-reset.</p>
</div>
<div class="note" id="dqload">Naglo-load…</div>
<div class="dqbar" id="dqbar" hidden></div>
<div id="dqq" class="dqlist"></div>
<div class="score" id="dqend" hidden></div>
<button class="lnk" type="button" id="dqout" hidden>Mag-logout</button>
</div></section>

<section class="s eod" id="dqr"><div class="in">
<div class="tag">Resulta at premyo</div>
<h2>Resulta mo ngayong araw</h2>
<div id="dqres" class="dqres"></div>
</div></section>

<section class="s eod" id="rks"><div class="in">
<div class="tag">Ranking</div>
<h2>Ranking ng Unit Handler</h2>
<p>Automatic na pumapasok dito ang unang subok ng bawat isa kada araw.</p>
<div class="seg" id="rkv"><button type="button" data-v="m" class="on">Ngayong buwan</button><button type="button" data-v="d">Ngayong araw</button><button type="button" data-v="a">Lahat</button></div>
<div id="rkl" class="rkl"></div>
<div id="rkm"></div>
<p class="tapnote" id="rku"></p>
<details class="card mgr" id="adm" hidden><summary>Para sa admin</summary>
<label class="pl">Ipakita <select id="admv"><option value="d">Ngayong araw</option><option value="m">Ngayong buwan</option><option value="a">Lahat</option></select></label>
<div id="adml" class="adl"></div>
<div id="admu" class="adl"></div>
<form id="admrf" class="af"><div class="lbl">I-reset ang password ng staff</div>
<label class="pl">Email <input id="are" type="email" required></label>
<label class="pl">Bagong password <input id="arp" type="text" minlength="8" autocomplete="off" required></label>
<button class="copy" type="submit">I-reset ang password</button></form>
<div class="fb" id="admo"></div>
</details>
</div></section>

''' + s[j:]

# 3) css
R('.snd p{margin:0 0 10px;font-size:14.5px}', '''.snd p{margin:0 0 10px;font-size:14.5px}
.af{display:flex;flex-direction:column;gap:10px;margin-top:12px}.af .copy{align-self:stretch}#dqauth{display:flex;flex-direction:column;gap:10px}#dqauth[hidden]{display:none}
.pl select{height:44px;border-radius:10px;border:1px solid #333;background:#111;color:#fff;padding:0 10px;font-size:16px}
.dqbar .sv{color:var(--mut);font-size:12px}.dqbar .sv.er{color:#ff8a8a}
.adl{display:flex;flex-direction:column;gap:6px;margin:10px 0}.adr{display:flex;align-items:center;gap:10px;justify-content:space-between;padding:9px 10px;border:1px solid #2c2c2c;border-radius:10px;background:#141414}
.adr div{display:flex;flex-direction:column;gap:2px;min-width:0}.adr div span{font-size:12px;color:var(--mut);overflow-wrap:anywhere}.adr em{font-style:normal;font-size:12.5px;color:var(--mut);flex:none}.adr em.tk{color:#34D399}
.pay{flex:none;min-height:40px;padding:0 12px;border-radius:9px;border:1.5px solid #F5B800;background:none;color:#F5B800;font-weight:800;font-size:13px}.pay.on{background:#34D399;border-color:#34D399;color:#000}''')

# 4) narration for the login version
R('"Daily quiz na! Mag-sign up muna gamit ang buong pangalan at mobile number mo.', '"Daily quiz na! Mag-login muna, o mag-sign up gamit ang email at password mo.')
R('Balikan ang mga mali, tapos i-copy ang result at i-send sa group chat para sa premyo at ranking.', 'Balikan ang mga mali. Naka-save na ang result mo at automatic na nasa ranking.')
R('Ina-update ito ng manager mula sa mga result sa group chat.', 'Automatic itong nag-a-update tuwing may natapos na quiz.')

# 5) assets + audio for changed lines
P = N + '/public'
if os.path.isdir(P): shutil.rmtree(P)
shutil.copytree(SITE, P, ignore=shutil.ignore_patterns('t_pub.html', '*.pre-*', 'index.html'))
if os.path.isdir(W + '/a'): shutil.rmtree(W + '/a')
os.makedirs(W + '/a')
for f in os.listdir(SITE + '/a'):
    if not re.match(r'2[345]_', f): shutil.copy(SITE + '/a/' + f, W + '/a/' + f)
for f in os.listdir(N + '/a-login'): shutil.copy(N + '/a-login/' + f, W + '/a/' + f)
open(W + '/src.html', 'w').write(s)
subprocess.run(['python3', ROOT + '/tools/gen.py'], check=True, env={**os.environ, 'SRC': W + '/src.html', 'ADIR': W + '/a', 'DURF': W + '/dur.json'}, stdout=subprocess.DEVNULL)
for f in os.listdir(W + '/a'):
    if re.match(r'2[345]_', f): shutil.copy(W + '/a/' + f, N + '/a-login/' + f)
dur = json.load(open(W + '/dur.json'))
s = re.sub(r'const DUR=\[.*?\];', 'const DUR=' + json.dumps(dur, separators=(',', ':')) + ';', s, count=1, flags=re.S)
shutil.rmtree(P + '/a'); shutil.copytree(W + '/a', P + '/a')
assert 'claude' not in re.sub(r'window\.claude', '', s).lower()
open(P + '/index.html', 'w').write(s)
print('ok', len(dur), 'files', sum(len(f) for _, _, f in os.walk(P)))
