// זמני התפילות: שעה קבועה או לפי זמני היום, עם חלון עריכה. משותף למסך החול ולמסך השבת.
(()=>{
const KEY='hahida-zmanim';

const sun=(d,rising,zen)=>SHEMESH.sun(d,rising,zen);

// זמני היום שאפשר להיצמד אליהם. שעות זמניות לפי הגר"א (מהנץ עד השקיעה)
const ANCHORS={
 alot:['עלות השחר',d=>SHEMESH.alot(d)],
 netz:['הנץ החמה',(d,r)=>r],
 shma:['סוף זמן קריאת שמע (גר״א)',(d,r,s)=>r+3*(s-r)/12],
 chatzot:['חצות היום',(d,r,s)=>(r+s)/2],
 mg:['מנחה גדולה (30 דקות לפחות אחרי חצות)',(d,r,s)=>(r+s)/2+Math.max(30,(s-r)/24)],
 mk:['מנחה קטנה',(d,r,s)=>r+9.5*(s-r)/12],
 plag:['פלג המנחה',(d,r,s)=>r+10.75*(s-r)/12],
 shkia:['שקיעה',(d,r,s)=>s],
 tzeit:['צאת שבת',d=>SHEMESH.tzeit(d)]};

const fx=(label,time)=>({label,mode:'fixed',time,anchor:'shkia',off:0,round:'',week:''});
const rel=(label,anchor,off,round)=>({label,mode:'rel',time:'',anchor,off,round:round||'',week:''});
// day: באיזה יום מחשבים במסך השבת (fri / sat)
const SCREENS={
 chol:{sh:{...fx('שחרית','06:10'),summer:'06:15',alt:'06:05',altSummer:'06:10',note:''},
       mi:{...rel('מנחה','shkia',-15),week:'most',note:''},
       ar:{...rel('ערבית','shkia',10),note:''}},
 shabbat:{ss:{...fx('שיר השירים','16:15'),day:'fri'},
  me:{...fx('מנחה של ערב שבת','13:00'),day:'fri'},
  kb:{...rel('קבלת שבת','shkia',-5,'down'),day:'fri'},
  sh:{...fx('שחרית','07:30'),day:'sat'},
  th:{...fx('תהלים לילדים','13:00'),day:'sat'},
  mn:{...rel('מנחה של שבת','shkia',-100,'near'),day:'sat'},
  ar:{...rel('ערבית מוצאי שבת','shkia',20,'down'),day:'sat'},
  in:{...rel('כניסת שבת (הדלקת נרות)','shkia',-20),day:'fri'},
  out:{...rel('יציאת שבת','tzeit',0),day:'sat'}}};

// המועדים: לכל מועד שחרית, מנחה וערבית. בלי שעה עד שמזינים
// תבנית הזמנים לפי לוח ניסן. אפשר לשנות, להסיר ולהוסיף בניהול > תפילות > מועדים
const MT={
 rosh:[['מנחה ערב חג',-30,'down'],['אחות קטנה','18:35'],['שחרית חג','07:00'],['תקיעת שופר (משוער)','08:45'],['מנחה חג',-30,'up']],
 rosh2:[['שחרית חג','07:00'],['תקיעת שופר (משוער)','08:45'],['מנחה חג',-25,'up'],['ערבית מוצאי חג',20,'near']],
 kippur:[['מנחה ערב יום כיפור (מוקדמת)','13:30'],['שחרית כיפור','07:00'],['מנחה כיפור','16:15'],['נעילה','18:05'],['פיוט לך אלי','18:15']],
 sukkot:[['מנחה ערב חג',-20,'up'],['שחרית חג','07:30'],['מנחה חג',-110,''],['ערבית צאת החג',20,'down']],
 chmsukkot:[['שחרית (הודו)','07:15'],['מנחה וערבית (חוץ מיום חמישי)','16:55'],['מנחה וערבית (הושענא רבה)',-20,'near']],
 simchat:[['מנחה ערב חג',-20,'up'],['שחרית חג','07:15'],['מנחה חג',-110,'up'],['ערבית צאת החג',20,'down']],
 chanuka:[['שחרית','06:05'],['מנחה','16:20'],['ערבית','16:38']],
 purim:[['מנחה ערב פורים','17:15'],['קריאת מגילה לילה','18:00'],['שחרית פורים','07:00'],['קריאת מגילה יום','07:45'],['מנחה פורים','12:30']],
 pesach:[['מנחה ערב חג (דרשה קצרה וערבית)',-20,'near'],['שחרית חג','08:00'],['מנחה חג',-23,'near'],['ערבית צאת החג',20,'near']],
 chmpesach:[['שחרית (הודו)','07:15'],['מנחה וערבית (פלג)','17:30']],
 pesach7:[['מנחה ערב חג',-20,'near'],['שחרית חג','07:30'],['מנחה חג',-20,'near'],['ערבית צאת החג',20,'']],
 shavuot:[['מנחה וערבית ליל החג','19:15'],['שחרית חג (מוקדמת)','03:55'],['מנחה חג',-20,'near']],
 av:[['מנחה ערב תשעה באב','13:30'],['ערבית ליל תשעה באב','20:15'],['שחרית','07:30'],['מנחה','19:15'],['ערבית','19:40']]};
for(const id in MT)SCREENS['moed:'+id]=Object.fromEntries(MT[id].map(([label,t,round],i)=>['n'+i,typeof t==='string'?fx(label,t):rel(label,'shkia',t,round)]));
// שיעורי שבת ומועדים, כפי שהם רשומים בלוח ניסן. מפתח: lsn:shabbat או lsn:moed:<מועד>
const LS={shabbat:[['gm','גמרא - מסכת ברכות',-145,'near'],['tl','ספר תהלים עם פירוש',-15,'near']],
 'moed:rosh':[['שיעור תורה',-90,'']],'moed:rosh2':[['שיעור תורה',-90,'']],
 'moed:simchat':[['מסכת ברכות',-155,'']],'moed:pesach':[['גמרא - מסכת ברכות',-65,'']],'moed:pesach7':[['גמרא - מסכת ברכות','18:00']],
 'moed:shavuot':[['ספר שיר השירים - משניות מסכת ביכורים','18:00'],['קריאת תהלים המחולק','19:00']],
 'moed:av':[['שיעור בספר איוב','17:30']]};
for(const k of['shabbat',...['rosh','rosh2','kippur','sukkot','chmsukkot','simchat','chanuka','purim','pesach','chmpesach','pesach7','shavuot','av'].map(x=>'moed:'+x)])
 SCREENS['lsn:'+k]=Object.fromEntries((LS[k]||[]).map((l,i)=>{const id=l.length===4?l[0]:'n'+i,[label,t,round]=l.length===4?l.slice(1):l;
  return[id,{...(typeof t==='string'?fx(label,t):rel(label,'shkia',t,round)),day:'sat'}]}));
// בית כנסת חדש: מועדים ושיעורים מתחילים ריקים, ובלי התוספות המיוחדות שלנו
if(localStorage.getItem('hahida-shul')){
 for(const k in SCREENS)if(k.includes(':'))SCREENS[k]={};
 for(const id of['ss','me','th'])delete SCREENS.shabbat[id];
 Object.assign(SCREENS.chol.sh,{time:'06:30',summer:'',alt:'',altSummer:''})}
const isLsn=()=>screen.startsWith('lsn:'),W=(prayer,lesson)=>isLsn()?lesson:prayer;
const moedId=()=>screen.slice(screen.lastIndexOf(':')+1);
const isMoed=()=>screen.includes('moed:');
let screen=document.getElementById('pIn')?'shabbat':'chol';
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
let saved=load();
// באיזו קשת במסך השבת כל תפילה
const GROUP={ss:'eve',me:'eve',kb:'eve',sh:'am',th:'am',mn:'pm',ar:'pm',in:'candles',out:'candles'};
const extra=scr=>(saved[scr]||{})._add||[],gone=scr=>(saved[scr]||{})._del||[];
// דקות הדלקת הנרות נקבעות לפי היישוב, אלא אם שינו אותן בתיבה של כניסת שבת
const base=(scr,id)=>{if(scr==='shabbat'&&id==='in')return{...SCREENS[scr][id],off:-SHEMESH.method().candles};
 if(SCREENS[scr][id])return SCREENS[scr][id];const a=extra(scr).find(x=>x.id===id)||{};
 return{...fx(a.label||'',a.time||'12:00'),day:a.group==='eve'?'fri':'sat'}};
const conf=(scr,id)=>({...base(scr,id),...(saved[scr]||{})[id]});
// איזו תפילה זו לפי השם: מנחה גדולה שייכת למנחה
const kind=l=>/שחרית/.test(l)?'sh':/מנחה/.test(l)?'mi':/ערבית|מעריב/.test(l)?'ar':'';
// סדר ההצגה: לפי השעה. בשבת בתוך כל חלק. במועדים (שנמשכים כמה ימים) רק תפילה שנוספה זזה, ליד התפילה מאותו סוג
function order(scr,items){const was=screen;screen=scr;
 const now=new Date(),at=x=>{const c=conf(scr,x.id);return c.mode==='fixed'&&!c.time?1e4:calc(c,dateFor(c,now))};let out;
 if(scr.includes('moed:')){out=items.filter(x=>SCREENS[scr][x.id]);
  items.filter(x=>!SCREENS[scr][x.id]).forEach(x=>{const same=out.filter(y=>kind(x.label)&&kind(y.label)===kind(x.label)),t=at(x),after=same.find(y=>at(y)>t);
   out.splice(after?out.indexOf(after):same.length?out.indexOf(same.at(-1))+1:out.length,0,x)})}
 else if(scr.endsWith('shabbat')&&!scr.startsWith('lsn:')){// ליל שבת, אחר כך הבוקר, אחר כך אחר הצהריים ומוצאי שבת
  const part=x=>x.id==='in'?0:x.id==='out'?2:['eve','am','pm'].indexOf(x.group);
  out=[...items].sort((a,b)=>part(a)-part(b)||at(a)-at(b))}
 else out=[...items].sort((a,b)=>at(a)-at(b));
 screen=was;return out}
const list=scr=>order(scr,[...Object.keys(SCREENS[scr]).filter(id=>!gone(scr).includes(id)).map(id=>({id,label:SCREENS[scr][id].label,group:GROUP[id]})),...extra(scr)]);

const hm=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const toMin=t=>{const[h,m]=String(t).split(':');return h*60+ +m};
function oneDay(c,d,raw){const r=sun(d,true),s=sun(d,false);
 let m=Math.round(ANCHORS[c.anchor][1](d,r,s))+(+c.off||0);
 const step=5;
 if(c.round&&!raw)m=(c.round==='down'?Math.floor:c.round==='up'?Math.ceil:Math.round)(m/step)*step;
 return m}
// שעון קיץ: ההפרש מגריניץ׳ שונה מזה של ינואר
const isSummer=d=>d.getTimezoneOffset()<new Date(d.getFullYear(),0,1).getTimezoneOffset();
const monThu=d=>d.getDay()===1||d.getDay()===4;
// ימים שקוראים בהם בתורה: שני, חמישי, ראש חודש, חנוכה, פורים, תעניות וחול המועד
const hfmt=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long'});
const hd=d=>{const p={};hfmt.formatToParts(d).forEach(x=>p[x.type]=x.value);return[+p.day,p.month]};
function sefer(d){if(monThu(d))return true;
 const[n,m]=hd(d),wd=d.getDay(),is=(mm,...ds)=>m===mm&&ds.includes(n);
 if(n===1||n===30)return true;
 if([0,1,2,3,4,5,6,7].some(i=>{const[a,b]=hd(add(d,-i));return a===25&&b==='Kislev'}))return true;
 return is('Adar',14)||is('Adar II',14)||is('Tevet',10)||is('Tishri',3,16,17,18,19,20,21)||is('Nisan',16,17,18,19,20)||is('Tamuz',17)||is('Av',9)||(wd===0&&(is('Tishri',4)||is('Tamuz',18)||is('Av',10)))}
// ראש חודש. א׳ בתשרי הוא ראש השנה ולא ראש חודש
const isRC=d=>{const[n,m]=hd(d);return n===30||(n===1&&m!=='Tishri')};
// יש ראש חודש בימות החול של השבוע הזה (בשבת מסתכלים כבר על הבא)
const rcWeek=d=>{const sunday=add(d,d.getDay()===6?1:-d.getDay());return[0,1,2,3,4,5].some(i=>isRC(add(sunday,i)))};
const seasonal=(c,d)=>{const sm=isSummer(d),pick=(w,s)=>(sm&&s)||w;
 const reg=pick(c.time,c.summer),mt=pick(c.alt,c.altSummer)||reg;
 return{reg,mt,rc:pick(c.rc,c.rcSummer)||mt}};
function calc(c,d){
 // שחרית של חול: ראש חודש, ימי קריאה בתורה, ושאר הימים
 if(c.mode==='fixed'){const t=seasonal(c,d);
  return toMin(c.alt&&isRC(d)?t.rc:c.alt&&sefer(d)?t.mt:t.reg)}
 if(!c.week)return oneDay(c,d);
 // אחיד לכל השבוע: ראשון עד חמישי. בשישי ושבת מציגים כבר את השבוע הבא
 const sunday=add(d,d.getDay()>=5?7-d.getDay():-d.getDay());
 const days=[0,1,2,3,4].map(i=>add(sunday,i));
 // כלל הרב: מותר ליומיים לצאת קצרים מהדקות שנקבעו, לא לשלושה. לכן לפי היום השלישי, מעוגל לחומרא
 if(c.week==='most'){const step=5,third=days.map(x=>oneDay(c,x,true)).sort((a,b)=>a-b)[2];
  return(c.off<0?Math.floor:Math.ceil)(third/step)*step}
 const all=days.map(x=>oneDay(c,x));
 return c.week==='early'?Math.min(...all):Math.max(...all)}
function dateFor(c,now){
 if(screen==='chol')return now;
 if(isMoed())return window.LUACH?.moedDate(moedId())||now;
 const fri=add(now,now.getDay()===6?-1:(5-now.getDay()+7)%7);
 return c.day==='sat'?add(fri,1):fri}

window.ZMANIM={
 list,kind,
 // שעה של שיעור בימות החול: [יום, מספר יום, נושא, פירוט, טקסט, הגדרת זמן]
 lessonTime(s){const c=s[5];if(!c||c.mode==='text')return s[4]||'';
  if(c.mode==='fixed')return c.time||'';
  const now=new Date();return hm(oneDay(c,add(now,(s[1]-now.getDay()+7)%7)))},
 anchors:()=>Object.entries(ANCHORS).map(([k,a])=>[k,a[0]]),
 // כל תפילות המועד שיש להן שעה, לפי הסדר
 day(scr){screen=scr;saved=load();return list(scr).map(x=>{const c=conf(scr,x.id);
  return c.mode==='fixed'&&!c.time?null:{label:c.label,by:isLsn()?c.by||'רב בית הכנסת':'',time:hm(calc(c,dateFor(c,new Date())))}}).filter(Boolean)},
 get(id,now){const c=conf(screen,id),d=dateFor(c,now);let note=c.note;
  const out={time:hm(calc(c,d)),note};
  // השעות זו לצד זו: ימים רגילים, שני וחמישי, ובשבוע שיש בו ראש חודש גם שלו
  if(screen==='chol'&&c.mode==='fixed'&&c.alt){const t=seasonal(c,d);
   out.both=[hm(toMin(t.reg)),hm(toMin(t.mt))];out.sefer=sefer(d);
   out.rc=rcWeek(d)?hm(toMin(t.rc)):null;out.active=isRC(d)?2:out.sefer?1:0}
  return out},
 // זמני שבת הקרובה למסך הפרשה: כניסה ויציאה לפי ההגדרות בניהול, ורבנו תם לפי השיטה שנבחרה
 shabbatTimes(now){const was=screen;screen='shabbat';saved=load();
  const t=id=>{const c=conf('shabbat',id);return hm(calc(c,dateFor(c,now)))},sat=add(now,now.getDay()===6?0:6-now.getDay());
  const out={in:t('in'),out:t('out'),rt:hm(Math.round(SHEMESH.rt(sat)))};screen=was;return out},
 // דקות להדלקת נרות לפני השקיעה, גם ללוחיות של החגים
 candles(){const c=conf('shabbat','in');return c.mode==='rel'&&c.anchor==='shkia'?-c.off:20}};

// ---------- חלון העריכה ----------
const css=document.createElement('style');
css.textContent=`#zBtn{position:fixed;left:16px;bottom:16px;z-index:20;font:700 18px system-ui;background:#0c1740;color:#F9E6A8;border:2px solid #C9A04A;border-radius:12px;padding:12px 20px;cursor:pointer;opacity:0;transition:opacity .3s}
#zBtn.show,#zBtn:focus{opacity:1}
#zBox{position:fixed;inset:0;z-index:30;background:rgba(3,8,20,.75);display:none;align-items:flex-start;justify-content:center;overflow:auto;padding:24px 12px;direction:rtl}
#zBox.open{display:flex}
:is(#zBox,.zin) .p{background:#FBF5E6;color:#24190a;border:3px solid #C9A04A;border-radius:16px;width:min(1080px,100%);padding:22px;font:17px system-ui;box-sizing:border-box}
:is(#zBox,.zin) h2{margin:0 0 6px;font-size:26px}:is(#zBox,.zin) p{margin:0 0 14px;font-size:16px}
:is(#zBox,.zin) .r{border:3px solid #0c1740;border-radius:14px;margin:0 0 24px;background:#fff;overflow:hidden}
:is(#zBox,.zin) .h{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;background:#0c1740;color:#F9E6A8;padding:10px 16px}
:is(#zBox,.zin) .n{font-weight:900;font-size:24px}:is(#zBox,.zin) .nowbox{font-size:16px}:is(#zBox,.zin) .now{font-size:28px;margin-inline-start:8px}
:is(#zBox,.zin) .b{padding:14px 16px}
:is(#zBox,.zin) .mode{display:flex;flex-wrap:wrap;align-items:center;gap:10px;margin:0 0 12px;font-weight:800;font-size:17px}
:is(#zBox,.zin) .f{display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:15px}
:is(#zBox,.zin) .fix,:is(#zBox,.zin) .rel{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:12px;align-items:end;background:#F6EFDC;border:1px solid #d9c797;border-radius:10px;padding:12px}
:is(#zBox,.zin) fieldset{display:grid;grid-template-columns:1fr 1fr;gap:8px;border:2px solid #C9A04A;border-radius:10px;padding:8px 10px 10px;background:#fff;min-width:0}:is(#zBox,.zin) legend{font-weight:900;font-size:18px;padding:0 6px}:is(#zBox,.zin) .fix.days{grid-template-columns:repeat(auto-fit,minmax(230px,1fr))}:is(#zBox,.zin) .notef{margin-top:12px}:is(#zBox,.zin) .addp{border:3px dashed #C9A04A;border-radius:14px;padding:12px;margin:0 0 18px;font-size:19px}:is(#zBox,.zin) .addp .fix{margin-top:8px}:is(#zBox,.zin) .wide{grid-column:1/-1}
:is(#zBox,.zin) select,:is(#zBox,.zin) input,:is(#zBox,.zin) button{font:inherit;font-size:16px;padding:7px 9px;border:1px solid #b9a26a;border-radius:8px;background:#fff;color:#24190a;max-width:100%}
:is(#zBox,.zin) .f select,:is(#zBox,.zin) .f input{width:100%;min-height:42px}:is(#zBox,.zin) .mode select{width:auto;min-width:200px;min-height:42px}
:is(#zBox,.zin) .foot{display:flex;flex-wrap:wrap;gap:10px;border-top:2px solid #C9A04A;padding-top:14px}
.zin .r{border-width:2px;margin-bottom:10px}.zin .r:not(.nw)>.h{cursor:pointer}.zin .r:not(.nw):not(.open)>.b{display:none}.zin .chev::after{content:'לשינוי ▾';font-size:15px;border:1px solid #C9A04A;border-radius:8px;padding:4px 10px;display:inline-block}.zin .r.open .chev::after{content:'לסגירה ▴'}.zin .n{margin-inline-end:auto}.zin summary{cursor:pointer;font-weight:800;padding:4px}.zin button[data-z=del]{color:#9B2C2C;border-color:#d9a9a9}
:is(#zBox,.zin) button{cursor:pointer}:is(#zBox,.zin) button.main{background:#0c1740;color:#F9E6A8;border-color:#0c1740;font-weight:800;padding:9px 26px}`;
document.head.appendChild(css);

const btn=document.createElement('button');btn.id='zBtn';btn.textContent='עריכת זמנים';
const box=document.createElement('div');box.id='zBox';box.setAttribute('role','dialog');box.setAttribute('aria-label','עריכת זמנים');
// הכפתור הצף רק במסכי התצוגה. במסך הניהול קוראים ל־ZMANIM.edit
document.body.append(box);if(document.querySelector('svg')&&!window.NO_ZBTN)document.body.append(btn);
window.ZMANIM.edit=s=>{screen=s;saved=load();open()};
let hide;const show=()=>{btn.classList.add('show');clearTimeout(hide);hide=setTimeout(()=>btn.classList.remove('show'),4000)};
addEventListener('mousemove',show);addEventListener('touchstart',show);

const opts=(list,sel)=>list.map(([v,t])=>`<option value="${v}"${v===sel?' selected':''}>${t}</option>`).join('');
const esc=t=>String(t).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
function row(id,c){
 const field=(title,control,cls)=>`<label class="f${cls?' '+cls:''}">${title}${control}</label>`;
 const sel=(k,list,v)=>`<select data-k="${k}">${opts(list,v)}</select>`;
 const time=(k,title,v)=>field(title,`<input type="time" data-k="${k}" value="${v||''}">`);
 const chol=screen==='chol';
 return`<div class="r" data-id="${id}">
 <div class="h"><span class="n">${c.label}:</span><span class="nowbox">${chol?'היום':isMoed()?'במועד':'בשבת הקרובה'}<b class="now"></b></span></div>
 <div class="b">
  ${isLsn()?field('מפי',`<input data-k="by" maxlength="30" placeholder="רב בית הכנסת" value="${esc(c.by||'')}">`)+'<div style="height:10px"></div>':''}
  <label class="mode">איך נקבעת השעה:${sel('mode',[['fixed','שעה קבועה'],['rel','לפני או אחרי זמן ביום']],c.mode)}</label>
  <div class="fix${chol&&id==='sh'?' days':''}">${!chol?time('time','שעה',c.time):id!=='sh'?time('time','שעה בחורף',c.time)+time('summer','שעה בקיץ',c.summer):
   [['ימים א׳, ג׳, ד׳, ו׳','time','summer',c.time,c.summer],['שני וחמישי','alt','altSummer',c.alt,c.altSummer],['ראש חודש','rc','rcSummer',c.rc||c.alt,c.rcSummer||c.altSummer]]
   .map(([t,w,s,vw,vs])=>`<fieldset><legend>${t}</legend>${time(w,'בחורף',vw)}${time(s,'בקיץ',vs)}</fieldset>`).join('')}</div>
  <div class="rel">
   ${field('כמה דקות',`<input type="number" min="0" max="300" data-k="min" value="${Math.abs(c.off)}">`)}
   ${field('לפני או אחרי',sel('dir',[['-1','לפני'],['1','אחרי']],c.off<0?'-1':'1'))}
   ${field('איזה זמן',sel('anchor',Object.entries(ANCHORS).map(([k,a])=>[k,a[0]]),c.anchor))}
   ${field('עיגול',sel('round',[['','בלי עיגול'],['near','ל־5 דקות הקרובות'],['down','ל־5 דקות המוקדמות'],['up','ל־5 דקות המאוחרות']],c.round))}
   ${chol?field('לאורך השבוע',sel('week',[['','משתנה כל יום'],['early','אחיד לשבוע, לפי המוקדם'],['late','אחיד לשבוע, לפי המאוחר'],['most','אחיד לשבוע, עד יומיים קצרים']],c.week),'wide'):''}
  </div>
  ${chol?field('הערה מתחת לשעה (לא חובה)',`<input data-k="note" maxlength="30" value="${esc(c.note)}">`,'notef'):''}
 </div></div>`}

function newRow(){
 const t=document.createElement('template');
 t.innerHTML=row('__new',{...fx(W('תפילה חדשה','שיעור חדש'),''),mode:'',summer:'',alt:'',altSummer:'',note:''});
 const r=t.content.firstElementChild;r.classList.add('nw');
 for(const k of['mode','anchor']){const sel=r.querySelector(`[data-k="${k}"]`);
  sel.querySelectorAll('option').forEach(o=>o.removeAttribute('selected'));
  sel.insertAdjacentHTML('afterbegin','<option value="" selected>בוחרים...</option>')}
 r.querySelector('[data-k=min]').setAttribute('value','');
 return r.outerHTML}
function read(r){
 const v=k=>r.querySelector(`[data-k="${k}"]`)?.value,c=conf(screen,r.dataset.id);
 const out={mode:v('mode'),time:v('time')||(isMoed()||r.dataset.id==='__new'?'':c.time||'12:00'),anchor:v('anchor'),off:(+v('min')||0)*v('dir'),round:v('round'),week:v('week')||''};
 if(isLsn())out.by=(v('by')||'').trim();
 if(screen==='chol')Object.assign(out,{note:v('note'),summer:v('summer'),alt:v('alt'),altSummer:v('altSummer'),rc:v('rc'),rcSummer:v('rcSummer')});
 return out}
// שומרים את הערכים מהטופס, בלי לאבד את רשימת ההוספות וההסרות
const collect=root=>{saved[screen]={...Object.fromEntries([...root.querySelectorAll('.r:not(.nw)')].map(r=>[r.dataset.id,read(r)])),_del:gone(screen),_add:extra(screen)}};
function preview(root=box){
 root.querySelectorAll('.r').forEach(r=>{const c={...conf(screen,r.dataset.id),...read(r)};
  r.querySelector('.fix').style.display=c.mode==='fixed'?'':'none';
  r.querySelector('.rel').style.display=c.mode==='rel'?'':'none';
  const most=c.week==='most';
  r.querySelector('[data-k=round]').closest('label').style.display=most?'none':'';
  r.querySelector('.now').textContent=!c.mode||(c.mode==='fixed'&&!c.time)||(c.mode==='rel'&&!c.anchor)?'—':hm(calc(c,dateFor(c,new Date())))})}
function open(){
 box.innerHTML=`<div class="p"><h2>${screen==='chol'?'זמני התפילות בימות החול':'זמני השבת'}</h2>
 <p>המספר הגדול בכל תיבה הוא השעה שתופיע ${screen==='chol'?'היום':'בשבת הקרובה'}. הזמנים מחושבים ל${SHEMESH.place().name}.</p>
 ${list(screen).map(x=>row(x.id,conf(screen,x.id))).join('')}
 <div class="foot"><button class="main" data-a="save">שמור</button><button data-a="close">ביטול</button><button data-a="export">גיבוי לקובץ</button><button data-a="import">טעינה מקובץ</button></div></div>`;
 box.classList.add('open');preview()}
const close=()=>box.classList.remove('open');
const store=()=>localStorage.setItem(KEY,JSON.stringify(saved));
btn.onclick=open;
box.addEventListener('input',()=>preview());
// אותם זמנים בתוך עמוד הניהול, בלי חלון צף. scr: chol או shabbat
window.ZMANIM.inline=(el,scr,done)=>{
 const opened=new Set();
 const draw=()=>{screen=scr;saved=load();el.innerHTML=`<div class="p"><h2>${W('זמני תפילות ','שיעורי תורה ')+(scr==='chol'?'ימות החול':scr.endsWith('shabbat')?W('שבת','לשבת'):W('','ל')+window.LUACH.MOADIM.find(m=>m[0]===moedId())[1])}</h2>
  <p>לוחצים על שורה כדי לשנות אותה. השעה שבשורה היא זו שתופיע ${scr==='chol'?'היום':isMoed()?'במועד':'בשבת הקרובה'}, לפי הזמנים של ${SHEMESH.place().name}.</p>
  ${list(scr).map(x=>row(x.id,conf(scr,x.id))).join('')}
  <details class="addp"><summary>+ ${W('הוספת תפילה','הוספת שיעור')}</summary><div class="fix">
   <label class="f">${W('שם התפילה','שם השיעור')}<input data-new="label" maxlength="40"></label>
   ${scr==='shabbat'?'<label class="f">באיזה חלק<select data-new="group"><option value="eve">ליל שבת</option><option value="am">שבת בבוקר</option><option value="pm">אחה״צ ומוצ״ש</option></select></label>':''}</div>
   ${newRow()}
   <button class="main" data-z="add">${W('הוספת תפילה','הוספת שיעור')}</button></details>
  <div class="foot"><button class="main" data-z="save" style="margin-inline-start:auto">שמירה</button></div></div>`;
  // כפתור שמירה בתוך כל תיבה, כדי לא לרדת לסוף החלק
  el.querySelectorAll('.r:not(.nw)').forEach(r=>{r.classList.toggle('open',opened.has(r.dataset.id));const h=r.querySelector('.h');h.tabIndex=0;h.setAttribute('role','button');h.insertAdjacentHTML('beforeend','<span class="chev"></span>')});
  el.querySelectorAll('.r:not(.nw)').forEach(r=>r.querySelector('.b').insertAdjacentHTML('beforeend',`<div style="display:flex;justify-content:space-between;gap:10px;margin-top:12px">${['in','out'].includes(r.dataset.id)?'<span></span>':'<button data-z="del">'+W('הסרת התפילה','הסרת השיעור')+'</button>'}<button class="main" data-z="save">שמירה</button></div>`));preview(el)};
 el.className='zin';draw();
 el.oninput=()=>{screen=scr;preview(el)};
 const toggle=e=>{const h=e.target.closest('.r:not(.nw)>.h');if(!h)return;const r=h.parentElement,on=r.classList.toggle('open');opened[on?'add':'delete'](r.dataset.id)};
 el.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){if(e.target.matches('.h'))e.preventDefault();toggle(e)}};
 el.onclick=async e=>{toggle(e);const a=e.target.dataset.z;if(!a)return;screen=scr;saved=load();
  if(a==='save'){collect(el);store();done&&done('נשמר')}
  if(a==='del'){const id=e.target.closest('.r').dataset.id;
   if(!await ask(W('להסיר את התפילה "','להסיר את השיעור "')+conf(scr,id).label+'"?'))return;screen=scr;saved=load();
   collect(el);const x=saved[scr];
   if(SCREENS[scr][id])x._del=[...x._del,id];else{x._add=x._add.filter(p=>p.id!==id);delete x[id]}
   store();draw();done&&done(W('התפילה הוסרה','השיעור הוסר'))}
  if(a==='add'){const v=k=>el.querySelector(`[data-new="${k}"]`)?.value.trim(),label=v('label'),n=read(el.querySelector('.r.nw'));
   if(!label)return alert(W('כותבים שם לתפילה.','כותבים שם לשיעור.'));
   if(!n.mode)return alert('בוחרים איך נקבעת השעה.');
   if(n.mode==='fixed'&&!n.time)return alert('בוחרים שעה.');
   if(n.mode==='rel'&&!n.anchor)return alert('בוחרים לפי איזה זמן.');
   const id='x'+Date.now().toString(36);collect(el);
   saved[scr]._add=[...saved[scr]._add,{id,label,time:n.time,group:v('group')||''}];saved[scr][id]=n;
   store();draw();done&&done(W('התפילה נוספה','השיעור נוסף'))}}};
box.addEventListener('click',async e=>{const a=e.target.dataset.a;if(!a)return;
 if(a==='save'){collect(box);store();close()}
 if(a==='close')close();
 if(a==='export'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob([JSON.stringify(saved,null,1)],{type:'application/json'}));l.download='גיבוי-זמנים.json';l.click()}
 if(a==='import'){const f=document.createElement('input');f.type='file';f.accept='.json';
  f.onchange=async()=>{try{const data=JSON.parse(await f.files[0].text());if(!data.chol&&!data.shabbat)throw 0;saved=data;store();open()}catch{alert('הקובץ אינו גיבוי זמנים')}};f.click()}
});
addEventListener('keydown',e=>{if(e.key==='Escape')close()});
})();
