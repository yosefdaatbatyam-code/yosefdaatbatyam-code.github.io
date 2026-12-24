// חיבור בין טלפון למסך: ההגדרות עוברות מוצפנות, ורק מי שסרק את הברקוד יכול לפתוח אותן.
(()=>{
if(window!==top)return;
const LOCAL=/^(localhost|127\.0\.0\.1)$/.test(location.hostname);
const API=LOCAL?'http://127.0.0.1:8787':'https://luach.yosefdaatbatyam.workers.dev';
if(!LOCAL&&!API.startsWith('https'))return;
const STATE='luach-sync', SKIP=['hahida-seen','hahida-limud2'];
const isBoard=!!document.getElementById('prev');
const get=()=>JSON.parse(localStorage.getItem(STATE)||'null'), set=s=>localStorage.setItem(STATE,JSON.stringify(s));
const local=()=>{const o={};for(const k of Object.keys(localStorage))if(k.startsWith('hahida-')&&!SKIP.includes(k))o[k]=localStorage.getItem(k);return o};
const hash=s=>{if(s===undefined||s===null)return undefined;let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619);return s.length+'.'+(h>>>0)};
const marks=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,hash(v)]));
const sha=async s=>new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)));
const b64=a=>{let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode(...a.subarray(i,i+32768));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function open(secret){
 const id=[...await sha('id:'+secret)].slice(0,16).map(x=>x.toString(16).padStart(2,'0')).join('');
 const key=await crypto.subtle.importKey('raw',await sha('key:'+secret),'AES-GCM',false,['encrypt','decrypt']);
 return{url:API+'/b/'+id,key}}
async function send(box,data){
 const iv=crypto.getRandomValues(new Uint8Array(12));
 const enc=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},box.key,new TextEncoder().encode(JSON.stringify(data))));
 const all=new Uint8Array(12+enc.length);all.set(iv);all.set(enc,12);
 const r=await fetch(box.url,{method:'PUT',body:b64(all),signal:AbortSignal.timeout(20000)});if(!r.ok)throw 0;return(await r.json()).v}
async function fetchNewer(box,v){
 const r=await fetch(box.url+'?v='+v,{cache:'no-store',signal:AbortSignal.timeout(20000)});
 if(r.status===204)return null;if(!r.ok)throw 0;
 const j=await r.json(),a=unb64(j.d);
 const text=await crypto.subtle.decrypt({name:'AES-GCM',iv:a.subarray(0,12)},box.key,a.subarray(12));
 return{v:j.v,data:JSON.parse(new TextDecoder().decode(text))}}
const typing=()=>!isBoard&&/^(INPUT|TEXTAREA|SELECT|IFRAME)$/.test(document.activeElement?.tagName||'');

function status(text){
 if(isBoard)return;
 let n=document.getElementById('syncnote');
 if(!n){n=document.createElement('div');n.id='syncnote';n.setAttribute('role','status');
  n.style.cssText='background:#F6EFDC;color:#14203A;font-weight:700;text-align:center;padding:8px 12px;border-bottom:1px solid #C9A04A';
  document.querySelector('header')?.after(n)}
 n.textContent=text}

let busy=false;
async function tick(){
 const st=get();if(!st||busy)return;busy=true;
 try{
  // הטלפון מצרף מסך חדש לבית הכנסת שהוא כבר מנהל
  const invite=localStorage.getItem('luach-invite');
  if(invite){await send(await open(invite),{'hahida-join':st.s});localStorage.removeItem('luach-invite')}
  const box=await open(st.s);
  const got=await fetchNewer(box,st.v);
  let changed=false;
  if(got){
   if(typing())return;
   // מסך חדש שקיבל הזמנה: עובר לתיבה של בית הכנסת הקיים
   const join=got.data['hahida-join'];
   if(join&&isBoard){set({s:join,v:0,base:marks(local()),join:true});location.reload();return}
   const mine=local();
   // מה ששונה כאן ועוד לא נשלח נשאר; כל השאר מתעדכן לפי מה שהגיע
   for(const k of new Set([...Object.keys(mine),...Object.keys(got.data)])){
    if(!k.startsWith('hahida-')||SKIP.includes(k)||hash(mine[k])!==st.base[k]||mine[k]===got.data[k])continue;
    if(got.data[k]===undefined)localStorage.removeItem(k);else localStorage.setItem(k,got.data[k]);
    changed=true}
   st.base=marks(got.data);st.v=got.v;
   if(st.join){delete st.join;localStorage.setItem('hahida-paired','1')}
   set(st)}
  if(st.join){status('ממתין למסך… השאירו את הדף פתוח');return}
  const now=local(),m=marks(now);
  if(st.first||Object.keys({...m,...st.base}).some(k=>m[k]!==st.base[k])){
   status('שולח למסך…');st.v=await send(box,now);st.base=m;delete st.first;set(st)}
  status(localStorage.getItem('hahida-paired')?'מחובר למסך. שינויים מגיעים אליו תוך כדקה':'מחובר');
  if(changed)location.reload();
 }catch(e){status('אין כרגע חיבור. השינויים נשמרו ויישלחו כשיחזור')}
 finally{busy=false}}

if(get()){tick()}
setInterval(tick,isBoard?30000:5000);
addEventListener('online',tick);
document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});

// ---------- הברקוד על מסך בית הכנסת ----------
if(!isBoard)return;
const btn=document.createElement('button');btn.textContent='חיבור טלפון';document.getElementById('full').after(btn);
let panel,closer;
const shul=JSON.parse(localStorage.getItem('hahida-shul')||'null'), welcome=shul&&!shul.name;
const close=()=>{panel?.remove();panel=null;clearTimeout(closer)};
async function show(){
 if(panel)return;
 let st=get();
 if(!st){const s=b64(crypto.getRandomValues(new Uint8Array(16))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=/g,'');
  st={s,v:0,base:{},first:true};set(st)}
 const link=new URL('p.html',location.href).href+'#'+st.s+(welcome?'.n':'');
 panel=document.createElement('div');panel.setAttribute('role','dialog');panel.setAttribute('aria-label','חיבור טלפון');
 panel.style.cssText='position:fixed;bottom:4vh;right:3vw;z-index:8;background:#fff;color:#14203A;border:4px solid #C9A04A;border-radius:18px;padding:2vh;text-align:center;font:700 max(16px,2.4vh)/1.5 system-ui;cursor:default';
 panel.innerHTML=`<div>לניהול הלוח מהטלפון</div><div style="width:max(220px,32vh);margin:1vh auto">${QR(link)}</div><div>פותחים את המצלמה בטלפון<br>ומכוונים לריבוע</div><button style="margin-top:1vh;font:inherit;background:#14203A;color:#F9E6A8;border:0;border-radius:10px;padding:8px 22px;cursor:pointer">סגירה</button>`;
 panel.dataset.link=link;
 panel.querySelector('button').onclick=close;
 if(welcome){
  panel.style.cssText+=';inset:0;border:0;border-radius:0;background:#14203A;color:#FBF5E6;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1vh;z-index:20';
  // בלי טלפון: ממלאים על המסך עצמו
  const hand=panel.querySelector('button');hand.textContent='אין טלפון? למלא כאן, עם מקלדת או שלט';
  hand.style.cssText+=';border:2px solid #C9A04A;margin-top:3vh';hand.onclick=()=>{location.href='ניהול.html'};setTimeout(()=>hand.focus(),300);
  panel.insertAdjacentHTML('afterbegin','<div style="font-size:max(26px,6vh);color:#F9E6A8">ברוכים הבאים ללוח בית הכנסת</div>')}
 document.body.appendChild(panel);if(!welcome)closer=setTimeout(close,18e4);
 await tick()}
btn.onclick=show;
// במסך של בית הכנסת (כתובת tv) הברקוד מופיע לבד, עד שטלפון מתחבר
if(welcome||localStorage.getItem('luach-tv')&&!localStorage.getItem('hahida-paired'))show();
})();
