// Runs alerts.html: shows the one step that is needed next.
{
const A=StormAlerts,$=id=>document.getElementById(id);
const ios=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
const home=navigator.standalone||matchMedia('(display-mode: standalone)').matches;
const favs=()=>{try{return JSON.parse(localStorage.getItem('snow-prefs')).fav.length}catch{return 0}};
function show(ready){
 const step=!ready?'none':!A.can?(ios&&!home?'home':'old'):!SnowAccount.session()?'sign':'set';
 for(const s of['wait','none','home','old','sign','set'])$(s).hidden=s!==step;
 $('how').hidden=step==='none';
 const n=favs(),on=A.isOn(),blocked=!!A.can&&Notification.permission==='denied',limit=A.read().limit||12;
 for(const b of $('limit').children)b.setAttribute('aria-pressed',+b.dataset.n===limit);
 $('which').textContent=n?`or more at any of your ${n} favorite${n>1?'s':''}.`:'or more at a favorite. You have no favorites yet: tap the ☆ beside a ski area to add one.';
 $('blocked').hidden=!blocked||on;$('on').hidden=on||blocked;$('ison').hidden=!on;$('all').hidden=!A.others()}
const run=async(b,f)=>{$('say').textContent='';b.disabled=true;try{await f()}catch(e){$('say').textContent=e.message||'That did not work. Try again later.'}b.disabled=false;show(true)};
$('on').addEventListener('click',e=>run(e.target,()=>A.on()));
$('off').addEventListener('click',e=>run(e.target,()=>A.off()));
$('all').addEventListener('click',e=>run(e.target,()=>A.off(true)));
$('limit').addEventListener('click',e=>{const b=e.target.closest('button');if(b)run(b,()=>A.limit(+b.dataset.n))});
// account.html comes back here after a sign-in that started here.
for(const a of document.querySelectorAll('.next'))a.addEventListener('click',()=>sessionStorage.setItem('next','alerts.html'));
// Back to the settings when they led here
try{if(sessionStorage.getItem('storm-at')==='settings'){$('back').href='./#settings';$('back').textContent='‹ Back to settings'}}catch{}
// The link back returns to the very page you left, still open where it was, when that page is the one before this.
addEventListener('click',e=>{const a=e.target.closest('a[href^="./"]');if(!a?.textContent.startsWith('‹'))return;const was=document.referrer&&new URL(document.referrer);if(was&&history.length>1&&was.origin===location.origin&&[new URL('./',location).pathname,new URL('index.html',location).pathname].includes(was.pathname)){e.preventDefault();history.back()}});
A.setup.then(s=>show(!!s));
addEventListener('visibilitychange',()=>A.setup.then(s=>show(!!s)));
}
