// Optional accounts that carry the app's saved options between devices.
// Sign-in is Firebase Authentication and the options sit in one Firestore document per person.
// Both values below are public identifiers, not secrets: firestore.rules is what protects the data.
// While they are empty, the app shows no account button at all. See ACCOUNTS.md.
{
const CONFIG={apiKey:'AIzaSyCDkW9ubHvG-hUB42cFXCFUSN1vfQpXnE4',projectId:'storm-sense'};
const PREFIX='snow-',OWN=PREFIX+'account';
const AUTH='https://identitytoolkit.googleapis.com/v1/accounts:',TOKEN='https://securetoken.googleapis.com/v1/token';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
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
const leave=()=>{id=null;keep(null)};
async function remove(){
 await doc('DELETE');await auth('delete',{idToken:await token()});leave()}
const reset=email=>auth('sendOobCode',{requestType:'PASSWORD_RESET',email});

const api={CONFIG,merge,first,sync,enter,leave,remove,reset,session,read};
globalThis.SnowAccount=api;

if(globalThis.document&&CONFIG.apiKey&&CONFIG.projectId){
 const css=document.createElement('style');
 css.textContent=`dialog.acctbox{border:0;border-radius:20px;background:var(--bg);color:var(--ink);width:min(360px,calc(100vw - 32px));padding:22px}dialog.acctbox::backdrop{background:rgb(4 14 30/.55)}
.acctbox input{font:inherit;width:100%;min-height:48px;margin:0 0 10px;padding:0 14px;border:1px solid var(--line);border-radius:12px;background:var(--fill);color:var(--ink)}
.acctbox .main{width:100%;background:var(--blue);color:var(--bg);border-radius:12px;font-weight:700;margin-bottom:6px}.acctbox .main+.main{background:var(--fill);color:var(--blue)}.acctbox .alt{display:block;color:var(--blue);font-weight:600}.acctbox [role=status]{color:var(--hot);min-height:1.5em;margin:6px 0 0}`;
 const box=document.createElement('dialog');
 box.className='acctbox';box.setAttribute('aria-label','Account');
 document.head.append(css);document.body.append(box);
 const say=t=>box.querySelector('[role=status]').textContent=t;
 const E=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
 // Signing in and creating are separate forms: a phone only offers a strong password when the field says it is a new one.
 function draw(create,email=''){
  const s=session();
  box.innerHTML=(s?`<h3>Your account</h3><p class="s">Signed in as ${E(s.email)}. Your favorites, their order, your page layout and your settings save by themselves. Sign in on another device to see them there.</p><button class="main" data-a="close">Done</button><button class="alt" data-a="out">Sign out</button><button class="alt" data-a="delete">Delete account</button>`
  :`<h3>${create?'Create your account':'Save your settings'}</h3><p class="s">An account keeps your favorites and settings the same on every device. The app works without one.</p><form data-what="${create?'signUp':'signInWithPassword'}"><input id="${create?'new':'in'}-email" name="email" type="email" autocomplete="username" autocapitalize="none" placeholder="Email" aria-label="Email" value="${E(email)}" required><input id="${create?'new':'current'}-password" name="password" type="password" autocomplete="${create?'new':'current'}-password" placeholder="Password, 6 or more characters" aria-label="Password" minlength="6" required><button class="main">${create?'Create account':'Sign in'}</button>${create?'':'<button type="button" class="main" data-a="new">Create account</button>'}</form>${create?'<button class="alt" data-a="old">I already have an account</button>':'<button class="alt" data-a="reset">Forgot password</button>'}<button class="alt" data-a="close">Not now</button>`)+'<p role="status"></p>'}
 // After a reload brought in the account's options, show that the sign-in worked.
 const redraw=changed=>{if(changed){if(box.open)sessionStorage.setItem('acct-open',1);location.reload()}else if(box.open)draw()};
 box.addEventListener('close',()=>dispatchEvent(new Event('snowaccount')));
 const run=async f=>{say('');try{await f()}catch(e){say(e.message)}};
 // The app's Customize screen shows the button that opens this box.
 api.open=()=>{draw();box.showModal()};
 addEventListener('click',e=>{if(e.target.closest?.('[data-account]'))api.open()});
 box.addEventListener('submit',e=>{e.preventDefault();const f=e.target,what=f.dataset.what;run(async()=>redraw(await enter(what,f.email.value.trim(),f.password.value)))});
 box.addEventListener('click',e=>{const a=e.target.closest('button')?.dataset.a;if(!a)return;
  if(a==='close')box.close();
  if(a==='new'||a==='old'){draw(a==='new',box.querySelector('[name=email]').value);box.querySelector(a==='new'&&box.querySelector('[name=email]').value?'[name=password]':'[name=email]').focus()}
  if(a==='out'){run(async()=>{await sync().catch(()=>{});leave();redraw()})}
  if(a==='delete'){const b=e.target.closest('button');if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete for good';return}run(async()=>{await remove();redraw()})}
  if(a==='reset'){const m=box.querySelector('[name=email]').value.trim();run(async()=>{if(!m)return say('Type your email above first.');await reset(m);say('If that email has an account, a reset link is on its way.')})}});
 const auto=()=>sync().then(redraw,()=>{});
 // Save shortly after anything is tapped or changed, and fetch when the app comes back into view.
 let timer;const soon=()=>{clearTimeout(timer);timer=setTimeout(()=>{const s=session();if(s&&!same(read(),s.synced))auto()},1500)};
 for(const t of['click','change','pointerup'])addEventListener(t,soon,true);
 addEventListener('visibilitychange',()=>{if(session())auto()});
 addEventListener('pageshow',e=>{if(e.persisted)auto()});
 if(sessionStorage.getItem('acct-open')){sessionStorage.removeItem('acct-open');api.open()}
 auto()}
}
