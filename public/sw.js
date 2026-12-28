// Shows storm alerts, and keeps the last forecast for when there is no signal. The internet always comes first: a saved copy
// is used only when it fails or takes too long, and a saved forecast is marked so that the page can say how old it is.
const KEEP='storm-sense-1',HOME=registration.scope,FONTS=/^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
addEventListener('install',()=>skipWaiting());
addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==KEEP).map(x=>caches.delete(x)))).then(()=>clients.claim()).then(()=>fetch(HOME)).then(r=>r.ok&&shell(r)).catch(()=>{})));
// One slow answer means the next ones will be slow too, so for half a minute they get less time.
let slow=0;
const soon=(net,ms)=>new Promise((ok,no)=>{const t=setTimeout(()=>{slow=Date.now();no(Error('slow'))},Date.now()-slow<3e4?400:ms);net.then(ok,no).finally(()=>clearTimeout(t))});
// The page and the scripts it names are saved together, so that a saved page never meets scripts from another version.
async function shell(res){
 const c=await caches.open(KEEP),html=await res.text(),names=[...new Set([...html.matchAll(/<(?:script src|link rel="(?:manifest|icon)" href)="([^":]+)"/g)].map(m=>new URL(m[1],HOME).href))];
 const files=await Promise.all(names.map(u=>fetch(u)));
 if(!html||files.some(f=>!f.ok))return;
 await Promise.all(files.map((f,i)=>c.put(names[i],f)));await c.put(HOME,new Response(html,{headers:{'Content-Type':'text/html; charset=utf-8'}}));
 for(const q of await c.keys())if(/\.js(\?|$)/.test(q.url)&&!names.includes(q.url))await c.delete(q);
 fonts(html).catch(()=>{})}
const OLD=new Set;// pages that were opened from the saved copy: they get the saved scripts too
async function page(e){
 const net=fetch(e.request),saved=await(await caches.open(KEEP)).match(HOME);
 e.waitUntil(net.then(r=>r.ok?shell(r.clone()):0).catch(()=>{}));
 if(!saved)return net;
 try{const r=await soon(net,4000);if(r.status<500)return r}catch{}
 OLD.add(e.resultingClientId);return saved}
async function script(e){
 const find=async()=>(await caches.open(KEEP)).match(e.request);
 if(OLD.has(e.clientId)){const s=await find();if(s)return s}
 try{return await fetch(e.request)}catch(x){const s=await find();if(s)return s;throw x}}
async function data(e){
 const c=await caches.open(KEEP),key=e.request.url.split('?')[0],saved=await c.match(key);
 const net=fetch(e.request).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));
 if(!saved)return net;
 try{const r=await soon(net,5000);if(r.status<500)return r}catch{}
 return new Response(saved.body,{headers:{'Content-Type':'application/json','X-Storm-Saved':'1'}})}
// The typeface, saved once. A saved page never waits for it.
async function fonts(html){const c=await caches.open(KEEP),css=html.match(/href="(https:\/\/fonts\.googleapis[^"]+)"/)?.[1].replace(/&amp;/g,'&');if(!css||await c.match(css))return;
 const r=await fetch(css);if(!r.ok)return;const text=await r.clone().text();
 await Promise.all([...text.matchAll(/\/\* latin \*\/[^}]*url\(([^)]+)\)/g)].map(m=>fetch(m[1]).then(f=>f.ok&&c.put(m[1],f))));await c.put(css,r)}
async function font(e){const s=await(await caches.open(KEEP)).match(e.request.url);if(s)return s;return OLD.has(e.clientId)?Response.error():fetch(e.request)}
addEventListener('fetch',e=>{const u=e.request.url;if(e.request.method!=='GET')return;
 if(FONTS.test(u))return e.respondWith(font(e));
 if(!u.startsWith(HOME))return;const name=u.slice(HOME.length).split(/[?#]/)[0];
 if(PIT.test(name)&&name!==MODEL)return e.respondWith(pit(e,name));
 if(e.request.mode==='navigate'){if(name===''||name==='index.html')e.respondWith(page(e));return}
 if(/^data\/[\w-]+\.json$/.test(name)&&name!=='data/alerts.json')e.respondWith(data(e));
 else if(/^([\w-]+\.js|manifest\.json|icon\.png)$/.test(name)&&name!=='sw.js')e.respondWith(script(e))});
// The Snowpack pages, so that a saved report or route opens without signal. The snow model itself needs the internet anyway and is not kept.
const PIT=/^pit\/(|[\w-]+\.(html|css|mjs))$/,MODEL='pit/snowpack.mjs';
async function pit(e,name){
 const c=await caches.open(KEEP),key=HOME+name,saved=await c.match(key),net=fetch(e.request).then(async r=>{if(r.ok)await c.put(key,r.clone());return r});
 e.waitUntil(net.catch(()=>{}));if(!saved)return net;
 try{const r=await soon(net,4000);if(r.status<500)return r}catch{}
 return saved}
// The page asks for what a day without signal needs: itself, and the files behind your region and favorites.
addEventListener('message',e=>{const list=e.data?.keep;if(!Array.isArray(list))return;
 e.waitUntil((async()=>{const c=await caches.open(KEEP);
  if(!await c.match(HOME))await fetch(HOME).then(r=>r.ok&&shell(r)).catch(()=>{});
  for(const n of list)if(/^data\/[\w-]+\.json$/.test(n))await fetch(HOME+n).then(r=>r.ok&&c.put(HOME+n,r)).catch(()=>{});
  e.source?.postMessage({kept:true})})())});
addEventListener('push',e=>{let n={};try{n=e.data.json().notification||{}}catch{}
 e.waitUntil(registration.showNotification(n.title||'Snow is on the way',{body:n.body||'Open Storm Sense for the forecast.',icon:'icon.png',data:{url:n.navigate}}))});
addEventListener('notificationclick',e=>{e.notification.close();
 const url=new URL(e.notification.data?.url||'./',registration.scope).href;
 e.waitUntil(clients.matchAll({type:'window',includeUncontrolled:true}).then(async([c])=>{
  if(c)try{await c.focus();return await c.navigate(url)}catch{}
  return clients.openWindow(url)}))});
