// בורר תאריך עברי. השדה שומר מאחורי הקלעים תאריך רגיל, ומציג רק תאריך עברי.
window.HCAL=(()=>{
const L=LUACH,DAY=['א׳','ב׳','ג׳','ד׳','ה׳','ו׳','ש׳'];
const day=s=>new Date(s+'T12:00'),text=v=>v?L.hebText(day(v)):'בלי תאריך';
const first=d=>{let x=new Date(d);x.setHours(12,0,0,0);while(L.heb(x).d!==1)x=L.add(x,-1);return x};
document.head.insertAdjacentHTML('beforeend',`<style>
.hcal-btn{width:100%;justify-content:center}
dialog.hcal{margin:auto;width:min(420px,96vw);background:#FAF6EC;color:#14203A;border:3px solid #C9A04A;border-radius:14px;padding:14px;font-family:'Frank Ruhl Libre',David,serif}
dialog.hcal::backdrop{background:rgba(5,10,24,.7)}
.hcal header,.hcal footer{display:flex;justify-content:space-between;align-items:center;gap:6px;background:none;border:0;padding:0;color:inherit}
.hcal b{font-size:22px}
.hcal .g{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:10px 0;text-align:center}
.hcal .g button{padding:0;min-height:44px;justify-content:center;font-size:19px}
.hcal .g button.sel{background:#14203A;color:#F9E6A8}
.hcal .g button.today{border-color:#C9A04A;border-width:3px}
.hcal .g span{font-weight:700;color:#7a5c14}
</style>`);
const dlg=document.createElement('dialog');dlg.className='hcal';dlg.dir='rtl';document.body.appendChild(dlg);
let month,target;
function draw(){
 const h=L.heb(month),sel=target.value,now=L.iso(L.halachicDay(new Date()));let cells='',x=new Date(month);
 for(let i=0;i<x.getDay();i++)cells+='<span></span>';
 do{const v=L.iso(x);cells+=`<button type="button" data-v="${v}" class="${v===sel?'sel':v===now?'today':''}">${L.gem(L.heb(x).d)}</button>`;x=L.add(x,1)}while(L.heb(x).d!==1);
 dlg.innerHTML=`<header><button type="button" data-y="-1" aria-label="שנה אחורה">«</button><button type="button" data-m="-1">הקודם</button><b>${L.monthName(h.m)} ${L.gem(h.y%1000)}</b><button type="button" data-m="1">הבא</button><button type="button" data-y="1" aria-label="שנה קדימה">»</button></header>
 <div class="g">${DAY.map(d=>`<span>${d}</span>`).join('')}${cells}</div>
 <footer><button type="button" data-v="">בלי תאריך</button><button type="button" data-close>סגירה</button></footer>`}
const step=n=>{month=n>0?first(L.add(month,32)):first(L.add(month,-1))};
dlg.onclick=e=>{const t=e.target.closest('button');if(!t)return;const d=t.dataset;
 if(d.m){step(+d.m);draw()}
 else if(d.y){const m=L.heb(month).m;for(let i=0;i<14;i++){step(+d.y);const n=L.heb(month).m;if(n===m||(i>=10&&/^Adar/.test(n)&&/^Adar/.test(m)))break}draw()}
 else if(d.v!==undefined){target.value=d.v;target.nextElementSibling.textContent=text(d.v);dlg.close();target.dispatchEvent(new Event('change',{bubbles:true}))}
 else if(t.hasAttribute('data-close'))dlg.close()};
document.addEventListener('click',e=>{const b=e.target.closest('.hcal-btn');if(!b)return;e.preventDefault();
 target=b.previousElementSibling;month=first(target.value?day(target.value):L.halachicDay(new Date()));draw();dlg.showModal()});
return{field:(name,v)=>`<input type="hidden" name="${name}" value="${v||''}"><button type="button" class="hcal-btn">${text(v)}</button>`}
})();
