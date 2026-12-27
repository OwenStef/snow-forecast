// Passes your favorites to your iPhone widgets. A widget makes up a long random code, and a tap on it opens the site at
// #widget/<code>. From then on this browser writes the favorites to widgets/<code> in Firestore, where that widget reads
// them. Only someone who has the code can find them, and nothing but ski area ids is there. account.js saves the codes
// (localStorage "snow-widgets") to the account, so a star on any device reaches the widget.
{
const KEY='snow-widgets',SENT='stormsense-widgets',CODE=/^[a-z0-9]{24,40}$/;
const DOC='https://firestore.googleapis.com/v1/projects/storm-sense/databases/(default)/documents/widgets/';
const read=k=>{try{return JSON.parse(localStorage.getItem(k))}catch{return null}};
const codes=()=>{const c=read(KEY);return Array.isArray(c)?c.filter(x=>CODE.test(x)):[]};
const fav=()=>{const f=read('snow-prefs')?.fav;return Array.isArray(f)?f.filter(x=>typeof x==='string').slice(0,60):[]};
let last=Promise.resolve();
const put=(code,list)=>fetch(DOC+code,{method:'PATCH',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({fields:{fav:{stringValue:JSON.stringify(list)}}})}).then(r=>r.ok,()=>false);
// Resolves true when every widget has the favorites as they are now. One at a time, so an older list never lands last.
const push=()=>last=last.then(async()=>{
 const all=codes(),list=fav(),now=JSON.stringify([all,list]);
 if(!all.length||localStorage.getItem(SENT)===now)return true;
 const ok=(await Promise.all(all.map(c=>put(c,list)))).every(Boolean);
 if(ok)localStorage.setItem(SENT,now);return ok}).catch(()=>false);
function connect(code){
 try{localStorage.setItem(KEY,JSON.stringify([...codes().filter(c=>c!==code),code].slice(-6)))}catch{return Promise.resolve(false)}
 return push()}
const fresh=()=>Array.from(crypto.getRandomValues(new Uint8Array(26)),b=>(b%36).toString(36)).join('');
// For the setup page: a code to put into a new widget, or null when the favorites could not be passed on
async function own(){const code=codes().at(-1)||fresh();return await put(code,fav())&&(await connect(code))?code:null}
const api=globalThis.StormWidget={connect,own,push,codes,opened:null};
// A tap on a widget that is not connected yet. This runs before the page reads its address.
const arrive=()=>{const code=location.hash.match(/^#widget\/([a-z0-9]{24,40})$/)?.[1];if(!code)return;
 history.replaceState(null,'','#favorites');api.opened=connect(code);dispatchEvent(new Event('storm-widget'))};
arrive();addEventListener('hashchange',arrive);
let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(push,1000)};
for(const t of['click','change','pointerup'])addEventListener(t,soon,true);
addEventListener('snow-options',push);addEventListener('storage',soon);
addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')push()});
push();
}
