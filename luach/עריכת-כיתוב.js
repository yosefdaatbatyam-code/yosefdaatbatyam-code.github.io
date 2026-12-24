// שינוי כל כיתוב בכל מסך: הנוסח, הגופן והגודל. פותחים מסך עם ?words=1, לוחצים על כיתוב ומשנים במקומו.
// נשמר לכל מסך בנפרד, לפי הכיתוב המקורי. שעות משנים בניהול, לא כאן.
(()=>{
const KEY='hahida-texts',Q=new URLSearchParams(location.search);
const page=decodeURIComponent(location.pathname.split('/').pop())+(Q.get('s')?':'+Q.get('s'):'')+(Q.get('moed')?':'+Q.get('moed'):'');
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const save=map=>{const a=all();a[page]=map;localStorage.setItem(KEY,JSON.stringify(a))};
// כל רשומה: {t: הנוסח, f: גופן, s: גודל באחוזים}. רשומה ישנה היא סתם טקסט
const norm=v=>typeof v==='string'?{t:v}:(v||{});
const FONTS=typeof LUACH!=='undefined'?LUACH.FONTS:[];
const shul=()=>{try{return JSON.parse(localStorage.getItem('hahida-shul'))}catch{return null}};
const OURS=/(בית כנסת )?החיד״א(\s*[·,]?\s*בת ים)?/g;
function brand(){
 const s=shul();if(!s)return;
 let logo='';try{logo=JSON.parse(localStorage.getItem('hahida-logo'))||''}catch{}
 document.querySelectorAll('img[src*="logo"],image[href*="logo"]').forEach(x=>{const a=x.tagName==='IMG'?'src':'href';
  if(!logo)x.style.visibility='hidden';else if(x.getAttribute(a)!==logo)x.setAttribute(a,logo)});
 const el=document.getElementById('logo');if(el&&!logo)el.style.visibility='hidden'}
function apply(){
 brand();
 const own=shul();
 const map=all()[page]||{},walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT),todo=[];
 for(let n;(n=walk.nextNode());){
  if(n.parentElement.closest('script,style,[data-noedit]'))continue;
  if(n.shown!==n.nodeValue)n.orig=n.nodeValue;
  const k=n.orig.trim();if(!k)continue;
  let m=k in map?norm(map[k]):{},txt=m.t!==undefined?m.t:k,v=k in map?n.orig.replace(k,()=>txt):n.orig;
  if(own)v=v.replace(OURS,()=>own.name||'בית הכנסת');
  if(n.nodeValue!==v)n.nodeValue=v;n.shown=n.nodeValue;
  todo.push([n,m])}
 // גופן וגודל: עוטפים את הכיתוב בתג משלו כדי לא לשנות את שאר הטקסטים שבאותו מקום
 for(const[n,m]of todo){
  const has=m.f||m.s,p=n.parentElement;
  const wrapped='w' in p.dataset;
  if(!has&&!wrapped)continue;
  let w=p;
  if(!wrapped){w=p instanceof SVGElement?document.createElementNS('http://www.w3.org/2000/svg','tspan'):document.createElement('span');w.dataset.w='';p.insertBefore(w,n);w.appendChild(n)}
  const f=m.f?`'${m.f}',serif`:'',s=m.s?(+m.s/100)+'em':'';
  if(w.style.fontFamily!==f)w.style.fontFamily=f;
  if(w.style.fontSize!==s)w.style.fontSize=s}}
window.WORDS={apply,editing:Q.has('words'),page};
new MutationObserver(apply).observe(document.body,{subtree:true,childList:true,characterData:true});
addEventListener('storage',apply);apply();
if(!Q.has('words'))return;
const bar=document.createElement('div');bar.dataset.noedit='';
bar.style.cssText='position:fixed;top:0;left:0;z-index:99;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#14203A;color:#F9E6A8;padding:8px 12px;border-radius:0 0 12px 0;font:700 16px system-ui';
const btn='font:700 15px system-ui;padding:7px 12px;border-radius:8px;border:2px solid #C9A04A;background:#fff;color:#14203A;cursor:pointer';
bar.innerHTML=`<span>לוחצים על כל כיתוב כדי לשנות אותו</span><button style="${btn}" data-a="done">סיום וחזרה לניהול</button><button style="${btn}" data-a="reset">לבטל את שינויי הכיתוב</button>`;
document.body.appendChild(bar);
if(Math.min(innerWidth,innerHeight)<600){bar.style.right='0';bar.style.borderRadius='0';
 bar.insertAdjacentHTML('beforeend','<small style="flex-basis:100%;font-weight:700">קטן מדי? סובבו את הטלפון לרוחב, או הגדילו בשתי אצבעות.</small>')}
bar.onclick=e=>{const a=e.target.dataset.a;if(a==='reset'&&confirm('לבטל את כל שינויי הנוסח, הגופן והגודל במסך הזה?')){save({});apply();location.reload()}if(a==='done')location.href='ניהול.html'};
function edit(node){
 const k=node.orig.trim(),cur=norm((all()[page]||{})[k]),d=document.createElement('dialog');d.dataset.noedit='';
 d.style.cssText='border:3px solid #C9A04A;border-radius:14px;padding:18px;margin:auto;width:min(460px,92vw);font:17px system-ui;direction:rtl';
 const lab='display:block;margin-top:10px;font-weight:700',inp='width:100%;font:inherit;padding:8px;margin-top:4px;box-sizing:border-box';
 d.innerHTML=`<form method="dialog"><p style="margin:0">מה יהיה הכיתוב? (כדי להסתיר, משאירים ריק)</p><input id="wt" style="${inp}" autocomplete="off">
  <label style="${lab}">גופן<select id="wf" style="${inp}"><option value="">הרגיל</option>${FONTS.map(([n,he])=>`<option value="${n}" style="font-family:'${n}'">${he} · ${n}</option>`).join('')}</select></label>
  <label style="${lab}">גודל (100 = הרגיל)<div style="display:flex;gap:10px;align-items:center"><input id="wr" type="range" min="40" max="250" step="5" style="flex:1"><input id="ws" type="number" min="20" max="400" style="width:90px;font:inherit;padding:6px"></div></label>
  <p id="wp" style="margin:12px 0 0;padding:8px;background:#F6EBCF;border-radius:8px;text-align:center;font-size:22px;color:#14203A"></p>
  <div style="margin-top:12px"><button style="${btn}" value="ok">שמירה</button> <button style="${btn}" value="">ביטול</button> <button style="${btn}" value="reset" type="submit">להחזיר למקור</button></div></form>`;
 const g=id=>d.querySelector('#'+id),t=g('wt'),f=g('wf'),r=g('wr'),s=g('ws'),pv=g('wp');
 t.value=cur.t!==undefined?cur.t:node.nodeValue.trim();f.value=cur.f||'';r.value=s.value=cur.s||100;
 const show=()=>{pv.textContent=t.value||k;pv.style.fontFamily=f.value?`'${f.value}',serif`:'';pv.style.fontSize=(22*(+s.value||100)/100)+'px'};
 r.oninput=()=>{s.value=r.value;show()};s.oninput=()=>{r.value=s.value;show()};t.oninput=f.onchange=show;show();
 document.body.appendChild(d);
 d.onclose=()=>{const map=all()[page]||{};
  if(d.returnValue==='ok'){const o={};if(t.value!==k)o.t=t.value;if(f.value)o.f=f.value;if(+s.value&&+s.value!==100)o.s=+s.value;
   if(Object.keys(o).length)map[k]=o;else delete map[k];save(map);apply();dispatchEvent(new Event('words'))}
  if(d.returnValue==='reset'){delete map[k];save(map);apply();dispatchEvent(new Event('words'));location.reload()}
  d.remove()};
 d.showModal();t.select()}
addEventListener('click',e=>{
 if(e.target.closest('[data-noedit]'))return;
 const node=[...e.target.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim()&&!/^[\d:.\s]+$/.test(n.nodeValue));
 if(!node)return;e.preventDefault();e.stopPropagation();edit(node)},true);
})();
