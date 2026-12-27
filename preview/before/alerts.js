// Storm alerts on this device. The choice is kept in localStorage "snow-alerts", which account.js saves to the account,
// and alerts.mjs sends the notifications after a refresh. An entry turned off becomes null, because
// a removed one would come back from another device when the account syncs.
{
const KEY='snow-alerts',ME='stormsense-device';
const read=()=>{try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}};
const save=o=>localStorage.setItem(KEY,JSON.stringify({limit:12,...read(),...o}));
const me=()=>{let id=localStorage.getItem(ME);if(!id)localStorage.setItem(ME,id=crypto.randomUUID().slice(0,8));return id};
const put=(id,v)=>save({devices:{...read().devices,[id]:v}});
const can='serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window;
const bytes=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const text=b=>btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
const setup=fetch('data/alerts.json',{cache:'no-cache'}).then(r=>r.ok?r.json():null).catch(()=>null);
const account=()=>globalThis.SnowAccount?.session();
const isOn=()=>can&&Notification.permission==='granted'&&!!account()&&!!read().devices?.[me()];
// Sync twice: the first may be one that started before the change.
const sync=async()=>{await SnowAccount.sync();await SnowAccount.sync()};
async function subscribe(key){
 await navigator.serviceWorker.register('sw.js');const reg=await navigator.serviceWorker.ready;
 let s=await reg.pushManager.getSubscription();
 if(s&&s.options.applicationServerKey&&text(s.options.applicationServerKey)!==key){await s.unsubscribe();s=null}
 s??=await reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:bytes(key)});
 const j=s.toJSON(),next={endpoint:j.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,tz:Intl.DateTimeFormat().resolvedOptions().timeZone};
 if(JSON.stringify(read().devices?.[me()])!==JSON.stringify(next))put(me(),next);
 return reg}
// Must be called straight from a tap, or the phone will not ask for permission.
async function on(){
 const p=await Notification.requestPermission();if(p!=='granted')return false;
 const s=await setup;if(!s)throw Error('Storm alerts are not available right now.');
 try{const reg=await subscribe(s.key);await sync();
  await reg.showNotification('Storm alerts are on',{body:`You will hear when a favorite is due ${read().limit}″ or more.`,icon:'icon.png'}).catch(()=>{});return true}
 catch(e){await off().catch(()=>{});throw e}}
const drop=()=>can?navigator.serviceWorker.getRegistration().then(r=>r?.pushManager.getSubscription()).then(s=>s?.unsubscribe()).catch(()=>{}):Promise.resolve();
async function off(all){
 const d=read().devices||{};
 if(all)save({devices:Object.fromEntries(Object.keys(d).map(k=>[k,null]))});else if(d[me()])put(me(),null);
 await drop();if(account())await sync()}
const others=()=>Object.entries(read().devices||{}).filter(([k,v])=>v&&k!==me()).length;
globalThis.StormAlerts={can,setup,read,on,off,isOn,others,limit:async n=>{save({limit:n});if(account())await sync()}};
setup.then(s=>{if(!s)return;document.documentElement.dataset.alerts='';
 // Phones replace a push address now and then, so check it at each visit.
 if(isOn())subscribe(s.key).catch(()=>{});
 else if(can&&Notification.permission==='denied'&&read().devices?.[me()])put(me(),null)});
}
