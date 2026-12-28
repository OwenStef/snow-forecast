// Preview only. Gives each tester their own storage, theme, signal and account, and keeps the preview away from real accounts.
(()=>{
let o={};try{o=JSON.parse(window.name||'{}')}catch{}
const q=new URLSearchParams(location.search).get('pv');if(q)try{o={...o,...JSON.parse(q)};window.name=JSON.stringify(o)}catch{}
const root=document.documentElement;
if(o.theme)root.dataset.theme=o.theme;const st=document.createElement('style');st.textContent='html{scrollbar-width:none}';document.head.append(st);root.style.setProperty('--sat',(o.notch?59:0)+'px');root.style.setProperty('--sab',(o.notch?34:0)+'px');
globalThis.PVMENU=o.menu||'a';globalThis.PVO=o;
const P='pv:'+(o.share||o.user||'me')+':';
const wrap=(S,P)=>{const ks=()=>Array.from({length:S.length},(_,i)=>S.key(i)).filter(k=>k.startsWith(P)).map(k=>k.slice(P.length)),api={getItem:k=>S.getItem(P+k),setItem:(k,v)=>S.setItem(P+k,v),removeItem:k=>S.removeItem(P+k),key:i=>ks()[i]??null,clear:()=>ks().forEach(k=>S.removeItem(P+k))};
 return new Proxy({},{get:(_,k)=>k==='length'?ks().length:k in api?api[k]:typeof k==='string'?S.getItem(P+k)??undefined:undefined,set:(_,k,v)=>(S.setItem(P+k,String(v)),true),has:(_,k)=>k in api||S.getItem(P+k)!=null,ownKeys:ks,getOwnPropertyDescriptor:(_,k)=>S.getItem(P+k)==null?undefined:{value:S.getItem(P+k),enumerable:true,configurable:true,writable:true},deleteProperty:(_,k)=>(S.removeItem(P+k),true)})};
const L=window.localStorage,T=window.sessionStorage;
Object.defineProperty(window,'localStorage',{value:wrap(L,P),configurable:true});Object.defineProperty(window,'sessionStorage',{value:wrap(T,'pv:'+(o.user||'me')+':'),configurable:true});
if(o.seed&&!localStorage.getItem('pv-seeded')){localStorage.setItem('pv-seeded','1');for(const k in o.seed)localStorage.setItem(k,JSON.stringify(o.seed[k]))}
addEventListener('storage',e=>{if(!e.isTrusted)return;if(e.key?.startsWith(P)){e.stopImmediatePropagation();dispatchEvent(new StorageEvent('storage',{key:e.key.slice(P.length),newValue:e.newValue,oldValue:e.oldValue}))}else if(e.key)e.stopImmediatePropagation()},true);
const real=window.fetch.bind(window),say=(s,b,h)=>Promise.resolve(new Response(JSON.stringify(b),{status:s,headers:{'Content-Type':'application/json',...h}})),LIVE='https://owenstef.github.io/snow-forecast/';
const docs=()=>JSON.parse(localStorage.getItem('pvdoc')||'null');
window.fetch=async(u,i={})=>{const s=String(u.url||u);
 if(/identitytoolkit|securetoken|firestore/.test(s)){
  if(o.offline)throw TypeError('offline');const d=JSON.parse(i.body||'{}');
  if(s.includes('/widgets/'))return say(200,{});if(s.includes('accounts:sign'))return say(200,{localId:'pv',email:d.email,idToken:'t',refreshToken:'r',expiresIn:'3600'});
  if(s.includes('accounts:'))return say(200,{});if(s.includes('securetoken'))return say(200,{id_token:'t',refresh_token:'r',expires_in:'3600'});
  if(i.method==='PATCH'){localStorage.setItem('pvdoc',i.body);return say(200,{})}if(i.method==='DELETE'){localStorage.removeItem('pvdoc');return say(200,{})}
  return docs()?say(200,docs()):say(404,{})}
 const m=s.match(/(?:^|\/)data\/([\w-]+)\.json/);
 if(m&&!s.startsWith(LIVE)){if(o.offline)return Promise.reject(TypeError('offline'));if(o.data===false)return say(500,{});
  const r=await real(LIVE+'data/'+m[1]+'.json');return o.saved?new Response(await r.text(),{status:r.status,headers:{'Content-Type':'application/json','X-Storm-Saved':'1'}}):r}
 return real(u,i)};
if(navigator.serviceWorker){const none={register:()=>Promise.reject(Error('preview')),ready:new Promise(()=>{}),getRegistration:()=>Promise.resolve(undefined),addEventListener(){}};try{Object.defineProperty(navigator,'serviceWorker',{value:none,configurable:true})}catch{}}
})();
