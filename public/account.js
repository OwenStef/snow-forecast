// Optional accounts that carry the app's saved options between devices.
// Sign-in is Firebase Authentication and the options sit in one Firestore document per person.
// Both values below are public identifiers, not secrets: firestore.rules is what protects the data.
// While they are empty, the app shows no account button at all. See ACCOUNTS.md.
{
const CONFIG={apiKey:'AIzaSyCDkW9ubHvG-hUB42cFXCFUSN1vfQpXnE4',projectId:'storm-sense'};
const PREFIX='snow-',OWN=PREFIX+'account';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts:',TOKEN='https://securetoken.googleapis.com/v1/token';
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// Key order must not count: browsers list localStorage in any order, and a false difference would reload the page forever.
const sorted=(k,v)=>plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v;
const same=(a,b)=>JSON.stringify(a,sorted)===JSON.stringify(b,sorted);
// Three-way merge: what this device changed since the last sync wins, everything else follows the account.
function merge(base,mine,theirs){
 if(same(mine,base))return theirs===undefined?mine:theirs;
 if(plain(mine)&&plain(theirs))return Object.fromEntries([...new Set([...Object.keys(theirs),...Object.keys(mine)])].map(k=>[k,merge(base?.[k],mine[k],theirs[k])]).filter(x=>x[1]!==undefined));
 return mine}
// The first time a device signs in to an account, the account wins and the two lists of favorites are combined.
function first(mine,theirs){
 const out={...mine,...theirs};
 if(plain(mine.prefs)&&plain(theirs.prefs))out.prefs={...mine.prefs,...theirs.prefs,fav:[...new Set([...(theirs.prefs.fav||[]),...(mine.prefs.fav||[])])]};
 return out}
const read=()=>{const o={};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PREFIX)&&k!==OWN)try{o[k.slice(PREFIX.length)]=JSON.parse(localStorage.getItem(k))}catch{}}return o};
const write=o=>{for(const k in o)localStorage.setItem(PREFIX+k,JSON.stringify(o[k]))};
const session=()=>{try{return JSON.parse(localStorage.getItem(OWN))}catch{return null}};
const keep=s=>s?localStorage.setItem(OWN,JSON.stringify(s)):localStorage.removeItem(OWN);

const WORDS={EMAIL_EXISTS:'That email already has an account. Sign in instead.',INVALID_LOGIN_CREDENTIALS:'The email or password is wrong.',INVALID_EMAIL:'That email address is not valid.',WEAK_PASSWORD:'Use a password of at least 6 characters.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Sign out, sign in again, then delete the account.'};
async function call(url,init){
 const r=await fetch(url,init),j=await r.json().catch(()=>({}));
 if(!r.ok){const code=String(j.error?.message||r.status).split(' ')[0],e=Error(WORDS[code]||'That did not work. Try again later.');e.code=code;e.status=r.status;throw e}
 return j}
const post=(url,body)=>call(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const auth=(what,body)=>post(`${AUTH}${what}?key=${CONFIG.apiKey}`,body);
let id=null;
async function token(){
 if(id&&id.until>Date.now())return id.token;
 const s=session();
 try{const j=await post(`${TOKEN}?key=${CONFIG.apiKey}`,{grant_type:'refresh_token',refresh_token:s.refresh});keep({...session(),refresh:j.refresh_token});id={token:j.id_token,until:Date.now()+(j.expires_in-60)*1000};return id.token}
 catch(e){if(/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.code))keep(null);throw e}}
const doc=async(method,body)=>call(`https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/users/${session().uid}`,{method,headers:{Authorization:'Bearer '+await token(),'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
const pull=()=>doc('GET').then(d=>JSON.parse(d.fields.options.stringValue),e=>{if(e.status===404)return null;throw e});
const push=o=>doc('PATCH',{fields:{options:{stringValue:JSON.stringify(o)}}});

let busy=null;
// Resolves true when the account changed this device's options, so the page has to be redrawn.
function sync(){
 return busy??=(async()=>{
  const s=session();if(!s)return false;
  const theirs=await pull(),mine=read();
  const next=!theirs?mine:s.synced?merge(s.synced,mine,theirs):first(mine,theirs);
  if(!theirs||!same(next,theirs))await push(next);
  const now=session();if(!now||now.uid!==s.uid)return false;
  // Keep anything changed on this device while the requests were in the air.
  const latest=merge(mine,read(),next),changed=!same(latest,read());
  write(latest);keep({...now,synced:next});return changed
 })().finally(()=>busy=null)}

async function enter(what,email,password){
 const j=await auth(what,{email,password,returnSecureToken:true});
 id={token:j.idToken,until:Date.now()+(j.expiresIn-60)*1000};
 keep({uid:j.localId,email:j.email,refresh:j.refreshToken});
 return sync()}
// Signing out also stops storm alerts here and forgets the account's other phones, so they never reach the next person to sign in.
const leave=()=>{id=null;keep(null);localStorage.removeItem(PREFIX+'alerts');
 globalThis.navigator?.serviceWorker?.getRegistration().then(r=>r?.pushManager?.getSubscription()).then(s=>s?.unsubscribe()).catch(()=>{})};
async function remove(){
 await doc('DELETE');await auth('delete',{idToken:await token()});leave()}
const reset=email=>auth('sendOobCode',{requestType:'PASSWORD_RESET',email});

const api={CONFIG,merge,first,sync,enter,leave,remove,reset,session,read};
globalThis.SnowAccount=api;

if(globalThis.document&&CONFIG.apiKey&&CONFIG.projectId){
 // Signing in happens on its own pages, account.html and signup.html: phones fill passwords most
 // reliably into a form that is part of the page, not one a script adds in a pop-up.
 addEventListener('click',e=>{if(e.target.closest?.('[data-account]'))location.assign('account.html')});
 const redraw=changed=>{if(changed)location.reload()};
 const auto=()=>sync().then(redraw,()=>{});
 // Save shortly after anything is tapped or changed, and fetch when the app comes back into view.
 let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(()=>{const s=session();if(s&&!same(read(),s.synced))auto()},1500)};
 for(const t of['click','change','pointerup'])addEventListener(t,soon,true);
 addEventListener('visibilitychange',()=>{if(session())auto()});
 addEventListener('pageshow',e=>{if(e.persisted)auto()});
 auto()}
}
