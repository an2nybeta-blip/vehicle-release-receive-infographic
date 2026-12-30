"""Build the shareable site (build/site) from playbook/index.html.

build/site is what gets published (claude.ai artifact) and the input of netlify-app/build_nf.py.
Run tools/gen.py first if narration text changed (it refreshes playbook/a and playbook/dur.json).
"""
import json, os, re, shutil
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PB = os.path.join(ROOT, 'playbook')
OUT = os.path.join(ROOT, 'build', 'site')

dur = json.load(open(os.path.join(PB, 'dur.json')))
p = os.path.join(PB, 'index.html')
s = open(p).read()
s = re.sub(r'const DUR=\[.*?\];', 'const DUR=' + json.dumps(dur, separators=(',', ':')) + ';', s, count=1, flags=re.S)
open(p, 'w').write(s)

head = open(os.path.join(PB, 'site-head.html')).read().rstrip('\n')
t = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s).replace('<link rel="artifact-thumbnail" href="thumb.png">\n', '')
t = re.sub(r'<title>[^<]*</title>', lambda m: head, t, count=1)
t = t.replace('https://claude.ai/artifact/3f3nmYkttxiXBdNmzbX1Zy', 'https://easyride-playbook.netlify.app/').replace('sa app na ito.', 'sa browser na ito.')
assert 'claude' not in re.sub(r'window\.claude', '', t).lower()

if os.path.isdir(OUT): shutil.rmtree(OUT)
os.makedirs(OUT)
open(os.path.join(OUT, 'index.html'), 'w').write(t)
for d in ('img', 'a'): shutil.copytree(os.path.join(PB, d), os.path.join(OUT, d))
for f in os.listdir(os.path.join(PB, 'icons')): shutil.copy(os.path.join(PB, 'icons', f), OUT)
print('ok', len(dur))
