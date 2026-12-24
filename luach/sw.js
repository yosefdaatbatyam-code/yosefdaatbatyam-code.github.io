// שומר את הלוח על המכשיר, כדי שימשיך לעבוד בלי אינטרנט.
// כשיש אינטרנט תמיד מביאים את הגרסה העדכנית; בלי אינטרנט מציגים את מה שנשמר.
const STORE='luach', LIST='files.json';
const OUTSIDE=/^https:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com|images\.unsplash\.com|www\.sefaria\.org)\//;
const url=p=>new URL(p,self.registration.scope).href;

self.addEventListener('install',()=>self.skipWaiting());
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));

self.addEventListener('fetch',e=>{
 const r=e.request, own=r.url.startsWith(self.registration.scope);
 if(r.method!=='GET'||!(own||OUTSIDE.test(r.url)))return;
 if(r.url.includes('version.txt'))return;
 e.respondWith((async()=>{
  const cache=await caches.open(STORE);
  const bare=r.url.split('?')[0];
  const saved=async()=>(await cache.match(own?bare:r.url))||(own&&bare.endsWith('/')?cache.match(bare+'index.html'):undefined);
  // תמונות וגופנים מבחוץ לא משתנים: מהמכשיר קודם
  if(!own&&!r.url.includes('sefaria')){const c=await saved();if(c)return c}
  try{
   const net=await fetch(r,{cache:own?'no-cache':'default',signal:AbortSignal.timeout(8000)});
   if(net.ok||net.type==='opaque')e.waitUntil(cache.put(own?bare:r.url,net.clone()).catch(()=>{}));
   else if(net.status>=500){const c=await saved();if(c)return c}
   return net;
  }catch(err){const c=await saved();if(c)return c;throw err}
 })());
});

// הורדת כל קבצי הלוח מראש, כולל מסכים של שבת ומועד שעוד לא הוצגו.
// מורידים רק מה שהשתנה מאז הפעם הקודמת.
let busy;
self.addEventListener('message',e=>{
 if(e.data!=='sync')return;
 busy=busy||sync().finally(()=>busy=null);
 e.waitUntil(busy.then(left=>e.source.postMessage({offline:left===0,left})).catch(()=>{}));
});

async function sync(){
 const cache=await caches.open(STORE);
 const list=await (await fetch(url(LIST),{cache:'no-store'})).json();
 const old=await cache.match(url(LIST)), have=old?await old.json():{};
 const done={}, pages=[];
 let left=0;
 for(const [path,hash] of Object.entries(list)){
  const u=url(path.split('/').map(encodeURIComponent).join('/'));
  if(have[path]!==hash||!(await cache.match(u))){
   try{const r=await fetch(u,{cache:'no-cache'});if(!r.ok)throw 0;await cache.put(u,r)}
   catch(err){left++;continue}
  }
  done[path]=hash;
  if(/\.(html|js|css)$/.test(path))pages.push(u);
 }
 // תמונות וגופנים מאתרים אחרים שהמסכים משתמשים בהם
 const outside=new Set();
 for(const u of pages){const text=await (await cache.match(u)).text();
  for(const m of text.matchAll(/https:\/\/(?:fonts\.googleapis\.com\/css|images\.unsplash\.com\/)[^"'()\s<>`]+/g))outside.add(m[0].replace(/&amp;/g,'&'))}
 for(const u of outside){
  try{let r=await cache.match(u);
   if(!r){r=await fetch(u);if(!r.ok)throw 0;await cache.put(u,r.clone())}
   if(u.includes('fonts.googleapis'))for(const m of (await r.text()).matchAll(/https:\/\/fonts\.gstatic\.com\/[^)]+/g))
    if(!(await cache.match(m[0]))){const f=await fetch(m[0]);if(f.ok)await cache.put(m[0],f)}
  }catch(err){left++}
 }
 await cache.put(url(LIST),new Response(JSON.stringify(done)));
 return left;
}
