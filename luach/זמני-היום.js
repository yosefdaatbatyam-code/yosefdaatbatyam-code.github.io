// זמני ההלכה של היום והלימוד היומי. משותף למסך הנפרד ולפס הרץ.
(()=>{
const KEY='hahida-limud2';
const hm=m=>{m=Math.round(m);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const ymd=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;

// הילולות צדיקים: [שם, יום, חודש עברי]
const SAGES=[
 ['גדליה בן אחיקם',3,'Tishri'],['הגר״א מווילנא',19,'Tishri'],['רבי נחמן מברסלב',18,'Tishri'],['רבי לוי יצחק מברדיטשוב',25,'Tishri'],
 ['מרן הרב עובדיה יוסף',3,'Heshvan'],['רחל אמנו',11,'Heshvan'],['החזון איש',15,'Heshvan'],['הרב מאיר כהנא הי״ד',18,'Heshvan'],
 ['המגיד ממזריטש',19,'Kislev'],
 ['הרמב״ם',20,'Tevet'],['רבי יעקב אבוחצירא',20,'Tevet'],['בעל התניא',24,'Tevet'],
 ['הבבא סאלי',4,'Shevat'],['הרש״ש – רבי שלום שרעבי',10,'Shevat'],['הרבי מקוצק',22,'Shevat'],
 ['משה רבנו',7,'Adar'],['החיד״א – רבי חיים יוסף דוד אזולאי',11,'Adar'],['רבי אלימלך מליז׳נסק',21,'Adar'],
 ['מרן רבי יוסף קארו',13,'Nisan'],['יהושע בן נון',26,'Nisan'],
 ['רבי מאיר בעל הנס',14,'Iyar'],['רבי שמעון בר יוחאי',18,'Iyar'],['הרמח״ל',26,'Iyar'],['שמואל הנביא',28,'Iyar'],
 ['דוד המלך',6,'Sivan'],['הבעל שם טוב',6,'Sivan'],['הרב מרדכי אליהו',25,'Sivan'],
 ['הרבי מלובביץ׳',3,'Tamuz'],['אור החיים הקדוש',15,'Tamuz'],['הרב בן ציון אבא שאול',19,'Tamuz'],['רש״י',29,'Tamuz'],
 ['אהרן הכהן',1,'Av'],['האר״י הקדוש',5,'Av'],
 ['הרב קוק',3,'Elul'],['הבן איש חי',13,'Elul'],['המהר״ל מפראג',18,'Elul'],['החפץ חיים',24,'Elul'],['הרב בן ציון מאיר חי עוזיאל',24,'Elul']
].map(([name,d,m])=>({name,d,m}));

// מה להציג: נשמר רק מה ששונה מברירת המחדל
const SHOW='hahida-zmanim-show';
const prefs=()=>{let p={};try{p=JSON.parse(localStorage.getItem(SHOW))||{}}catch{}return{set:p.set||{},custom:p.custom||[]}};
const BASIC=new Set(['עלות השחר','משיכיר בין תכלת ללבן','הנץ החמה','סוף זמן קריאת שמע (מג״א)','סוף זמן קריאת שמע (גר״א)','סוף זמן תפילה (גר״א)','חצות היום','מנחה גדולה','מנחה קטנה','פלג המנחה','שקיעה','צאת שבת (8.5 מעלות)','דף היומי בבלי','דף היומי ירושלמי','משנה יומית','רמב״ם יומי – פרק אחד','רמב״ם יומי – שלושה פרקים']);
const shown=key=>{const v=prefs().set[key];return v!==undefined?v:key.startsWith('הילולה:')||BASIC.has(key)};
const sages=()=>[...SAGES,...prefs().custom].map(s=>({...s,key:'הילולה:'+s.name}));
// הילולות היום וששת הימים הבאים
function hillulot(now=new Date()){
 const list=sages().filter(s=>shown(s.key)),day=LUACH.halachicDay(now),out=[];
 for(let i=0;i<7;i++){const x=LUACH.add(day,i);list.filter(s=>LUACH.isYahrzeit(s,x)).forEach(s=>out.push([i===0?'היום':i===1?'מחר':new Intl.DateTimeFormat('he-IL',{weekday:'long'}).format(x),s.name]))}
 return out}

function allTimes(d=new Date()){
 const s=(rising,zen)=>SHEMESH.sun(d,rising,zen);
 const netz=s(true),shkia=s(false),alot=s(true,106.1),night=s(false,106.1),h=(shkia-netz)/12,hm72=(night-alot)/12;
 return[['עלות השחר',alot],['משיכיר בין תכלת ללבן',s(true,101)],['הנץ החמה',netz],
  ['סוף זמן קריאת שמע (מג״א)',alot+3*hm72],['סוף זמן קריאת שמע (גר״א)',netz+3*h],['סוף זמן תפילה (גר״א)',netz+4*h],
  ['חצות היום',(netz+shkia)/2],['מנחה גדולה',(netz+shkia)/2+Math.max(30,h/2)],['מנחה קטנה',netz+9.5*h],
  ['פלג המנחה',netz+10.75*h],['שקיעה',shkia],['צאת שבת (8.5 מעלות)',s(false,98.5)],
  ['סוף זמן תפילה (מג״א)',alot+4*hm72],['צאת הכוכבים לרבנו תם (72 דקות)',shkia+72],['חצות הלילה',(netz+shkia)/2+720]].map(([t,m])=>[t,hm(m)])}
const times=d=>allTimes(d).filter(([t])=>shown(t));

// הלימוד היומי מגיע מספריא (חינם, נשלח רק התאריך) ונשמר, כדי לעבוד גם כשאין אינטרנט
const WANT=[['Daf Yomi','דף היומי בבלי'],['Yerushalmi Yomi','דף היומי ירושלמי'],['Daily Mishnah','משנה יומית'],
 ['Daily Rambam','רמב״ם יומי – פרק אחד'],['Daily Rambam (3 Chapters)','רמב״ם יומי – שלושה פרקים'],
 ['Parashat Hashavua','פרשת השבוע'],['Haftarah','הפטרה'],['Halakhah Yomit','הלכה יומית'],['Arukh HaShulchan Yomi','ערוך השולחן היומי'],['Tanakh Yomi','תנ״ך יומי'],
 ['929','פרק 929'],['Daf a Week','דף השבוע'],['Chok LeYisrael','חק לישראל'],['Tanya Yomi','תניא יומי']];
const cache=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
let asking=false;
async function fetchStudy(){
 if(asking)return;asking=true;
 const all=cache(),keep={};
 try{
  for(let i=0;i<8;i++){const d=new Date();d.setDate(d.getDate()+i);const k=ymd(d);
   if(all[k]){keep[k]=all[k];continue}
   const r=await fetch(`https://www.sefaria.org/api/calendars?diaspora=0&year=${d.getFullYear()}&month=${d.getMonth()+1}&day=${d.getDate()}`);
   const items=(await r.json()).calendar_items;
   keep[k]=WANT.map(([en,he])=>{const x=items.find(c=>c.title.en===en);return[he,x?x.displayValue.he.replace(/^(תלמוד ירושלמי|משנה) /,''):'—']})}
  localStorage.setItem(KEY,JSON.stringify(keep));dispatchEvent(new Event('limud'));
 }catch{}finally{asking=false}}
function allStudy(){const today=cache()[ymd(new Date())];
 const last=new Date();last.setDate(last.getDate()+6);
 if(!today||!cache()[ymd(last)])fetchStudy();
 return today||WANT.map(([,he])=>[he,'—'])}
const study=()=>allStudy().filter(([t])=>shown(t));
window.HAYOM={times,study,hillulot,sages,shown,prefs,SHOW,all:()=>({times:allTimes().map(x=>x[0]),study:WANT.map(x=>x[1])})}})();
