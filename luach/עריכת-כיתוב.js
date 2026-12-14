// שינוי כל כיתוב בכל מסך. פותחים מסך עם ?words=1, לוחצים על כיתוב וכותבים במקומו.
// נשמר לכל מסך בנפרד, לפי הכיתוב המקורי. שעות משנים בניהול, לא כאן.
(()=>{
const KEY='hahida-texts',Q=new URLSearchParams(location.search);
const page=decodeURIComponent(location.pathname.split('/').pop())+(Q.get('s')?':'+Q.get('s'):'')+(Q.get('moed')?':'+Q.get('moed'):'');
const all=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const save=map=>{const a=all();a[page]=map;localStorage.setItem(KEY,JSON.stringify(a))};
function apply(){
 const map=all()[page]||{},walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 for(let n;(n=walk.nextNode());){
  if(n.parentElement.closest('script,style,[data-noedit]'))continue;
  if(n.shown!==n.nodeValue)n.orig=n.nodeValue;
  const k=n.orig.trim(),v=k in map?n.orig.replace(k,()=>map[k]):n.orig;
  if(n.nodeValue!==v)n.nodeValue=v;n.shown=n.nodeValue}}
window.WORDS={apply,editing:Q.has('words'),page};
new MutationObserver(apply).observe(document.body,{subtree:true,childList:true,characterData:true});
addEventListener('storage',apply);apply();
if(!Q.has('words'))return;
const bar=document.createElement('div');bar.dataset.noedit='';
bar.style.cssText='position:fixed;top:0;left:0;z-index:99;display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#14203A;color:#F9E6A8;padding:8px 12px;border-radius:0 0 12px 0;font:700 16px system-ui';
const btn='font:700 15px system-ui;padding:7px 12px;border-radius:8px;border:2px solid #C9A04A;background:#fff;color:#14203A;cursor:pointer';
bar.innerHTML=`<span>לוחצים על כיתוב כדי לשנות אותו</span><button style="${btn}" data-a="reset">להחזיר את המקור</button><button style="${btn}" data-a="done">סיום</button>`;
document.body.appendChild(bar);
bar.onclick=e=>{const a=e.target.dataset.a;if(a==='reset'){save({});apply();location.reload()}if(a==='done')location.href='ניהול.html'};
function edit(node){
 const k=node.orig.trim(),d=document.createElement('dialog');d.dataset.noedit='';
 d.style.cssText='border:3px solid #C9A04A;border-radius:14px;padding:18px;margin:auto;width:min(440px,92vw);font:17px system-ui;direction:rtl';
 d.innerHTML=`<form method="dialog"><p>מה יהיה כתוב? (ריק = להסתיר)</p><input style="width:100%;font:inherit;padding:8px;margin:10px 0" autocomplete="off"><button style="${btn}" value="ok">שמירה</button> <button style="${btn}" value="">ביטול</button></form>`;
 const i=d.querySelector('input');i.value=node.nodeValue.trim();document.body.appendChild(d);
 d.onclose=()=>{if(d.returnValue==='ok'){const map=all()[page]||{};if(i.value===k)delete map[k];else map[k]=i.value;save(map);apply();dispatchEvent(new Event('words'))}d.remove()};
 d.showModal();i.select()}
addEventListener('click',e=>{
 if(e.target.closest('[data-noedit]'))return;
 const node=[...e.target.childNodes].find(n=>n.nodeType===3&&n.nodeValue.trim()&&!/^[\d:.\s]+$/.test(n.nodeValue));
 if(!node)return;e.preventDefault();e.stopPropagation();edit(node)},true);
})();
