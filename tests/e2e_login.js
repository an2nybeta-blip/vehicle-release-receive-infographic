const {chromium,devices}=require('playwright');const SH=require('path').join(__dirname,'..','build','shots','nf')+'/';require('fs').mkdirSync(SH,{recursive:true});
const U='http://localhost:8890/';
(async()=>{const b=await chromium.launch();const errs=[];
const to=async(p,id,f=0)=>{await p.evaluate(([id,f])=>{const d=document.getElementById('deck'),s=document.getElementById(id);d.scrollTo({top:s.offsetTop+f*Math.max(0,s.offsetHeight-d.clientHeight)})},[id,f]);await p.waitForTimeout(700)};
async function page(){const c=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await c.newPage();p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push('console:'+m.text())});await p.goto(U);await p.tap('#skip');return {c,p}}
async function signup(p,n,e,m,pw){await to(p,'dqs',.3);await p.click('#autab button[data-t=s]');await p.fill('#sn',n);await p.fill('#se',e);await p.fill('#sm',m);await p.fill('#sp',pw);await p.fill('#sp2',pw);await p.click('#fs button[type=submit]');await p.waitForSelector('#dqq .dq',{timeout:8000})}
async function answerAll(p,wrong){await p.evaluate(w=>{document.querySelectorAll('#dqq .dq').forEach((el,i)=>{const bs=[...el.querySelectorAll('.opts button')];(w.includes(i)?bs.find(b=>b.dataset.k!=='0'):bs.find(b=>b.dataset.k==='0')).click()})},wrong);await p.waitForFunction(()=>!document.getElementById('dqend').hidden,null,{timeout:15000})}
// 1: staff A signs up, screenshot auth
let A=await page();await to(A.p,'dqs',.4);await A.p.screenshot({path:SH+'a_auth.png'});
await A.p.click('#autab button[data-t=s]');await A.p.waitForTimeout(200);await A.p.screenshot({path:SH+'b_signup.png'});
await signup(A.p,'Ana Cruz','ana@test.ph','0917 111 2222','anapass1');
await A.p.screenshot({path:SH+'c_quiz.png'});
// answer half, reload -> answers persist
await A.p.evaluate(()=>{[...document.querySelectorAll('#dqq .dq')].slice(0,5).forEach(el=>el.querySelector('.opts button[data-k="0"]').click())});await A.p.waitForTimeout(1500);
await A.p.reload();await A.p.tap('#skip');await A.p.waitForSelector('#dqq .dq');console.log('answered after reload',await A.p.evaluate(()=>document.querySelectorAll('#dqq .opts button.right').length));
await answerAll(A.p,[3]);console.log('A end:',await A.p.textContent('#dqend'));
// 2: staff B, duplicate email check
let B=await page();await to(B.p,'dqs',.3);await B.p.click('#autab button[data-t=s]');await B.p.fill('#sn','Ben Santos');await B.p.fill('#se','ana@test.ph');await B.p.fill('#sm','09181112222');await B.p.fill('#sp','benpass12');await B.p.fill('#sp2','benpass12');await B.p.click('#fs button[type=submit]');await B.p.waitForTimeout(1200);console.log('dup:',await B.p.textContent('#dqauth .ferr'));
await B.p.fill('#se','ben@test.ph');await B.p.click('#fs button[type=submit]');await B.p.waitForSelector('#dqq .dq');await answerAll(B.p,[]);console.log('B end:',await B.p.textContent('#dqend'));
// 3: boss (admin)
let C=await page();await to(C.p,'dqs',.3);await C.p.fill('#le','boss@test.ph');await C.p.fill('#lp','bosspass1');await C.p.click('#fl button[type=submit]');await C.p.waitForSelector('#dqq .dq');
await to(C.p,'rks');await C.p.waitForTimeout(1500);await C.p.screenshot({path:SH+'d_rank_boss.png'});
await C.p.evaluate(()=>document.getElementById('adm').open=true);await C.p.waitForTimeout(800);await to(C.p,'rks',.7);await C.p.screenshot({path:SH+'e_admin.png'});
await C.p.click('#adml .pay');await C.p.waitForTimeout(1200);console.log('paid btn:',await C.p.textContent('#adml .pay'));
await C.p.fill('#are','ana@test.ph');await C.p.fill('#arp','newpass99');await C.p.click('#admrf button');await C.p.waitForTimeout(1500);console.log('reset:',await C.p.textContent('#admo'));
await to(C.p,'rks',1);await C.p.screenshot({path:SH+'f_admin2.png'});
// 4: A sees ranking, results; non-admin no admin panel
await A.p.reload();await A.p.tap('#skip');await A.p.waitForTimeout(1500);await to(A.p,'dqr');await A.p.screenshot({path:SH+'g_res.png'});
await to(A.p,'rks');await A.p.waitForTimeout(1500);await A.p.screenshot({path:SH+'h_rank_staff.png'});console.log('A admin hidden:',await A.p.evaluate(()=>document.getElementById('adm').hidden));
// 5: login with new password on fresh device; old password fails
let D=await page();await to(D.p,'dqs',.3);await D.p.fill('#le','ana@test.ph');await D.p.fill('#lp','anapass1');await D.p.click('#fl button[type=submit]');await D.p.waitForTimeout(1200);console.log('old pw:',await D.p.textContent('#dqauth .ferr'));
await D.p.fill('#lp','newpass99');await D.p.click('#fl button[type=submit]');await D.p.waitForSelector('#dqq .dq');await D.p.waitForTimeout(500);console.log('new device end:',await D.p.textContent('#dqend'));
// practice does not change official
await to(D.p,'dqr');await D.p.click('#dqpr');await D.p.waitForTimeout(500);await D.p.evaluate(()=>document.querySelectorAll('#dqq .dq').forEach(el=>el.querySelector('.opts button[data-k="0"]').click()));await D.p.waitForTimeout(600);console.log('practice:',await D.p.textContent('#dqend'));
console.log(errs);await b.close()})();
