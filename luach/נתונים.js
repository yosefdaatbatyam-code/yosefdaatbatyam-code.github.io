// הנתונים המשותפים לכל המסכים ולמסך הניהול. הכל נשמר בדפדפן של המכשיר.
// ---------- שאלות והודעות בתוך הדף ----------
window.ask=(msg,onlyOk)=>new Promise(done=>{const d=document.createElement('dialog');d.dir='rtl';
 d.style.cssText='margin:auto;max-width:min(440px,92vw);border:3px solid #C9A04A;border-radius:16px;padding:22px;background:#FBF5E6;color:#14203A;font:700 19px/1.5 system-ui,sans-serif;text-align:center';
 const p=document.createElement('p');p.textContent=msg;p.style.cssText='margin:0 0 18px';d.append(p);
 const btn=(text,value,main)=>{const b=document.createElement('button');b.type='button';b.textContent=text;
  b.style.cssText='font:700 18px system-ui;min-width:110px;min-height:44px;margin:0 6px;border:2px solid #14203A;border-radius:10px;cursor:pointer;'+(main?'background:#14203A;color:#F9E6A8':'background:#fff;color:#14203A');
  b.onclick=()=>{d.close();d.remove();done(value)};d.append(b)};
 btn(onlyOk?'בסדר':'כן',true,true);if(!onlyOk)btn('ביטול',false);
 d.oncancel=()=>{d.remove();done(false)};document.body.append(d);d.showModal()});
window.alert=msg=>{ask(msg,true)};

window.LUACH=(()=>{
const read=(k,def)=>{try{const v=JSON.parse(localStorage.getItem(k));return v==null?def:v}catch{return def}};
const write=(k,v)=>localStorage.setItem(k,JSON.stringify(v));
const esc=t=>String(t??'').replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};

// ---------- תאריך עברי ----------
function gem(n){let s='';const v=[[400,'ת'],[300,'ש'],[200,'ר'],[100,'ק'],[90,'צ'],[80,'פ'],[70,'ע'],[60,'ס'],[50,'נ'],[40,'מ'],[30,'ל'],[20,'כ'],[10,'י'],[9,'ט'],[8,'ח'],[7,'ז'],[6,'ו'],[5,'ה'],[4,'ד'],[3,'ג'],[2,'ב'],[1,'א']];
 for(const[k,c]of v){if(n===15){s+='טו';break}if(n===16){s+='טז';break}while(n>=k){s+=c;n-=k}}
 return s.length>1?s.slice(0,-1)+'״'+s.slice(-1):s+'׳'}
// לפי סדר השנה מתשרי
const MONTHS=[['Tishri','תשרי'],['Heshvan','חשוון'],['Kislev','כסלו'],['Tevet','טבת'],['Shevat','שבט'],['Adar','אדר'],['Adar I','אדר א׳'],['Adar II','אדר ב׳'],['Nisan','ניסן'],['Iyar','אייר'],['Sivan','סיוון'],['Tamuz','תמוז'],['Av','אב'],['Elul','אלול']];
const fmt=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long',year:'numeric'});
const heb=d=>{const p={};fmt.formatToParts(d).forEach(x=>p[x.type]=x.value);return{d:+p.day,m:p.month,y:+p.year}};
const monthName=m=>(MONTHS.find(x=>x[0]===m)||[,m])[1];
const hebText=d=>{const h=heb(d);return`${gem(h.d)} ב${monthName(h.m)} ${gem(h.y%1000)}`};

// שקיעה בבת ים, בדקות מחצות הלילה
const shkia=d=>SHEMESH.min(d,false);
const mins=d=>d.getHours()*60+d.getMinutes();
// היום ההלכתי: אחרי השקיעה כבר התאריך הבא
const halachicDay=now=>mins(now)>=shkia(now)?add(now,1):now;

// ---------- אזכרות ----------
const settings=()=>({adar:'both',pin:'',...read('hahida-settings',{})});
const azkarot=()=>read('hahida-azkarot',[]);
function isYahrzeit(a,date){
 const h=heb(date);if(!a.d||!a.m)return false;
 const adar=/^Adar/;
 if(adar.test(a.m)){
  if(!adar.test(h.m))return false;
  // שנה מעוברת
  if(h.m!=='Adar'){
   const want=a.m==='Adar I'?['Adar I']:a.m==='Adar II'?['Adar II']:{both:['Adar I','Adar II'],1:['Adar I'],2:['Adar II']}[settings().adar];
   if(!want.includes(h.m))return false}
 }else if(a.m!==h.m)return false;
 // ל' בחודש שאין בו השנה ל' יום: מוצג בכ״ט
 return +a.d===h.d||(+a.d===30&&h.d===29&&heb(add(date,1)).d===1)}
function memorial(now){
 const day=halachicDay(now),list=azkarot(),y=heb(day).y,idx=m=>MONTHS.findIndex(x=>x[0]===m);
 const fresh=a=>a.y&&(y-a.y===0||(y-a.y===1&&idx(a.m)>=idx(heb(day).m)));
 const today=list.filter(a=>isYahrzeit(a,day)),week=[];
 for(let i=1;i<=6;i++){const x=add(day,i);list.filter(a=>isYahrzeit(a,x)).forEach(a=>week.push({...a,when:x}))}
 return{today,week,always:list.filter(a=>a.always),fresh}}

// ---------- הודעות ----------
const allHodaot=()=>{const saved=read('hahida-hodaot',[]),ids=new Set(saved.map(m=>m.id));
 return saved.concat((localStorage.getItem('hahida-shul')?[]:window.MODAOT||[]).filter(m=>!ids.has(m.id)))};
const hodaot=()=>allHodaot().filter(m=>!m.del);
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
function activeMessages(now){
 const t=iso(now),hm=String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0');
 return hodaot().filter(m=>m.on!==false&&(!m.from||t>=m.from)&&(!m.to||t<=m.to)&&(!m.days?.length||m.days.includes(now.getDay()))&&(!m.hFrom||hm>=m.hFrom)&&(!m.hTo||hm<=m.hTo))}

// מודעה על כל המסך: תמונה מוכנה, או טקסט על רקע שנבחר. המידות לפי רוחב המסגרת
const BGS={parch:['radial-gradient(circle,#FBF0D0,#E4C98A)','#3a2708'],navy:['radial-gradient(circle,#1d3166,#0b1330)','#F9E6A8'],cream:['#FFFDF6','#14203A']};
function poster(m){
 const box='position:absolute;inset:0;z-index:9;';
 if(m.img)return`<img class="poster" src="${esc(m.img)}" alt="${esc(m.title)}" style="${box}width:100%;height:100%;object-fit:contain;background:#0d1530">`;
 const own=String(m.bg).startsWith('data:image/'),[bg,ink]=own?[`url('${esc(m.bg)}') center/cover`,m.ink==='dark'?'#14203A':'#fff']:BGS[m.bg]||BGS.navy;
 const n=(m.text||'').length,size=n>260?2.4:n>150?3:n>60?3.8:4.8,shadow=own&&m.ink!=='dark'?'text-shadow:0 .15cqw .8cqw #000;':'';
 return`<div class="poster" style="${box}display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2cqw;padding:5cqw 8cqw;text-align:center;background:${bg};color:${ink};${shadow}font-family:'Frank Ruhl Libre',David,serif;${fontCss(m.font)}border:.6cqw double #C9A04A"><b style="font-size:6.4cqw;font-weight:900;line-height:1.15">${esc(m.title)}</b><span style="font-size:${size}cqw;line-height:1.45;white-space:pre-line">${esc(m.text)}</span></div>`}

// ---------- גופנים למודעות ----------
const FONTS=[['Suez One','מודגש ומכובד',400],['David Libre','דוד',700],['Frank Ruhl Libre','פרנק ריהל',700],['Bellefair','עדין ומהודר',400],['Noto Serif Hebrew','ספרותי',800],['Noto Rashi Hebrew','כתב רש״י',700],['Bona Nova','בונה נובה',700],['Bona Nova SC','בונה נובה רחב',700],['Tinos','טיימס',700],['Libertinus Serif','ליברטינוס',700],['Secular One','עבה ומודרני',400],['Heebo','חיבו',800],['Assistant','אסיסטנט',700],['Rubik','רוביק מעוגל',700],['Alef','אלף',700],['Arimo','אריאל',700],['Open Sans','פתוח ונקי',700],['Noto Sans Hebrew','נקי',700],['IBM Plex Sans Hebrew','טכני',700],['Miriam Libre','מרים',700],['Varela Round','עגול',400],['M PLUS 1p','ישר',700],['M PLUS Rounded 1c','עגול ועבה',800],['Fredoka','רך ושמח',600],['Karantina','גבוה וצר',700],['Amatic SC','צר בכתב יד',700],['Playpen Sans Hebrew','כתב יד ברור',700],['Solitreo','כתב יד ספרדי',400],['Cousine','מכונת כתיבה',700],['Handjet','נקודות כמו לוח אלקטרוני',700]];
document.head.insertAdjacentHTML('beforeend','<link rel="stylesheet" href="https://fonts.googleapis.com/css?family=Suez+One:400|David+Libre:400,700|Frank+Ruhl+Libre:400,700|Bellefair:400|Noto+Serif+Hebrew:400,800|Noto+Rashi+Hebrew:400,700|Bona+Nova:400,700|Bona+Nova+SC:400,700|Tinos:400,700|Libertinus+Serif:400,700|Secular+One:400|Heebo:400,800|Assistant:400,700|Rubik:400,700|Alef:400,700|Arimo:400,700|Open+Sans:400,700|Noto+Sans+Hebrew:400,700|IBM+Plex+Sans+Hebrew:400,700|Miriam+Libre:400,700|Varela+Round:400|M+PLUS+1p:400,700|M+PLUS+Rounded+1c:400,800|Fredoka:400,600|Karantina:400,700|Amatic+SC:400,700|Playpen+Sans+Hebrew:400,700|Solitreo:400|Cousine:400,700|Handjet:400,700&display=swap">');
const fontCss=n=>{const f=FONTS.find(x=>x[0]===n);return f?`font-family:'${f[0]}',serif;`:''};

// ---------- מועדים ----------
// [מזהה, שם, חודש, יום ראשון, כמה ימים]
const MOADIM=[['rosh','ראש השנה א׳','Tishri',1,1],['rosh2','ראש השנה ב׳','Tishri',2,1],['kippur','יום כיפור','Tishri',10,1],['sukkot','סוכות','Tishri',15,1],['chmsukkot','חול המועד סוכות','Tishri',16,6],['simchat','שמיני עצרת ושמחת תורה','Tishri',22,1],
 ['chanuka','חנוכה','Kislev',25,8],['purim','פורים','Adar',14,1],['pesach','פסח','Nisan',15,1],['chmpesach','חול המועד פסח','Nisan',16,5],['pesach7','שביעי של פסח','Nisan',21,1],['shavuot','שבועות','Sivan',6,1],['av','תשעה באב','Av',9,1]];
// תשעה באב שחל בשבת נדחה ליום ראשון
const startsOn=d=>{const h=heb(d),m=h.m==='Adar II'?'Adar':h.m;
 if(m==='Av'&&(h.d===9&&d.getDay()!==6||h.d===10&&d.getDay()===0))return MOADIM.find(x=>x[0]==='av');
 return MOADIM.find(x=>x[2]===m&&x[3]===h.d&&x[0]!=='av')};
// המועד שבו אנחנו נמצאים, ואם לא, הקרוב ביותר. in: בעוד כמה ימים
function nextMoed(now){const today=halachicDay(now);
 for(let k=0;k<8;k++){const start=add(today,-k),m=startsOn(start);if(m&&k<m[4])return{m,start,in:0}}
 for(let i=1;i<=400;i++){const start=add(today,i),m=startsOn(start);if(m)return{m,start,in:i}}}
// התאריך הקרוב של מועד מסוים
function moedDate(id){const today=halachicDay(new Date());
 for(let i=-7;i<=400;i++){const d=add(today,i),m=startsOn(d);if(m&&m[0]===id&&i+m[4]>0)return d}}
// התפילות שהוזנו למועד (מחושבות בזמנים.js)
const moedTimes=id=>window.ZMANIM?ZMANIM.day('moed:'+id):[];

// ---------- מסכים ----------
const SHIUR_BOARDS=[['columns','עמודה לכל יום (ספרייה)','מסך-עמודות.html'],['arches','היכל הקשתות (עם תמונת השיעור)','מסך-שיעורים.html']];
const ANIMS=[['fade','דהייה רכה'],['slide','החלקה לצד'],['zoom','התקרבות'],['page','דפדוף'],['curtain','פתיחה מהאמצע'],['up','עולה מלמטה'],['down','יורד מלמעלה'],['zoomout','צומח מהאמצע'],['circle','עיגול שנפתח'],['diagonal','ניגוב באלכסון'],['blinds','וילון מלמעלה'],['flip','היפוך'],['swing','נפתח כמו דלת'],['blur','מטושטש לחד'],['mix','מתחלף: בכל מעבר הנפשה אחרת'],['none','בלי הנפשה']];
// ערכות הלוחות המעוטרים, ואילו מסכים יכולים לשבת בהן
const BOARD_SETS=[['e','התמונות שלי'],['a','אבן וזהב (כל החגים)'],['b1','תכלת ושמיים'],['b2','בורדו מזרחי'],['b3','ספריית עץ'],['c1','ירושלים תכלת'],['c2','בורדו ועמודים'],['c3','עץ וספרים'],['d','קשתות ברוחב המסך']];
const BOARD_SCREENS=['chol','shabbat','moed','shiurim','lsnshabbat','lsnmoed','hodaot'];
const SCREENS=[
 {id:'chol',name:'תפילות ימות החול',file:'מסך-חול-שיש.html',sec:25,when:'weekday'},
 {id:'shabbat',name:'תפילות שבת',file:'מסך-שבת.html',sec:25,when:'shabbat'},
 {id:'parasha',name:'פרשת השבוע וזמני שבת',file:'מסך-פרשה.html',sec:20,when:'always'},
 {id:'moed',name:'מועדים',file:'מסך-מועדים.html',sec:25,when:'always',before:7},
 {id:'shiurim',name:'שיעורי תורה',file:'מסך-שיעורים.html',sec:20,when:'weekday'},
 {id:'lsnshabbat',name:'שיעורי תורה לשבת',file:'מסך-מועדים.html?s=shabbat',sec:20,when:'shabbat'},
 {id:'lsnmoed',name:'שיעורי תורה למועדים',file:'מסך-מועדים.html?s=moed',sec:20,when:'always'},
 {id:'halacha',name:'זמני הלכה ולימוד יומי',file:'מסך-הלכה.html',sec:25,when:'always'},
 {id:'azkarot',name:'לעילוי נשמת',file:'מסך-אזכרות.html',sec:25,when:'always'},
 {id:'hantzacha',name:'לוח הנצחה',file:'מסך-הנצחה.html',sec:25,when:'always'},
 {id:'hodaot',name:'מודעות',file:'מסך-הודעות.html',sec:10,when:'always'},
 {id:'tormim',name:'תורמי בית הכנסת',file:'מסך-תורמים.html',sec:20,when:'always'}];
const screens=()=>{const saved=read('hahida-screens',[]);
 const list=saved.map(s=>{const base=SCREENS.find(b=>b.id===s.id);return base&&{...base,on:true,...s,file:base.file,name:base.name}}).filter(Boolean);
 SCREENS.forEach(b=>{if(!list.some(s=>s.id===b.id))list.push({...b,on:true})});
 list.find(s=>s.id==='shabbat').when='shabbat';
 list.find(s=>s.id==='moed').when='always';
 list.find(s=>s.id==='lsnshabbat').when='shabbat';
 list.find(s=>s.id==='lsnmoed').when='always';
 // הלוח של שיעורי התורה נבחר בלשונית "שיעורים" בניהול
 list.find(s=>s.id==='shiurim').file=(SHIUR_BOARDS.find(b=>b[0]===read('hahida-shiurim-design','columns'))||SHIUR_BOARDS[0])[2];
 // עיצוב מעוטר שנבחר למסך בניהול גובר על העיצוב הקיים
 const clock={clock:'מסך-שעון.html',clock2:'מסך-שעון-חגיגי.html'}[read('hahida-halacha-design','')];
 if(clock)list.find(s=>s.id==='halacha').file=clock;
 const boards=read('hahida-boards',{});
 list.forEach(s=>{if(boards[s.id])s.file=(boards[s.id]==='e'?'מסך-לוח.html':'מסך-לוח-קולאז.html')+'?s='+s.id+'&b='+boards[s.id]});
 return list};
// שבת: מהיום שנבחר (ברירת מחדל: חמישי בשקיעה) עד מוצאי שבת. חול: כל השאר, ועד חצות היום בשישי
function fits(when,now,from='eve'){const d=now.getDay(),m=mins(now),night=shkia(now)+40;
 const shabbat=(from==='eve'?d===4&&m>=shkia(now):d>=+from&&d<5)||d===5||(d===6&&m<night);
 const weekday=d<5||(d===5&&m<720)||(d===6&&m>=night);
 return when==='shabbat'?shabbat:when==='weekday'?weekday:true}
function hasContent(id,now){
 if(id==='shiurim'&&localStorage.getItem('hahida-shul')&&!(read('hahida-shiurim',[])||[]).length)return false;
 // מסך המועדים: רק בתוך הזמן שנבחר לפני המועד, וכשהוזנו לו זמנים
 if(id==='moed'){const n=nextMoed(now);return!!n&&n.in<=screens().find(s=>s.id==='moed').before&&moedTimes(n.m[0]).length>0}
 if(id==='lsnshabbat')return!!window.ZMANIM&&ZMANIM.day('lsn:shabbat').length>0;
 if(id==='lsnmoed'){const n=nextMoed(now);return!!n&&n.in<=screens().find(s=>s.id==='moed').before&&!!window.ZMANIM&&ZMANIM.day('lsn:moed:'+n.m[0]).length>0}
 if(id==='azkarot'){const m=memorial(now);return!!(m.today.length+m.week.length+m.always.length)}
 if(id==='hodaot')return activeMessages(now).length>0;
 if(id==='hantzacha')return azkarot().length>0;
 if(id==='tormim')return!!(localStorage.getItem('hahida-tormim')||'').trim();
 return true}

return{BOARD_SETS,BOARD_SCREENS,MOADIM,nextMoed,moedDate,moedTimes,SHIUR_BOARDS,ANIMS,FONTS,fontCss,read,write,esc,add,gem,MONTHS,monthName,heb,hebText,halachicDay,settings,azkarot,memorial,isYahrzeit,hodaot,allHodaot,poster,activeMessages,screens,fits,hasContent,iso};
})();
