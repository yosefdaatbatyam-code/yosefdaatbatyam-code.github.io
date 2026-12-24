// אגף הוואטסאפ במסך הניהול. ההודעה נפתחת מוכנה בוואטסאפ, והגבאי לוחץ "שליחה".
// המספרים נשמרים בדפדפן בלבד (hahida-contacts), ולא בקבצי הלוח.
let waMode='az',waDays=14,waEdit=null,waMsg='';
const WA_TPL='שלום {שם},\nתזכורת: ביום {יום}, {תאריך} (החל מהערב שלפניו), תחול האזכרה של {נפטר}.\n'+(JSON.parse(localStorage.getItem('hahida-shul')||'null')?.name||(localStorage.getItem('hahida-shul')?'בית הכנסת':'בית כנסת החיד״א, בת ים'));
const waContacts=()=>L.read('hahida-contacts',[]);
const waData=()=>({tpl:WA_TPL,picks:{},sent:{},drafts:{},...L.read('hahida-wa',{})});
const waPhone=v=>{const s=String(v||'').trim(),n=s.replace(/\D/g,'');
 if(/^0\d{8,9}$/.test(n))return'972'+n.slice(1);
 if(/^972\d{8,9}$/.test(n))return n;
 return s.startsWith('+')&&n.length>=9&&n.length<=15?n:''};
const waShow=p=>p.startsWith('972')?'0'+p.slice(3):'+'+p;
const waBtn=(c,text,key,done)=>`<a class="btn small${done?'':' main'}" data-sent="${L.esc(key)}" target="_blank" rel="noopener" href="https://wa.me/${c.phone}?text=${encodeURIComponent(text)}">${done?'נפתח ✓ (שוב)':'פתיחה בוואטסאפ'}</a>`;
const waFill=(tpl,vals)=>Object.entries(vals).reduce((t,[k,v])=>t.split('{'+k+'}').join(v),tpl);

function whatsapp(){
 view.innerHTML=`<h2>וואטסאפ</h2><p class="help">לוחצים "פתיחה בוואטסאפ", ההודעה נפתחת מוכנה אצל האדם, ולוחצים שם "שליחה". זה חינם. שום דבר לא נשלח לבד.</p>
 <div class="row" style="margin-bottom:12px">${[['az','תזכורות לאזכרה'],['msg','מודעה לאנשים'],['list','אנשי קשר']].map(([k,t])=>`<button data-mode="${k}"${waMode===k?' class="main"':''}>${t}</button>`).join('')}</div><div id="wa"></div>`;
 view.oninput=view.onchange=null;
 ({az:waAzkarot,msg:waMessage,list:waList})[waMode]();
 view.onclick=async e=>{const d=e.target.dataset;
  if(d.mode){waMode=d.mode;waEdit=null;return whatsapp()}
  if(d.sent){const w=waData();w.sent[d.sent]=true;L.write('hahida-wa',w);e.target.classList.remove('main');e.target.textContent='נפתח ✓ (שוב)'}
  if(d.cedit){waEdit=d.cedit;waMode='list';whatsapp();window.scrollTo(0,0)}
  if(d.cdel){const c=waContacts().find(x=>x.id===d.cdel);if(await ask('למחוק את '+c.name+'?')){save('hahida-contacts',waContacts().filter(x=>x.id!==c.id));waEdit=null;whatsapp()}}
  if(e.target.hasAttribute('data-cancel')){waEdit=null;whatsapp()}
  if(e.target.hasAttribute('data-csv'))download('אנשי-קשר.csv','﻿'+[['שם','טלפון','אזכרות'],...waContacts().map(c=>[c.name,waShow(c.phone),L.azkarot().filter(a=>c.az?.includes(a.id)).map(a=>a.name).join(' | ')])].map(r=>r.map(csvCell).join(',')).join('\r\n'),'text/csv');
  if(e.target.hasAttribute('data-imp'))pickFile('.csv',waImport)}}

function waAzkarot(){
 const box=$('#wa'),contacts=waContacts(),today=L.halachicDay(new Date()),rows=[];
 for(let i=0;i<=waDays;i++){const day=L.add(today,i);L.azkarot().filter(a=>L.isYahrzeit(a,day)).forEach(a=>rows.push({a,day}))}
 box.innerHTML=`<div class="card"><label>כמה ימים קדימה<select id="days">${opt([[7,'שבוע'],[14,'שבועיים'],[30,'חודש']],waDays)}</select></label>
  <label>נוסח התזכורת<textarea id="tpl" rows="4">${L.esc(waData().tpl)}</textarea></label><p class="muted">המילים {שם} {יום} {תאריך} {נפטר} מתחלפות לבד.</p></div><div id="rows"></div>`;
 const draw=()=>{const w=waData();
  $('#rows').innerHTML=rows.map(({a,day})=>{const mine=contacts.filter(c=>c.az?.includes(a.id)),date=L.hebText(day),dn=DAYS[day.getDay()];
   return`<div class="card"><b>${L.esc(a.name)}</b><br><span class="muted">יום ${dn}, ${date}</span>`+
   (mine.map(c=>{const text=waFill(w.tpl,{'שם':c.name,'יום':dn,'תאריך':date,'נפטר':a.name}),key=`az|${a.id}|${date}|${c.id}`;
     return`<div class="row" style="margin-top:8px"><span class="grow">${L.esc(c.name)}</span>${waBtn(c,text,key,w.sent[key])}</div>`}).join('')||'<p class="muted">אין טלפון מקושר. מוסיפים ב"אנשי קשר".</p>')+'</div>'}).join('')||'<p class="muted">אין אזכרות בתקופה הזו.</p>'};
 draw();
 $('#days').onchange=e=>{waDays=+e.target.value;whatsapp()};
 $('#tpl').oninput=e=>{const x=waData();x.tpl=e.target.value;L.write('hahida-wa',x);draw()}}

function waMessage(){
 const box=$('#wa'),w=waData(),contacts=waContacts(),live=new Set(L.activeMessages(new Date()).map(m=>m.id));
 const msgs=L.hodaot().slice().sort((a,b)=>live.has(b.id)-live.has(a.id));
 const m=msgs.find(x=>x.id===waMsg),key=waMsg||'free',picks=new Set(w.picks[key]||[]);
 const draft=w.drafts[key]??(m?`${m.title}\n${m.text||''}`.trim():'');
 box.innerHTML=`<div class="card"><label>איזו מודעה<select id="msg">${opt([['','הודעה חופשית'],...msgs.map(x=>[x.id,L.esc(x.title)+(live.has(x.id)?' (מוצגת עכשיו)':'')])],waMsg)}</select></label>
  <label>נוסח ההודעה<textarea id="txt" rows="5">${L.esc(draft)}</textarea></label>${m?.img?'<p class="muted">נשלח רק הטקסט. את תמונת המודעה מצרפים ידנית בוואטסאפ.</p>':''}</div>
  <div class="card"><b>למי</b> <button class="small" id="all">סימון הכל</button> <button class="small" id="none">ניקוי</button>
  <div class="row">${contacts.map(c=>`<label class="check"><input type="checkbox" value="${c.id}"${picks.has(c.id)?' checked':''}> ${L.esc(c.name)}</label>`).join('')||'<p class="muted">עוד אין אנשי קשר.</p>'}</div></div><div id="rows"></div>`;
 const draw=()=>{const text=$('#txt').value.trim(),x=waData();
  $('#rows').innerHTML=!text?'<p class="muted">כותבים נוסח.</p>':contacts.filter(c=>picks.has(c.id)).map(c=>{const k=`msg|${key}|${text}|${c.id}`;
   return`<div class="card row"><span class="grow">${L.esc(c.name)}</span>${waBtn(c,text,k,x.sent[k])}</div>`}).join('')};
 const store=()=>{const x=waData();x.picks[key]=[...picks];L.write('hahida-wa',x);draw()};
 const boxes=()=>$$('#wa input[type=checkbox]');
 boxes().forEach(c=>c.onchange=()=>{c.checked?picks.add(c.value):picks.delete(c.value);store()});
 $('#all').onclick=()=>{boxes().forEach(c=>{c.checked=true;picks.add(c.value)});store()};
 $('#none').onclick=()=>{boxes().forEach(c=>c.checked=false);picks.clear();store()};
 $('#msg').onchange=e=>{waMsg=e.target.value;whatsapp()};
 $('#txt').oninput=()=>{const x=waData();x.drafts[key]=$('#txt').value;L.write('hahida-wa',x);draw()};
 draw()}

function waList(){
 const box=$('#wa'),all=waContacts(),c=all.find(x=>x.id===waEdit)||{az:[]},az=L.azkarot();
 box.innerHTML=`<form class="card" id="cf"><div class="grid">
  <label>שם<input name="name" required maxlength="40" value="${L.esc(c.name||'')}"></label>
  <label>טלפון<input name="phone" required inputmode="tel" placeholder="05X-XXXXXXX" value="${c.phone?waShow(c.phone):''}"></label></div>
  <p style="margin-top:10px"><b>מקושר לאזכרה של</b></p><div class="row" style="max-height:180px;overflow:auto">${az.map(a=>`<label class="check"><input type="checkbox" name="az" value="${a.id}"${c.az?.includes(a.id)?' checked':''}> ${L.esc(a.name)}</label>`).join('')||'<span class="muted">עוד אין אזכרות.</span>'}</div>
  <div class="row" style="margin-top:10px"><button class="main">${waEdit?'שמירת התיקון':'הוספה'}</button>${waEdit?'<button type="button" data-cancel>ביטול</button>':''}</div></form>
 <div class="row" style="margin-bottom:10px"><input class="grow" id="q" placeholder="חיפוש לפי שם" aria-label="חיפוש לפי שם"><button data-csv>ייצוא לאקסל</button><button data-imp>ייבוא מאקסל (CSV)</button></div><div id="rows"></div>`;
 const draw=()=>{const q=$('#q').value.trim();
  $('#rows').innerHTML=all.filter(x=>x.name.includes(q)).map(x=>`<div class="card row"><span class="grow"><b>${L.esc(x.name)}</b><br><span class="muted"><bdi>${waShow(x.phone)}</bdi> ${az.filter(a=>x.az?.includes(a.id)).map(a=>'· '+L.esc(a.name)).join(' ')}</span></span><button class="small" data-cedit="${x.id}">תיקון</button><button class="small" data-cdel="${x.id}">מחיקה</button></div>`).join('')||'<p class="muted">אין אנשי קשר.</p>'};
 draw();$('#q').oninput=draw;
 $('#cf').onsubmit=e=>{e.preventDefault();const f=e.target.elements,phone=waPhone(f.phone.value);
  if(!phone)return alert('מספר הטלפון לא תקין.');
  const list=waContacts(),dup=list.find(x=>x.phone===phone&&x.id!==waEdit);
  if(dup)return alert('המספר כבר רשום אצל '+dup.name+'.');
  const item={id:waEdit||uid(),name:f.name.value.trim(),phone,az:$$('[name=az]:checked').map(i=>i.value)},i=list.findIndex(x=>x.id===item.id);
  i<0?list.push(item):list[i]=item;save('hahida-contacts',list);waEdit=null;whatsapp()}}

function waImport(text){
 const list=waContacts();let added=0,bad=0;
 parseCsv(text).forEach((r,i)=>{const name=(r[0]||'').trim(),raw=(r[1]||'').trim();
  if((!name&&!raw)||(i===0&&name==='שם'))return;
  // אקסל נוטה למחוק את האפס שבתחילת מספר נייד
  const phone=waPhone(/^5\d{8}$/.test(raw)?'0'+raw:raw);
  if(!phone)return bad++;
  if(list.some(x=>x.phone===phone))return;
  const names=(r[2]||'').split('|').map(s=>s.trim());
  list.push({id:uid(),name:name||waShow(phone),phone,az:L.azkarot().filter(a=>names.includes(a.name)).map(a=>a.id)});added++});
 save('hahida-contacts',list);whatsapp();alert(`נוספו ${added} אנשי קשר.`+(bad?` ${bad} שורות בלי מספר תקין.`:''))}
