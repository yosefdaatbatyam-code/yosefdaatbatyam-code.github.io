// זמני ההלכה של היום והלימוד היומי. משותף למסך הנפרד ולפס הרץ.
(()=>{
const KEY='hahida-limud';
const hm=m=>{m=Math.round(m);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const ymd=d=>`${d.getFullYear()}-${d.getMonth()+1}-${d.getDate()}`;

function times(d=new Date()){
 const s=(rising,zen)=>SHEMESH.sun(d,rising,zen);
 const netz=s(true),shkia=s(false),alot=s(true,106.1),night=s(false,106.1),h=(shkia-netz)/12,hm72=(night-alot)/12;
 return[['עלות השחר',alot],['משיכיר בין תכלת ללבן',s(true,101)],['הנץ החמה',netz],
  ['סוף זמן קריאת שמע (מג״א)',alot+3*hm72],['סוף זמן קריאת שמע (גר״א)',netz+3*h],['סוף זמן תפילה (גר״א)',netz+4*h],
  ['חצות היום',(netz+shkia)/2],['מנחה גדולה',(netz+shkia)/2+Math.max(30,h/2)],['מנחה קטנה',netz+9.5*h],
  ['פלג המנחה',netz+10.75*h],['שקיעה',shkia],['צאת שבת (8.5 מעלות)',s(false,98.5)]].map(([t,m])=>[t,hm(m)])}

// הלימוד היומי מגיע מספריא (חינם, נשלח רק התאריך) ונשמר, כדי לעבוד גם כשאין אינטרנט
const WANT=[['Daf Yomi','דף היומי בבלי'],['Yerushalmi Yomi','דף היומי ירושלמי'],['Daily Mishnah','משנה יומית'],
 ['Daily Rambam','רמב״ם יומי – פרק אחד'],['Daily Rambam (3 Chapters)','רמב״ם יומי – שלושה פרקים']];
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
function study(){const today=cache()[ymd(new Date())];
 const last=new Date();last.setDate(last.getDate()+6);
 if(!today||!cache()[ymd(last)])fetchStudy();
 return today||WANT.map(([,he])=>[he,'—'])}
window.HAYOM={times,study}})();
