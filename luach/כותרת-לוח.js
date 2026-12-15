// כותרת ששינו בניהול: טוענים תמונה נקייה (בלי הכותרת המצוירת) וכותבים ישר על הלוחית, באותם צבעים
window.PLAQUE=(()=>{
const css=document.createElement('style');
css.textContent=`#ptitle{position:absolute;display:none;flex-direction:column;align-items:center;justify-content:center;background:none;font-family:'Frank Ruhl Libre',David,serif;font-weight:900;text-align:center;line-height:1.05;white-space:nowrap;pointer-events:none;filter:drop-shadow(0 .12cqw 0 rgba(120,84,20,.85)) drop-shadow(0 .3cqw .25cqw rgba(0,8,30,.75))}
#ptitle b,#ptitle span{display:block;background:linear-gradient(var(--top,#fffdf4) 30%,var(--low,#f3e6bd) 78%);-webkit-background-clip:text;background-clip:text;color:transparent;padding:0 .1em;pointer-events:auto}
#ptitle b{font-weight:900}#ptitle span{font-weight:700}#ptitle span:empty{display:none}`;
document.head.appendChild(css);
const BASE={chol:'זמני תפילות',shabbat:'זמני תפילות שבת קודש',shiur:'שיעורי תורה',modaa:'לוח מודעות'};
// השורות כמו בציור: בחגים "זמני תפילות" קטן ומתחתיו שם החג
function lines(type,holiday,custom){
 if(BASE[type])return['',custom||BASE[type]];
 return['זמני תפילות',(custom||holiday||'').replace(/^זמני תפילות\s+/,'')]}
// צריך לכתוב בעצמנו? כשיש כותרת חדשה, כשעורכים, או כששינו גופן או ניסוח של הכותרת
function needed(texts,custom){
 if(custom||window.WORDS&&WORDS.editing||/[?&]words\b/.test(location.search))return true;
 let m={};try{const q=new URLSearchParams(location.search),page=decodeURIComponent(location.pathname.split('/').pop())+(q.get('s')?':'+q.get('s'):'')+(q.get('moed')?':'+q.get('moed'):'');m=(JSON.parse(localStorage.getItem('hahida-texts'))||{})[page]||{}}catch{}
 return texts.some(t=>t&&t in m)}
function draw(el,TB,[small,big]){
 const[l,t,r,b,top,low]=TB,pc=v=>(v*100).toFixed(2)+'%';
 Object.assign(el.style,{display:'flex',left:pc(l),top:pc(t),width:pc(r-l),height:pc(b-t)});
 // לוחית נמוכה: הכותרת המצוירת בשורה אחת, ולכן גם שלנו
 const short=b-t<.16;el.dataset.short=short?'1':'';if(short&&small){big=small+' '+big;small=''}
 el.style.setProperty('--top',top);el.style.setProperty('--low',low);
 const key=small+'|'+big;if(el.dataset.key!==key){el.dataset.key=key;el.innerHTML='<span></span><b></b>';el.children[0].textContent=small;el.children[1].textContent=big}}
// האות גדולה כמו בציור, ומוקטנת רק אם הכותרת ארוכה
function fit(el){
 if(el.style.display!=='flex')return;const[small,big]=el.children,h=el.clientHeight,two=!!small.textContent;
 const size=(x,v)=>{x.style.fontSize=v+'px';const g=document.createRange();g.selectNodeContents(x);while(g.getBoundingClientRect().width>el.clientWidth*.96&&v>8)x.style.fontSize=(v-=2)+'px'};
 size(small,h*.34);size(big,h*(two?.56:el.dataset.short?.92:.66))}
return{lines,needed,draw,fit}})();
