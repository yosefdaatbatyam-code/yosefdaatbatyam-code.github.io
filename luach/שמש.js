// חישוב השמש, לפי השיטה של https://luach-yehudi.pages.dev (זריחה ושקיעה בגובה פני הים, צאת 8.5 מעלות, עלות 16.1 מעלות).
(()=>{
// לתצוגה מקדימה: ?now=2026-12-18T15:00 בסוף הכתובת מריץ את המסך כאילו זה הזמן
const pick=new URLSearchParams(location.search).get('now');
if(pick){const Real=Date,diff=new Real(pick).getTime()-Real.now();
 if(!Number.isNaN(diff))window.Date=class extends Real{constructor(...a){a.length?super(...a):super(Real.now()+diff)}static now(){return Real.now()+diff}}}
const RAD=Math.PI/180,MIN=60000,DAY=864e5,LAT=32.0171,LNG=34.7454;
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
function sun(d,rising,zen){
 const t=new Date(crossing(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()),LAT,LNG,zen||90.833,rising));
 return t.getHours()*60+t.getMinutes()+t.getSeconds()/60}
window.SHEMESH={sun,min:(d,rising,zen)=>Math.round(sun(d,rising,zen)),preview:!!pick};
})();
