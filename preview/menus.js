// Preview only: the other two versions of the menu, for the testers to compare.
(()=>{const M=globalThis.PVMENU;if(M!=='b'&&M!=='c')return;const PV=globalThis.PV,app=document.getElementById('app');
const css=document.createElement('style');css.textContent=`
dialog{color:var(--ink);background:var(--bg);border:0;padding:0;margin:0;max-width:none;max-height:none;overflow:auto}
dialog.pop{position:fixed;inset:auto;width:min(290px,calc(100vw - 32px));border-radius:16px;box-shadow:0 10px 40px rgb(6 20 44/.45);padding:4px 16px}dialog.pop::backdrop{background:rgb(6 20 44/.25)}
dialog.pop .links{border:0}dialog.pop .links>*:last-child{border:0}dialog.pop .links>*{min-height:50px;padding:4px 0}dialog.pop .links .s{font-size:13px}
dialog.bot{position:fixed;inset:auto 0 0;width:100%;max-height:calc(100dvh - 60px);border-radius:22px 22px 0 0;padding:8px 16px calc(20px + var(--sab))}dialog.bot::backdrop{background:rgb(6 20 44/.5)}dialog.bot .w{padding:0!important}dialog.bot::before{content:'';display:block;width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 6px}
@media(prefers-reduced-motion:no-preference){dialog.bot[open]{animation:up .22s ease-out}}@keyframes up{from{transform:translateY(60%)}}`;document.head.append(css);
const DOTS='<circle cx="5" cy="12" r="1.6" fill="currentColor"/><circle cx="12" cy="12" r="1.6" fill="currentColor"/><circle cx="19" cy="12" r="1.6" fill="currentColor"/>',BARS='<path d="M4 7h16M4 12h16M4 17h16" stroke-linecap="round"/>';
const fix=()=>{for(const c of document.querySelectorAll('.cog:not([data-pv])')){c.dataset.pv=1;c.querySelector('svg').innerHTML=M==='b'?DOTS:BARS;c.setAttribute('aria-label',M==='b'?'More':'Menu');c.setAttribute('role','button');c.setAttribute('aria-haspopup','dialog')}
 for(const b of app.querySelectorAll('[data-edit]'))if(b.textContent!=='Done')b.textContent='Done'};
new MutationObserver(fix).observe(document.body,{childList:true,subtree:true});fix();
const d=document.createElement('dialog');d.className=M==='b'?'pop':'bot';d.setAttribute('aria-label',M==='b'?'More':'Menu');document.body.append(d);
const page=()=>{const h=location.hash.slice(1).split('/')[0]||'forecast';return h==='sources'||h==='map'||h==='compare'||h==='outlook'?null:['favorites','regions','backcountry'].includes(h)?h:PV.isPlace(h)?'areas':'forecast'};
function fill(){if(M==='c'){d.innerHTML=PV.settings();return}
 const p=page(),row=(n,s,a)=>PV.setRow(n,s,a);d.innerHTML=`<div class="links">${p?row('Customize this page','Move or hide what it shows',`href="#settings/${p}"`):''}${row('Storm alerts','When a favorite is due big snow','href="alerts.html"')}${row('Home Screen widget','The next 5 days of snow','href="widget/"')}${row('Units',PV.metric()?'Now cm, °C and km/h. Switch':'Now inches, °F and mph. Switch',`data-units="${PV.metric()?'us':'metric'}"`)}${row('Open the app to',PV.start()==='fav'?'Now Favorites. Switch':'Now your region. Switch',`data-set="start" data-v="${PV.start()==='fav'?'region':'fav'}"`)}${row(globalThis.SnowAccount.session()?'Your account':'Sign in or create an account','Your favorites on every device','data-account')}${row('How this forecast is made','Models and sources','href="#sources"')}</div>`}
addEventListener('click',e=>{const c=e.target.closest('.cog');if(!c)return;e.preventDefault();e.stopPropagation();fill();if(M==='b'){const r=c.getBoundingClientRect();d.style.top=r.bottom+6+'px';d.style.right=innerWidth-r.right+'px'}d.showModal()},true);
d.addEventListener('click',e=>{const t=e.target.closest('a,button');if(!t){if(e.target===d)d.close();return}const x=t.dataset;
 if('done' in x)return d.close();if(x.units){PV.units(x.units);fill();return}if(x.set){PV.setStart(x.v);fill();return}if(t.hash)d.close()});
document.addEventListener('click',e=>{const b=e.target.closest('[data-edit]');if(b){e.preventDefault();e.stopPropagation();history.back()}},true);
})();
