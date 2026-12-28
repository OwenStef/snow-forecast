// Optional accounts that carry the app's saved options between devices.
// Sign-in is Firebase Authentication and the options sit in one Firestore document per person.
// Both values below are public identifiers, not secrets: firestore.rules is what protects the data.
// While they are empty, the app shows no account button at all. See ACCOUNTS.md.
{
const CONFIG={apiKey:'AIzaSyCDkW9ubHvG-hUB42cFXCFUSN1vfQpXnE4',projectId:'storm-sense'};
const PREFIX='snow-',OWN=PREFIX+'account',LEFT=OWN+'-left';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts:',TOKEN='https://securetoken.googleapis.com/v1/token';
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
// Key order must not count: browsers list localStorage in any order, and a false difference would reload the page forever.
const sorted=(k,v)=>plain(v)?Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v;
const same=(a,b)=>JSON.stringify(a,sorted)===JSON.stringify(b,sorted);
const names=v=>Array.isArray(v)&&v.every(x=>typeof x==='string');
// Lists of names, such as favorites, keep what either device added and drop what either one removed.
function lists(base,mine,theirs){
 const has=(l,x)=>l.includes(x),kept=x=>has(base,x)?has(mine,x)&&has(theirs,x):true;
 const moved=!same(mine.filter(x=>has(base,x)),base.filter(x=>has(mine,x)));
 return[...new Set(moved?[...mine,...theirs]:[...theirs,...mine])].filter(kept)}
// Three-way merge: what this device changed since the last sync wins, everything else follows the account.
function merge(base,mine,theirs){
 if(same(mine,base))return theirs===undefined?mine:theirs;
 if(names(mine)&&names(theirs))return lists(names(base)?base:[],mine,theirs);
 if(plain(mine)&&plain(theirs))return Object.fromEntries([...new Set([...Object.keys(theirs),...Object.keys(mine)])].map(k=>[k,merge(base?.[k],mine[k],theirs[k])]).filter(x=>x[1]!==undefined));
 return mine}
// The first time a device signs in to an account, the account wins and the two lists of favorites are combined.
function first(mine,theirs){
 const out={...mine,...theirs};
 if(plain(mine.prefs)&&plain(theirs.prefs))out.prefs={...mine.prefs,...theirs.prefs,fav:[...new Set([...(theirs.prefs.fav||[]),...(mine.prefs.fav||[])])]};
 if(names(mine.widgets)&&names(theirs.widgets))out.widgets=[...new Set([...theirs.widgets,...mine.widgets])];
 return out}
const mineKeys=()=>Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(k=>k.startsWith(PREFIX)&&!k.startsWith(OWN));
const read=()=>{const o={};for(const k of mineKeys())try{o[k.slice(PREFIX.length)]=JSON.parse(localStorage.getItem(k))}catch{}return o};
const write=o=>{for(const k in o)localStorage.setItem(PREFIX+k,JSON.stringify(o[k]))};
const session=()=>{try{return JSON.parse(localStorage.getItem(OWN))}catch{return null}};
const keep=s=>{const was=session();if(s)localStorage.setItem(OWN,JSON.stringify(s));else localStorage.removeItem(OWN);if(!was!==!s)globalThis.dispatchEvent?.(new Event('snow-session'))};
const out=()=>Object.assign(Error('You have been signed out. Sign in again.'),{code:'SIGNED_OUT'});

const WORDS={EMAIL_EXISTS:'That email already has an account. Sign in instead.',INVALID_LOGIN_CREDENTIALS:'The email or password is wrong.',INVALID_EMAIL:'That email address is not valid.',WEAK_PASSWORD:'Use a password of at least 6 characters.',TOO_MANY_ATTEMPTS_TRY_LATER:'Too many tries. Wait a few minutes.',RESET_PASSWORD_EXCEED_LIMIT:'Too many tries. Wait a few minutes.',EXPIRED_OOB_CODE:'This link has expired or was already used.',INVALID_OOB_CODE:'This link has expired or was already used.',USER_DISABLED:'This account is turned off.',CREDENTIAL_TOO_OLD_LOGIN_AGAIN:'Sign out, sign in again, then delete the account.'};
async function call(url,init){
 const r=await fetch(url,{signal:globalThis.AbortSignal?.timeout?.(15000),...init}).catch(()=>{throw Object.assign(Error('No connection. Check it and try again.'),{code:'OFFLINE'})}),j=await r.json().catch(()=>({}));
 if(!r.ok){const code=String(j.error?.message||r.status).split(' ')[0],e=Error(WORDS[code]||'That did not work. Try again later.');e.code=code;e.status=r.status;throw e}
 return j}
const post=(url,body)=>call(url,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
const auth=(what,body)=>post(`${AUTH}${what}?key=${CONFIG.apiKey}`,body);
let id=null;
async function token(){
 if(id&&id.until>Date.now())return id.token;
 const s=session();if(!s)throw out();
 try{const j=await post(`${TOKEN}?key=${CONFIG.apiKey}`,{grant_type:'refresh_token',refresh_token:s.refresh});keep({...session(),refresh:j.refresh_token});id={token:j.id_token,until:Date.now()+(j.expires_in-60)*1000};return id.token}
 catch(e){if(/TOKEN_EXPIRED|USER_DISABLED|USER_NOT_FOUND|INVALID_REFRESH_TOKEN/.test(e.code)){leave();throw out()}throw e}}
// path is what follows the person's own document: nothing for the options, '/saved' for what saved.mjs keeps.
const cloud=async(method,path='',body)=>{const uid=session()?.uid;if(!uid)throw out();const pass=await token();return call(`https://firestore.googleapis.com/v1/projects/${CONFIG.projectId}/databases/(default)/documents/users/${uid}${path}`,{method,headers:{Authorization:'Bearer '+pass,'Content-Type':'application/json'},body:body&&JSON.stringify(body)})};
const doc=(method,body)=>cloud(method,'',body);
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

// What the last person left on this device when they signed out, so that it does not end up in someone else's account.
function forget(uid){
 let left=null;try{left=JSON.parse(localStorage.getItem(LEFT))}catch{}
 localStorage.removeItem(LEFT);
 if(!left||left.uid===uid)return;
 const had=left.options?.prefs?.fav??[],now=read(),fav=now.prefs?.fav;
 if(same(now,left.options))for(const k of mineKeys())localStorage.removeItem(k);
 else if(now.prefs){const before=left.options?.prefs??{};write({prefs:{...Object.fromEntries(Object.entries(now.prefs).filter(([k,v])=>!same(v,before[k]))),fav:names(fav)?fav.filter(x=>!had.includes(x)):[]}})}}
async function enter(what,email,password){
 // Checked before an account is made, because a browser that saves nothing cannot stay signed in.
 try{localStorage.setItem(OWN+'-test','1');localStorage.removeItem(OWN+'-test')}catch{throw Error('This browser is not saving anything for websites, so you cannot stay signed in. Turn off private browsing or free up space.')}
 const j=await auth(what,{email,password,returnSecureToken:true});
 id={token:j.idToken,until:Date.now()+(j.expiresIn-60)*1000};
 forget(j.localId);
 // Someone still signed in here who signs in again, as after a password reset, keeps what was last synced.
 const was=session();keep({uid:j.localId,email:j.email,refresh:j.refreshToken,...(was?.uid===j.localId&&{synced:was.synced})});
 // Signed in already, so a failure here only delays saving: the next visit tries again.
 return sync().catch(()=>false)}
// Signing out also stops storm alerts here, stops passing favorites to widgets and forgets the account's other phones, so they never reach the next person to sign in.
const leave=()=>{const s=session(),{alerts,widgets,...options}=read();id=null;try{if(s)localStorage.setItem(LEFT,JSON.stringify({uid:s.uid,options}))}catch{}keep(null);for(const k of['alerts','widgets'])localStorage.removeItem(PREFIX+k);
 globalThis.navigator?.serviceWorker?.getRegistration().then(r=>r?.pushManager?.getSubscription()).then(s=>s?.unsubscribe()).catch(()=>{})};
// Saved reports and routes sit under the person's document, and deleting that would leave them behind. While firestore.rules has no part for them (403) there are none.
async function empty(){
 for(;;){const l=(await cloud('GET','/saved?pageSize=100&mask.fieldPaths=at').catch(e=>{if(e.status===403)return{};throw e})).documents??[];if(!l.length)return;for(const d of l)await cloud('DELETE','/saved/'+d.name.split('/').pop())}}
async function remove(){
 await empty();await doc('DELETE');await auth('delete',{idToken:await token()});leave()}
// Says nothing about whether the email has an account, so nobody can use it to look people up.
const reset=email=>auth('sendOobCode',{requestType:'PASSWORD_RESET',email}).catch(e=>{if(e.code!=='EMAIL_NOT_FOUND')throw e});
// The code from the link in the reset email. Without a password it only gives back the account's email and stays usable.
const renew=(oobCode,newPassword)=>auth('resetPassword',{oobCode,newPassword}).then(j=>j.email);

const api={CONFIG,merge,first,sync,enter,leave,remove,reset,renew,session,read,cloud};
globalThis.SnowAccount=api;

if(globalThis.document&&CONFIG.apiKey&&CONFIG.projectId){
 // Signing in happens on its own pages, account.html and signup.html: phones fill passwords most
 // reliably into a form that is part of the page, not one a script adds in a pop-up.
 addEventListener('click',e=>{if(e.target.closest?.('[data-account]'))location.assign('account.html')});
 const redraw=changed=>{if(changed)dispatchEvent(new Event('snow-options'))};
 const auto=()=>sync().then(redraw,()=>{});
 // Save shortly after anything is tapped or changed, and fetch when the app comes back into view.
 let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(()=>{const s=session();if(s&&!same(read(),s.synced))auto()},1500)};
 for(const t of['click','change','pointerup'])addEventListener(t,soon,true);
 addEventListener('visibilitychange',()=>{if(session())auto()});
 addEventListener('pageshow',e=>{if(e.persisted)auto()});
 auto()}
}
