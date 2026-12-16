// חישוב השמש, לפי השיטה של https://luach-yehudi.pages.dev (זריחה ושקיעה בגובה פני הים, צאת 8.5 מעלות, עלות 16.1 מעלות).
(()=>{
// לתצוגה מקדימה: ?now=2026-12-18T15:00 בסוף הכתובת מריץ את המסך כאילו זה הזמן
const pick=new URLSearchParams(location.search).get('now');
if(pick){const Real=Date,diff=new Real(pick).getTime()-Real.now();
 if(!Number.isNaN(diff))window.Date=class extends Real{constructor(...a){a.length?super(...a):super(Real.now()+diff)}static now(){return Real.now()+diff}}}
const RAD=Math.PI/180,MIN=60000,DAY=864e5;
// יישובים: [שם, רוחב, אורך, גובה במטרים, דקות הדלקת נרות לפני השקיעה]. ברירת המחדל: בת ים
const CITIES=[['בת ים',32.0171,34.7454,15,20],['אופקים',31.3141,34.6203,135,20],['אילת',29.5577,34.9519,20,20],['אלעד',32.0522,34.9512,150,20],['אריאל',32.1043,35.1745,570,20],['אשדוד',31.8044,34.6553,30,20],['אשקלון',31.6688,34.5743,40,20],['באר שבע',31.2518,34.7913,280,20],['בית שמש',31.7470,34.9881,300,20],['ביתר עילית',31.6978,35.1221,700,20],['בני ברק',32.0807,34.8338,40,20],['דימונה',31.0686,35.0338,550,20],['חדרה',32.4340,34.9197,30,20],['חולון',32.0158,34.7874,30,20],['חיפה',32.7940,34.9896,200,30],['טבריה',32.7922,35.5312,-190,20],['ירושלים',31.7780,35.2354,754,40],['מודיעין',31.8928,35.0104,250,20],['מודיעין עילית',31.9323,35.0442,300,20],['נהריה',33.0059,35.0941,10,20],['נצרת',32.6996,35.3035,340,20],['נתיבות',31.4221,34.5887,140,20],['נתניה',32.3215,34.8532,30,20],['עכו',32.9281,35.0765,10,20],['עפולה',32.6078,35.2897,60,20],['פתח תקווה',32.0871,34.8875,50,40],['צפת',32.9646,35.4960,850,20],['קריית שמונה',33.2073,35.5695,150,20],['ראשון לציון',31.9730,34.7925,50,20],['רחובות',31.8928,34.8113,50,20],['רמת גן',32.0684,34.8248,50,20],['תל אביב',32.0853,34.7818,20,20]];
// שיטות החישוב. הראשונה בכל שורה היא ברירת המחדל
const METHODS={
 height:['הנץ והשקיעה',[['sea','בגובה פני הים'],['city','לפי גובה היישוב']]],
 tzeit:['צאת שבת',[['8.5','8.5 מעלות'],['m30','30 דקות אחרי השקיעה'],['m35','35 דקות אחרי השקיעה'],['m40','40 דקות אחרי השקיעה']]],
 alot:['עלות השחר ומגן אברהם',[['16.1','16.1 מעלות'],['f72','72 דקות שוות'],['z72','72 דקות זמניות']]],
 rt:['רבנו תם',[['f72','72 דקות שוות (כסא רחמים)'],['z72','72 דקות זמניות']]]};
const stored=k=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return{}}};
function place(){const p=stored('hahida-location');
 if(p.city==='other'&&isFinite(p.lat)&&isFinite(p.lng))return{name:p.label||'מקומכם',lat:+p.lat,lng:+p.lng,elev:+p.elev||0,candles:20};
 const c=CITIES.find(x=>x[0]===p.city)||CITIES[0];return{name:c[0],lat:c[1],lng:c[2],elev:c[3],candles:c[4]}}
function method(){const m=stored('hahida-method');
 return{...Object.fromEntries(Object.entries(METHODS).map(([k,v])=>[k,v[1].some(o=>o[0]===m[k])?m[k]:v[1][0][0]])),candles:+m.candles||place().candles}}
function solarPos(ms) {
  const T = (ms / DAY + 2440587.5 - 2451545) / 36525;
  const L0 = ((280.46646 + T * (36000.76983 + T * 0.0003032)) % 360 + 360) % 360;
  const M = 357.52911 + T * (35999.05029 - 0.0001537 * T);
  const e = 0.016708634 - T * (0.000042037 + 0.0000001267 * T);
  const C = Math.sin(M * RAD) * (1.914602 - T * (0.004817 + 0.000014 * T)) + Math.sin(2 * M * RAD) * (0.019993 - 0.000101 * T) + Math.sin(3 * M * RAD) * 0.000289;
  const om = 125.04 - 1934.136 * T;
  const lam = L0 + C - 0.00569 - 0.00478 * Math.sin(om * RAD);
  const eps0 = 23 + (26 + (21.448 - T * (46.815 + T * (0.00059 - T * 0.001813))) / 60) / 60;
  const eps = eps0 + 0.00256 * Math.cos(om * RAD);
  const decl = Math.asin(Math.sin(eps * RAD) * Math.sin(lam * RAD)) / RAD;
  const y = Math.tan(eps / 2 * RAD) ** 2;
  const eqt = 4 / RAD * (y * Math.sin(2 * L0 * RAD) - 2 * e * Math.sin(M * RAD) + 4 * e * y * Math.sin(M * RAD) * Math.cos(2 * L0 * RAD) - 0.5 * y * y * Math.sin(4 * L0 * RAD) - 1.25 * e * e * Math.sin(2 * M * RAD));
  return { decl, eqt, lam, eps };
}
function sunZenith(ms, lat, lng) {
  const { decl, eqt } = solarPos(ms);
  const d = new Date(ms);
  const mins = d.getUTCHours() * 60 + d.getUTCMinutes() + d.getUTCSeconds() / 60;
  const ha = (((mins + eqt + 4 * lng) % 1440 + 1440) % 1440) / 4 - 180;
  const c = Math.sin(lat * RAD) * Math.sin(decl * RAD) + Math.cos(lat * RAD) * Math.cos(decl * RAD) * Math.cos(ha * RAD);
  return Math.acos(Math.max(-1, Math.min(1, c))) / RAD;
}
// dayUTC = 00:00 UTC of the civil date
function crossing(dayUTC, lat, lng, zen, morning) {
  const noon = dayUTC + (720 - 4 * lng - solarPos(dayUTC + DAY / 2).eqt) * MIN;
  let a = morning ? noon - DAY / 2 : noon, b = morning ? noon : noon + DAY / 2;
  for (let i = 0; i < 50; i++) {
    const m = (a + b) / 2, v = sunZenith(m, lat, lng) - zen;
    if ((morning && v > 0) || (!morning && v < 0)) a = m; else b = m;
  }
  return (a + b) / 2;
}
// דקות מחצות הלילה בשעון המקומי (עם שברים). zen: מרחק השמש מהזנית במעלות
// בלי זווית: הנץ או שקיעה. כשבוחרים "לפי גובה", גובה היישוב מקדים את הנץ ומאחר את השקיעה
function sun(d,rising,zen){const p=place();
 if(!zen)zen=90.833+(method().height==='city'&&p.elev>0?Math.acos(6371000/(6371000+p.elev))/RAD:0);
 const t=new Date(crossing(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),p.lat,p.lng,zen,rising));
 return t.getHours()*60+t.getMinutes()+t.getSeconds()/60}
// דקות זמניות: החלק ה־720 של היום
const zman=d=>(sun(d,false)-sun(d,true))/720;
const span=(d,kind)=>kind==='f72'?72:72*zman(d);
const alot=d=>{const k=method().alot;return k==='16.1'?sun(d,true,106.1):sun(d,true)-span(d,k)};
// סוף היום לשיטת מגן אברהם, כנגד עלות השחר
const night=d=>{const k=method().alot;return k==='16.1'?sun(d,false,106.1):sun(d,false)+span(d,k)};
const tzeit=d=>{const k=method().tzeit;return k==='8.5'?sun(d,false,98.5):sun(d,false)+ +k.slice(1)};
const rt=d=>sun(d,false)+span(d,method().rt);
window.SHEMESH={sun,alot,night,tzeit,rt,min:(d,rising,zen)=>Math.round(sun(d,rising,zen)),preview:!!pick,CITIES,METHODS,place,method};
})();
