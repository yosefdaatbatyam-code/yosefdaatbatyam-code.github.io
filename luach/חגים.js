// קישוטי החגים, משותף לכל המסכים. קוראים ל־hagDecor(שם החג) בכל פעם; בונה מחדש רק כשהחג משתנה.
(()=>{
const NS='http://www.w3.org/2000/svg',svg=document.querySelector('svg');
const el=(tag,attrs,parent)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(parent)parent.appendChild(e);return e};
const img=(g,file,x,y,w,h,extra)=>el('image',{href:'חגים/'+file,x,y,width:w,height:h,...extra},g);
// חפץ שעומד על הרצפה: x מרכז, ובתחתיתו צל רך
const stand=(g,file,cx,w,h,bottom=936)=>{el('ellipse',{cx,cy:bottom-4,rx:w*.46,ry:11,fill:'url(#hagShadow)'},g);img(g,file,cx-w/2,bottom-h,w,h,{class:'hagObj'})};

const style=document.createElement('style');
style.textContent=`.hagObj{filter:drop-shadow(0 6px 7px rgba(0,0,0,.4))}
.night .hagObj{filter:brightness(.86) drop-shadow(0 6px 7px rgba(0,0,0,.5))}
svg[data-pic=purim] .card .name{transform:translateY(-72px);font-size:52px}
svg[data-pic=purim] .card .time{transform:translateY(-142px);font-size:66px}
.hagDark{filter:drop-shadow(0 0 3px rgba(60,38,5,.95)) drop-shadow(0 6px 10px rgba(0,0,0,.55))}
.hagFlag{animation:wave 4.5s ease-in-out infinite alternate;transform-box:fill-box;transform-origin:20% 100%}
@keyframes wave{from{transform:skewY(-.9deg)}to{transform:skewY(.9deg) scaleX(.975)}}
.hagFire{mix-blend-mode:screen;animation:fire 1.3s ease-in-out infinite alternate}
@keyframes fire{from{opacity:.25}to{opacity:.7}}
svg[data-pic] .card .name{transform:translateY(-52px);font-size:60px}
svg[data-pic] .card .time{transform:translateY(-92px);font-size:88px}
svg[data-pic] .card .name+path,svg[data-pic] .card .name+path+path{display:none}
svg[data-pic] .card g[clip-path] rect{opacity:.05}
svg[data-pic] .card>ellipse{display:none}`;
document.head.appendChild(style);
const defs=el('defs',{},svg);
defs.innerHTML='<radialGradient id="hagShadow"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>'
 +'<radialGradient id="hagGlow"><stop offset="0" stop-color="#FF9A2E" stop-opacity=".95"/><stop offset="1" stop-color="#C22A00" stop-opacity="0"/></radialGradient>';

// שכבה אחת מעל ההיכל ומתחת לשעון, לכותרות וללוגו
const layer=el('g',{id:'hagLayer','pointer-events':'none'});
svg.insertBefore(layer,document.getElementById('clock'));

// סכך: כפות תמרים לאורך שני שיפועי הגג ומעל הקורה העליונה
function schach(g){
 const rnd=(i)=>{const x=Math.sin(i*127.1)*43758.5;return x-Math.floor(x)};
 let n=0;
 const frond=(cx,cy,w,ang,flip)=>{const h=w*.498;n++;
  img(g,'frond.png',-w/2,-h/2,w,h,{class:'hagObj',transform:`translate(${cx} ${cy}) rotate(${ang}) scale(${flip},${rnd(n)>.5?1:-1})`})};
 for(const side of[-1,1]){
  // שורה תחתונה על הקורה
  for(let d=790;d>=60;d-=74)frond(836+side*d,160+rnd(n)*14,215,side*(-3+rnd(n+3)*10),side);
  // שורה אמצעית בתוך הגמלון
  for(let d=600;d>=90;d-=78)frond(836+side*d,168-(1-d/830)*95+rnd(n)*14,225,side*(4+rnd(n+5)*10),side);
  // שורה עליונה לאורך שיפוע הגג
  for(let d=800;d>=40;d-=70)frond(836+side*d,160-(1-d/830)*152+rnd(n)*8,230,side*(11+rnd(n+7)*6-3),side);
 }
}

// עמודים עטופים בצמחייה: [מרכז, ראש, רוחב תמונה, גובה, קובץ]
function vines(g){
 for(const cx of[95,1577])img(g,'spiral-big.png',cx-71,345,142,400,{class:'hagObj',preserveAspectRatio:'none'});
 for(const cx of[173,615,1068,1514])img(g,'spiral-small.png',cx-33,508,66,270,{class:'hagObj',preserveAspectRatio:'none'});
 // זר לאורך הקורה
 for(let x=40;x<1630;x+=398)img(g,'garland.png',x,226,400,45,{class:'hagObj'});
}

// לוחות מרובעים (בבא בתרא י״ד ע״א), עם אותיות על החזית: א־ה בימין, ו־י בשמאל
let LUCHOT_RATIO=.7;
function luchot(g,cx,w){const h=w*LUCHOT_RATIO,x=cx-w/2,y=936-h;
 stand(g,'luchot-square.png?v=2',cx,w,h);
 for(const[letters,fx]of[['אבגדה',.655],['וזחטי',.25]])[...letters].forEach((c,i)=>{
  el('text',{x:x+w*fx,y:y+h*(.2+i*.118),'font-size':h*.125,'font-weight':900,fill:'#4A3A1C'},g).textContent=c});
}

const flags=g=>{
 const flag=(x,bottom,h)=>img(g,'flag.png',x,bottom-h,h*.655,h,{class:'hagFlag hagObj'});
 flag(8,938,330);flag(1470,938,330);
 for(const[x,b]of[[150,172],[420,140],[1130,140],[1400,172]])flag(x,b,125);
};

// פורים: משלוח מנות ומתנות לאביונים בפינות, וארבע המצוות על הרצפה
function purim(g){
 // במסך שבת: ארגז הצדקה זז הצידה מהנרות, ובלי שורת המצוות (שם עומד "שבת שלום")
 const sh=!!document.getElementById('pIn');
 stand(g,'manot.png?v=4',1540,250,270);stand(g,'matanot.png',sh?100:146,sh?180:272,205);
 if(sh)return;
 el('rect',{x:476,y:836,width:720,height:98,rx:16,fill:'#0c1740',stroke:'url(#goldv)','stroke-width':5},g);
 el('text',{class:'gold',x:836,y:874,style:'font-size:34px'},g).textContent='ארבע מצוות היום';
 el('text',{class:'ivory',x:836,y:917,style:'font-size:31px'},g).textContent='מקרא מגילה · מתנות לאביונים · משלוח מנות · סעודה';
}

const DECOR={purim,

 sukkot:g=>{schach(g);stand(g,'sukkah.png',148,266,237);stand(g,'minim.png',1566,180,354)},
 pesach:g=>{stand(g,'matzot.png',150,282,185);stand(g,'wine.png',1540,236,226)},
 shavuot:g=>{vines(g);stand(g,'sinai.png?v=3',150,310,232);g.lastChild.setAttribute('class','hagDark');luchot(g,1528,276);g.querySelectorAll('image')[g.querySelectorAll('image').length-1].setAttribute('class','hagDark')},
 rosh:g=>{stand(g,'scales.png',116,232,248);stand(g,'apple.png',1536,262,180);stand(g,'shofar.png',836,164,125)},
 kippur:g=>{stand(g,'tallit.png',146,262,246);stand(g,'shofar.png',1540,256,195)},
 atzmaut:flags,
 yerushalayim:flags,
 av9:()=>{}
};

// תמונות בתוך שלוש הקשתות (מסך התפילות), ובמסך השיעורים במקום תמונת השיעור
const cardImgs=[...document.querySelectorAll('.card g[clip-path] image')];
// תמונת החג מונחת מעל תמונת הרקע של הקשת (שמסתירה את הכיתוב הישן שבציור ההיכל), ונמוגה כלפי מעלה
defs.insertAdjacentHTML('beforeend','<linearGradient id="hagFadeG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000"/><stop offset=".15" stop-color="#fff"/></linearGradient><mask id="hagFade" maskContentUnits="objectBoundingBox"><rect width="1" height="1" fill="url(#hagFadeG)"/></mask>');
function arches(hol){
 document.querySelectorAll('.hagArch').forEach(e=>e.remove());
 delete svg.dataset.pic;
 const lesson=document.querySelector('#doors image');
 if(lesson)lesson.setAttribute('href',hol==='av9'?'חגים/av9.jpg':hol==='purim'?'חגים/mordechai.jpg':hol==='yerushalayim'?'חגים/temple.jpg':'שיעור.jpg');
 if(cardImgs.length!==3)return;
 const over=(i,file,x,y,width,height)=>{const e=el('image',{href:'חגים/'+file,x,y,width,height,preserveAspectRatio:'xMidYMid slice',class:'hagArch',mask:'url(#hagFade)'});
  cardImgs[i].parentNode.insertBefore(e,cardImgs[i].nextSibling)};
 // לפי סדר הכרטיסים: שחרית (ימין), מנחה (אמצע), ערבית (שמאל)
 if(hol==='av9')[0,1,2].forEach(i=>over(i,'av9.jpg',150,450,1390,355));
 else if(hol==='yerushalayim'){over(0,'kotel.jpg',1050,505,490,300);over(1,'temple.jpg',585,505,520,300);over(2,'overlook.jpg',130,490,530,310)}
 else if(hol==='purim'&&!document.getElementById('pIn')){over(0,'megillah.jpg',1088,522,410,276);over(1,'mordechai.jpg?v=2',636,540,410,235);over(2,'seuda.jpg',188,522,410,276)}
 else return;
 svg.dataset.pic=hol;
}
function fire(g){for(const[x,y,rx,ry,d]of[[395,770,230,120,0],[845,775,240,150,.4],[1292,770,230,120,.8]])
 el('ellipse',{cx:x,cy:y,rx,ry,fill:'url(#hagGlow)',class:'hagFire',style:`animation-delay:-${d}s`},g)}

let current=null,ready=false;
window.hagDecor=hol=>{
 if(hol===current)return;current=hol;
 layer.textContent='';
 arches(hol);
 if(hol==='av9'&&cardImgs.length===3)fire(layer);
 if(DECOR[hol])DECOR[hol](layer);
};
const probe=new Image();probe.onload=()=>{LUCHOT_RATIO=probe.height/probe.width;if(current==='shavuot'){current=null;window.hagDecor('shavuot')}};probe.src='חגים/luchot-square.png';
})();

// לוחיות זמנים: כניסה ויציאה של חג ושל צום, מהערב שלפניו
(()=>{
// כל השיטות כאן. לשינוי מנהג: לעדכן את המספרים
const CANDLES=()=>window.ZMANIM?ZMANIM.candles():20, // הדלקת נרות: דקות לפני השקיעה
      YT_ZENITH=98.5,    // צאת חג: השמש 8.5 מעלות מתחת לאופק (כמו צאת שבת)
      FAST_END=20,       // צאת הצום: דקות אחרי השקיעה
      ALOT=72;           // עלות השחר: דקות זמניות לפני הזריחה
const svg=document.querySelector('svg'),NS='http://www.w3.org/2000/svg';
const sun=SHEMESH.min;
const hm=m=>{m=Math.round(m);return Math.floor(m/60)+':'+String(m%60).padStart(2,'0')};
const add=(d,n)=>{const x=new Date(d);x.setDate(x.getDate()+n);return x};
const fmt=new Intl.DateTimeFormat('en-u-ca-hebrew',{day:'numeric',month:'long'});
const heb=d=>{const p={};fmt.formatToParts(d).forEach(x=>p[x.type]=x.value);return[+p.day,p.month,d.getDay()]};
const yom=d=>{const[n,m]=heb(d);
 if(m==='Tishri')return n<3?'rosh':n===10?'kippur':n===15?'sukkot':n===22?'atzeret':'';
 if(m==='Nisan')return n===15||n===21?'pesach':'';
 return m==='Sivan'&&n===6?'shavuot':''};
const fast=d=>{const[n,m,w]=heb(d);
 if(m==='Av')return(n===9&&w!==6)||(n===10&&w===0)?'av9':'';
 if(m==='Tishri')return(n===3&&w!==6)||(n===4&&w===0)?'gedaliah':'';
 if(m==='Tevet')return n===10?'tevet':'';
 if(m==='Tamuz')return(n===17&&w!==6)||(n===18&&w===0)?'tamuz':'';
 if(m==='Adar'||m==='Adar II')return(n===13&&w!==6)||(n===11&&w===4)?'esther':'';
 return''};
const span=d=>{let f=d,l=d;while(yom(add(f,-1)))f=add(f,-1);while(yom(add(l,1)))l=add(l,1);return[f,l]};
const entry=f=>{const eve=add(f,-1);return eve.getDay()===6?sun(eve,false,YT_ZENITH):sun(eve,false)-CANDLES()};

// [תווית כניסה, שעה, תווית יציאה, שעה] או null
function times(now){
 const pick=new URLSearchParams(location.search).get('holiday');let t=null;
 if(pick){for(let i=0;i<800&&!t;i++){const x=add(now,i);if(yom(x)===pick||fast(x)===pick)t=x}}
 else t=[0,0,1,1].map((n,i)=>[add(now,n),i%2?fast:yom]).find(([x,f])=>f(x))?.[0];
 if(!t)return null;
 if(yom(t)){const[f,l]=span(t),w=yom(t)==='kippur'?'הצום':'החג';
  if(l.getDay()===5)return['כניסת '+w,hm(entry(f)),'כניסת שבת',hm(sun(l,false)-CANDLES())];
  return['כניסת '+w,hm(entry(f)),'צאת '+w,hm(sun(l,false,YT_ZENITH))]}
 const r=sun(t,true),s=sun(t,false);
 const start=fast(t)==='av9'?sun(add(t,-1),false):r-ALOT*(s-r)/720;
 return['כניסת הצום',hm(start),'צאת הצום',hm(s+FAST_END)];
}

const g=document.createElementNS(NS,'g');g.id='hagTimes';
svg.insertBefore(g,document.getElementById('clock'));
const plaque=(cx,label,time)=>{
 const node=(tag,a,text)=>{const e=document.createElementNS(NS,tag);for(const k in a)e.setAttribute(k,a[k]);if(text)e.textContent=text;g.appendChild(e)};
 node('rect',{x:cx-150,y:838,width:300,height:94,rx:16,fill:'#0c1740',stroke:'url(#goldv)','stroke-width':5});
 node('text',{class:'gold',x:cx,y:871,style:'font-size:31px'},label);
 node('text',{class:'ivory num',x:cx,y:918,style:'font-size:48px'},time);
};
// מסך שבת: כשהחג צמוד לשבת, הלוחיות הקיימות מציגות את הזמנים של שניהם
function shabbat(now){
 const sat=add(now,now.getDay()===6?0:6-now.getDay()),hit=[sat,add(sat,-1)].find(yom);
 const label=(id,text)=>{document.querySelector('#'+id+' text').textContent=text};
 label('pIn',hit?'כניסת שבת וחג':'כניסת שבת');label('pOut',hit?'יציאת שבת וחג':'יציאת שבת');
 if(!hit)return;
 const[f,l]=span(hit);
 document.getElementById('in').textContent=hm(entry(f));
 document.getElementById('out').textContent=hm(sun(l>sat?l:sat,false,YT_ZENITH));
}

const decor=window.hagDecor;let last='';
window.hagDecor=hol=>{
 decor(hol);
 const now=new Date();
 if(document.getElementById('pIn'))return shabbat(now);
 const v=times(now),key=String(v);
 if(key===last)return;last=key;g.textContent='';
 if(v){plaque(1192,v[0],v[1]);plaque(480,v[2],v[3])}
};
})();
