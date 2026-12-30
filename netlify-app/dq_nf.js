// ---- server-backed quiz (Netlify build). QB, BY, CN, esc, h32, rng, shuf, PRIZE, PASS, TOTAL come from above.
const today=()=>{try{return new Date().toLocaleDateString('en-CA',{timeZone:'Asia/Manila'})}catch(e){return new Date().toISOString().slice(0,10)}};
const hm=ts=>{try{return new Date(ts).toLocaleTimeString('en-US',{timeZone:'Asia/Manila',hour:'numeric',minute:'2-digit'})}catch(e){return ''}};
const fmt=sec=>Math.floor(sec/60)+'m '+(sec%60)+'s';
const peso=n=>'₱'+n;
const prizeOf=(s,critOk)=>{if(!critOk)return 0;for(const [n,p] of PRIZE)if(s>=n)return p;return 0};
const LS={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,v)}catch(e){}}};
let TOK=LS.get('ertok'),ME=null,DAY=null,HIST=[],PR=null,RK=null,rkView='m',rkOpen={},ADM=null;
const qs=document.getElementById('dqs'),rs=document.getElementById('dqr'),rkS=document.getElementById('rks');if(!qs||!rs||!rkS)return;
const $q=s=>qs.querySelector(s);
const authC=$q('#dqauth'),fl=$q('#fl'),fs=$q('#fs'),fe=$q('#dqauth .ferr'),load=$q('#dqload'),bar=$q('#dqbar'),box=$q('#dqq'),end=$q('#dqend'),out=$q('#dqout'),res=rs.querySelector('#dqres');
qs._pending=()=>!(DAY&&DAY.done);

async function api(path,body){
  let r;try{r=await fetch('/api'+path,{method:body?'POST':'GET',headers:Object.assign({'content-type':'application/json'},TOK?{authorization:'Bearer '+TOK}:{}),body:body?JSON.stringify(body):undefined})}
  catch(e){throw new Error('Walang internet o hindi maka-connect. Subukan ulit.')}
  let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&TOK&&path!=='/login'){signOut();throw new Error('Mag-login ulit.')}
  if(!r.ok)throw new Error(j.error||'May error. Subukan ulit.');
  return j;
}
// ---------- auth ----------
function showAuth(){authC.hidden=false;load.hidden=true;bar.hidden=true;box.innerHTML='';end.hidden=true;out.hidden=true;results();rkRender()}
qs.querySelectorAll('#autab button').forEach(b=>b.addEventListener('click',()=>{qs.querySelectorAll('#autab button').forEach(x=>x.classList.toggle('on',x===b));fl.hidden=b.dataset.t!=='l';fs.hidden=b.dataset.t!=='s';fe.textContent=''}));
async function doAuth(form,path,body){const btn=form.querySelector('button[type=submit]'),t=btn.textContent;btn.disabled=true;btn.textContent='Sandali…';fe.textContent='';
  try{const j=await api(path,body);TOK=j.token;LS.set('ertok',TOK);ME=j.user;form.reset();authC.hidden=true;snd('pt');await boot()}catch(e){fe.textContent=e.message}finally{btn.disabled=false;btn.textContent=t}}
fl.addEventListener('submit',e=>{e.preventDefault();doAuth(fl,'/login',{email:fl.querySelector('#le').value,password:fl.querySelector('#lp').value})});
fs.addEventListener('submit',e=>{e.preventDefault();const g=id=>fs.querySelector(id).value;
  if(g('#sp')!==g('#sp2')){fe.textContent='Hindi magkapareho ang password.';return}
  doAuth(fs,'/signup',{name:g('#sn'),email:g('#se'),mobile:g('#sm'),password:g('#sp')})});
function signOut(){TOK=null;ME=null;DAY=null;PR=null;RK=null;ADM=null;LS.set('ertok',null);showAuth()}
out.addEventListener('click',signOut);

async function boot(){
  if(!TOK){showAuth();return}
  load.hidden=false;load.textContent='Naglo-load ng quiz…';authC.hidden=true;
  try{const j=await api('/today');ME=j.user;DAY=j.day;HIST=j.hist||[];load.hidden=true;render();loadRank()}
  catch(e){if(TOK){load.textContent=e.message+' ';const b=document.createElement('button');b.type='button';b.className='lnk';b.textContent='Subukan ulit';b.onclick=boot;load.appendChild(b)}}
}
// ---------- quiz ----------
function perm(qid,n){return shuf([...Array(n).keys()],rng(h32(DAY.d+'|'+ME.id+'|'+qid+(PR?'|p'+PR.r:''))))}
function curAns(){return PR?PR.ans:DAY.ans}
function render(){
  bar.hidden=false;out.hidden=false;const A=curAns();
  box.innerHTML=DAY.ids.map((qid,i)=>{const q=BY[qid];if(!q)return '';const pm=perm(qid,q.o.length);
    return '<div class="qz dq" data-i="'+i+'" data-q="'+qid+'"><div class="dqh"><span class="qcat">'+esc(CN[q.cat])+'</span>'+(q.c?'<span class="crit">CRITICAL</span>':'')+'</div><b>'+(i+1)+'. '+esc(q.q)+'</b>'+
    (q.img?'<figure class="qf"><img class="qi" src="'+q.img+'" alt="'+esc(q.cap)+'" loading="lazy"><figcaption>'+esc(q.cap)+'</figcaption></figure>':'')+
    '<div class="opts">'+pm.map(k=>'<button type="button" data-k="'+k+'">'+esc(q.o[k])+'</button>').join('')+'</div><div class="fb"></div></div>'}).join('');
  box.querySelectorAll('.dq').forEach(el=>{const qid=el.dataset.q;
    el.querySelectorAll('.opts button').forEach(b=>b.addEventListener('click',()=>answer(el,qid,+b.dataset.k)));
    if(A[qid]!==undefined)show(el,qid,A[qid],false)});
  upd();if(!PR&&DAY.done)finish(false);else{end.hidden=true;results()}
}
function show(el,qid,k,fresh){const q=BY[qid],ok=k===0;
  el.querySelectorAll('.opts button').forEach(b=>{const bk=+b.dataset.k;b.disabled=true;if(bk===0)b.classList.add('right');else if(bk===k)b.classList.add('wrong')});
  const fb=el.querySelector('.fb');fb.className='fb '+(ok?'ok2':'no');fb.textContent=(ok?'Tama! ':'Hindi. ')+q.why;
  if(q.ans&&!el.querySelector('.qa')){const im=new Image();im.className='qa';im.src=q.ans;im.alt='Halimbawa ng tama';fb.after(im)}
  if(!ok&&!el.querySelector('.bk')){const b=document.createElement('button');b.type='button';b.className='bk';b.textContent='Balikan ang slide ↗';b.addEventListener('click',()=>jump(q.sl));el.appendChild(b)}
  if(fresh)snd(ok?'ok':'no');
}
let SQ=[],sending=false,saveErr='';
function answer(el,qid,k){const A=curAns();if(A[qid]!==undefined||(!PR&&DAY.done))return;A[qid]=k;show(el,qid,k,true);
  if(PR){upd();if(Object.keys(PR.ans).length===DAY.ids.length)finishPractice();return}
  SQ.push({qid,k});upd();flush();
}
async function flush(){if(sending||!SQ.length)return;sending=true;
  while(SQ.length){const a=SQ[0];
    try{const j=await api('/answer',a);SQ.shift();saveErr='';const local=DAY.ans;DAY=j.day;Object.assign(DAY.ans,local,DAY.ans);if(j.hist)HIST=j.hist}
    catch(e){saveErr=e.message;upd();sending=false;setTimeout(flush,4000);return}}
  sending=false;upd();if(DAY.done&&!PR)finish(true);
}
function tally(A){let s=0;DAY.ids.forEach(q=>{if(A[q]===0)s++});return s}
function upd(){const A=curAns(),n=Object.keys(A).length;
  bar.innerHTML='<span>👤 <b>'+esc(ME.n)+'</b></span><span>'+n+' / '+DAY.ids.length+' nasagot</span><span>✓ '+tally(A)+'</span>'+(PR?'<span class="prac">Practice</span>':'')+
  (SQ.length||saveErr?'<span class="sv'+(saveErr?' er':'')+'">'+(saveErr?'Hindi pa na-save, susubukan ulit':'Sine-save…')+'</span>':'');}
function finish(fresh){const ok=DAY.s>=PASS&&DAY.cr===DAY.ct,pz=prizeOf(DAY.s,DAY.cr===DAY.ct);
  end.hidden=false;end.className='score'+(ok?'':' fail');
  end.textContent='Opisyal: '+DAY.s+' / '+TOTAL+' · '+(ok?'PASADO':'HINDI PA PASADO')+(pz?' · '+peso(pz):'');
  results();if(fresh){snd(ok?'all':'no');resume(qs);loadRank()}}
function finishPractice(){const s=tally(PR.ans);end.hidden=false;end.className='score';end.textContent='Practice: '+s+' / '+TOTAL+' · Opisyal pa rin: '+DAY.s+' / '+TOTAL;snd(s===TOTAL?'all':'ok')}
function results(){
  if(!ME){res.innerHTML='<div class="note">Mag-login at tapusin ang <b>Daily Quiz</b> sa naunang slide. Lalabas dito ang score, premyo at mga babalikan mo.</div>';return}
  if(!DAY||!DAY.done){res.innerHTML='<div class="note">Tapusin muna ang <b>Daily Quiz</b> sa naunang slide. Lalabas dito ang score, premyo at mga babalikan mo.</div>';return}
  const cok=DAY.cr===DAY.ct,ok=DAY.s>=PASS&&cok,pz=prizeOf(DAY.s,cok),miss=DAY.m||[];
  const byF={};CATS.forEach(c=>byF[c[0]]=[0,0]);DAY.ids.forEach(q=>{if(!BY[q])return;byF[BY[q].cat][1]++;if(!miss.includes(q))byF[BY[q].cat][0]++});
  let streak=0;for(let i=HIST.length-1;i>=0;i--){const h=HIST[i];if(h.s>=PASS&&h.c)streak++;else break}
  res.innerHTML='<div class="dqbig '+(ok?'ok':'no')+'"><div class="n">'+DAY.s+'<small>/'+TOTAL+'</small></div><div><b>'+(ok?'PASADO':'HINDI PA PASADO')+'</b><span>'+Math.round(DAY.s/TOTAL*100)+'% · Critical '+DAY.cr+'/'+DAY.ct+' · '+fmt(DAY.sec||0)+'</span></div><div class="pz">'+(pz?peso(pz):'₱0')+'<small>premyo</small></div></div>'+
  (!cok?'<div class="note stop"><b>May mali sa CRITICAL.</b> Kahit mataas ang score, walang premyo. Ito ang mga bagay na may epekto sa pera o kaligtasan.</div>':(!ok?'<div class="note warn">Kailangan ng <b>'+PASS+' / '+TOTAL+'</b> (85%) para pumasa. Balikan ang mga mali sa ibaba.</div>':''))+
  '<div class="card snd"><div class="lbl">Naka-save na ang result mo</div><p>Automatic na itong nasa <b>Ranking</b>. Ang admin ang magbabayad ng premyo.</p><div class="abtn"><button class="copy" type="button" id="dqrk">Tingnan ang ranking ↓</button></div></div>'+
  '<div class="card"><div class="lbl">Score sa bawat bahagi</div>'+CATS.map(([c,n])=>{const [a,b]=byF[c];return '<div class="cb"><span>'+esc(n)+'</span><i><b style="width:'+(b?a/b*100:0)+'%" class="'+(a===b?'f':'')+'"></b></i><em>'+a+'/'+b+'</em></div>'}).join('')+'</div>'+
  (miss.length?'<div class="card"><div class="lbl">Balikan ang mga ito</div>'+miss.filter(q=>BY[q]).map(q=>{const x=BY[q];return '<div class="ms"><b>'+esc(x.q)+'</b><span>Tamang sagot: '+esc(x.o[0])+'</span><button type="button" class="bk" data-s="'+x.sl+'">Balikan ang slide ↗</button></div>'}).join('')+'</div>':'<div class="ok"><b>Perfect!</b> Walang mali. Galing, ka-EasyRide!</div>')+
  '<div class="card"><div class="lbl">Huling 7 araw'+(streak>1?' · 🔥 '+streak+' araw na sunod-sunod pasado':'')+'</div><div class="hs">'+HIST.map(h=>'<span class="'+(h.s>=PASS&&h.c?'p':'f')+'"><b>'+h.s+'</b>'+esc(h.d.slice(5))+'</span>').join('')+'</div></div>'+
  '<div class="abtn"><button class="copy ghost" type="button" id="dqpr">Practice ulit</button></div>'+
  '<p class="tapnote">Ang <b>unang subok</b> lang sa araw ang opisyal at may premyo. Hindi na-sa-save ang practice. Bukas, bagong 20 tanong.</p>';
  res.querySelectorAll('.bk[data-s]').forEach(b=>b.addEventListener('click',()=>jump(+b.dataset.s)));
  res.querySelector('#dqrk').addEventListener('click',()=>jump(rkS));
  res.querySelector('#dqpr').addEventListener('click',()=>{PR={ans:{},r:(PR?PR.r:0)+1};render();jump(qs)});
}
function jump(s){const el=typeof s==='number'?slides[s]:s;deck.scrollTo({top:el.offsetTop,behavior:'smooth'})}

// ---------- ranking ----------
const rkL=rkS.querySelector('#rkl'),rkM=rkS.querySelector('#rkm'),rkU=rkS.querySelector('#rku'),adm=rkS.querySelector('#adm');
async function loadRank(){if(!TOK)return;rkU.textContent='Naglo-load…';try{RK=await api('/ranking');rkRender();if(ME&&ME.admin)loadAdmin()}catch(e){rkU.textContent=e.message}}
function rkRows(v){if(!RK)return[];const d=RK.today||today();return RK.r.filter(x=>v==='a'?true:v==='d'?x.d===d:x.d.slice(0,7)===d.slice(0,7))}
function rkAgg(rows){const m={};rows.forEach(x=>{const a=m[x.k]||(m[x.k]={k:x.k,n:x.n,t:0,sum:0,perf:0,pass:0,pz:0,sec:0,days:[]});
  const cok=x.cr===x.ct;a.n=x.n;a.t++;a.sum+=x.s;if(x.s===TOTAL&&cok)a.perf++;if(x.s>=PASS&&cok)a.pass++;a.pz+=prizeOf(x.s,cok);a.sec+=x.sec||0;a.days.push(x)});
  return Object.values(m).map(a=>(a.avg=a.sum/(a.t*TOTAL)*100,a.days.sort((p,q)=>p.d<q.d?1:-1),a)).sort((p,q)=>q.avg-p.avg||q.t-p.t||q.pz-p.pz||p.sec-q.sec)}
function rkRender(){
  adm.hidden=!(ME&&ME.admin);
  if(!ME){rkL.innerHTML='<div class="rke">Mag-login sa Daily Quiz para makita ang ranking.</div>';rkM.innerHTML='';rkU.textContent='';return}
  if(!RK){rkL.innerHTML='<div class="rke">Naglo-load ng ranking…</div>';return}
  const rows=rkRows(rkView);
  if(!rows.length){rkL.innerHTML='<div class="rke">Wala pang result '+(rkView==='d'?'ngayong araw':rkView==='m'?'ngayong buwan':'')+'. Tapusin ang Daily Quiz para mapasama dito.</div>';rkM.innerHTML=''}
  else{const ag=rkAgg(rows);
    rkL.innerHTML=ag.map((a,i)=>{const day=rkView==='d',x=a.days[0],cok=x.cr===x.ct;
      const big=day?x.s+'<small>/ '+TOTAL+'</small>':Math.round(a.avg)+'%<small>average</small>';
      const sub=day?(x.s>=PASS&&cok?'Pasado':'Hindi pasado')+' · '+fmt(x.sec||0)+' · '+(prizeOf(x.s,cok)?peso(prizeOf(x.s,cok)):'walang premyo')
        :a.t+' take · '+a.pass+' pasado'+(a.perf?' · '+a.perf+' perfect':'')+' · '+peso(a.pz);
      return '<div class="rk'+(i<3?' rkg'+(i+1):'')+(a.k===ME.id?' you':'')+'" data-k="'+esc(a.k)+'"><button type="button" aria-expanded="'+(!!rkOpen[a.k])+'"><span class="rn">'+(i+1)+'</span><span class="nm"><b>'+esc(a.n)+(a.k===ME.id?'<span class="me">IKAW</span>':'')+'</b><span>'+sub+'</span></span><span class="sc">'+big+'</span></button>'+
      (rkOpen[a.k]?'<ul>'+a.days.map(y=>{const ok=y.s>=PASS&&y.cr===y.ct,z=prizeOf(y.s,y.cr===y.ct);return '<li class="'+(ok?'':'f')+'"><span>'+esc(y.d)+'</span><span>'+y.s+'/'+TOTAL+' · '+(y.m.length?y.m.length+' mali':'perfect')+' · '+(z?peso(z):'₱0')+(z&&y.paid?' ✓ bayad':'')+'</span></li>'}).join('')+'</ul>':'')+'</div>'}).join('');
    rkL.querySelectorAll('.rk>button').forEach(b=>b.addEventListener('click',()=>{const k=b.parentNode.dataset.k;rkOpen[k]=!rkOpen[k];rkRender()}));
    const cnt={};rows.forEach(x=>x.m.forEach(q=>{if(BY[q])cnt[q]=(cnt[q]||0)+1}));const top=Object.entries(cnt).sort((p,q)=>q[1]-p[1]).slice(0,5);
    rkM.innerHTML=top.length?'<div class="card"><div class="lbl">Pinakamadalas na mali</div><ol class="rkx">'+top.map(([q,n])=>'<li>'+esc(BY[q].q)+' <b>'+n+'×</b></li>').join('')+'</ol></div>':'';
  }
  const tot=rows.reduce((a,x)=>a+prizeOf(x.s,x.cr===x.ct),0);
  rkU.innerHTML='Updated '+esc(hm(Date.now()))+(rows.length?' · Kabuuang premyo: '+peso(tot):'')+' · <button type="button" class="lnk" id="rkre">I-refresh</button>';
  rkU.querySelector('#rkre').addEventListener('click',loadRank);
}
rkS.querySelectorAll('#rkv button').forEach(b=>b.addEventListener('click',()=>{rkView=b.dataset.v;rkS.querySelectorAll('#rkv button').forEach(x=>x.classList.toggle('on',x===b));rkRender()}));
new IntersectionObserver(es=>{if(es.some(e=>e.isIntersecting))loadRank()},{root:deck,threshold:.3}).observe(rkS);

// ---------- admin ----------
async function loadAdmin(){try{ADM=await api('/admin');admRender()}catch(e){adm.querySelector('#admo').textContent=e.message}}
function admRender(){if(!ADM)return;const d=today(),A=adm.querySelector('#adml'),U=adm.querySelector('#admu'),sel=adm.querySelector('#admv').value;
  const rows=ADM.results.filter(x=>sel==='d'?x.d===d:sel==='m'?x.d.slice(0,7)===d.slice(0,7):true).sort((p,q)=>p.d<q.d?1:p.d>q.d?-1:q.s-p.s);
  const unpaid=rows.filter(x=>x.pz&&!x.paid).reduce((a,x)=>a+x.pz,0);
  A.innerHTML=(rows.length?rows.map(x=>'<div class="adr"><div><b>'+esc(x.n)+'</b><span>'+esc(x.d)+' · '+esc(hm(x.t1))+' · '+x.s+'/'+TOTAL+' · Critical '+x.cr+'/'+x.ct+' · '+fmt(x.sec||0)+'</span></div>'+
    (x.pz?'<button type="button" class="pay'+(x.paid?' on':'')+'" data-key="'+esc(x.d+'/'+x.id)+'">'+peso(x.pz)+(x.paid?' ✓ Bayad na':' · Bayaran')+'</button>':'<em>walang premyo</em>')+'</div>').join(''):'<div class="rke">Wala pang result.</div>')+
    (unpaid?'<p class="tapnote">Hindi pa bayad: <b>'+peso(unpaid)+'</b></p>':'');
  A.querySelectorAll('.pay').forEach(b=>b.addEventListener('click',async()=>{const on=!b.classList.contains('on');b.disabled=true;
    try{await api('/admin/paid',{key:b.dataset.key,paid:on});const x=ADM.results.find(r=>r.d+'/'+r.id===b.dataset.key);if(x)x.paid=on;admRender();loadRank()}catch(e){adm.querySelector('#admo').textContent=e.message;b.disabled=false}}));
  const took={};ADM.results.filter(x=>x.d===d).forEach(x=>took[x.id]=1);
  U.innerHTML='<div class="lbl">Mga staff ('+ADM.users.length+') · '+Object.keys(took).length+' ang nag-quiz ngayong araw</div>'+ADM.users.sort((p,q)=>p.n<q.n?-1:1).map(u=>'<div class="adr"><div><b>'+esc(u.n)+'</b><span>'+esc(u.email)+' · '+esc(u.mob)+'</span></div><em class="'+(took[u.id]?'tk':'')+'">'+(took[u.id]?'✓ nag-quiz':'hindi pa')+'</em></div>').join('');
}
adm.querySelector('#admv').addEventListener('change',admRender);
adm.querySelector('#admrf').addEventListener('submit',async e=>{e.preventDefault();const o=adm.querySelector('#admo'),em=adm.querySelector('#are').value,pw=adm.querySelector('#arp').value;o.className='fb';o.textContent='Sandali…';
  try{await api('/admin/reset',{email:em,password:pw});o.className='fb ok2';o.textContent='✓ Napalitan ang password ng '+em+'. Ibigay sa staff ang bagong password.';e.target.reset()}catch(err){o.className='fb no';o.textContent=err.message}});

boot();
})();
