// Runs account.html and signup.html. It never touches the fields while they are being filled.
{
const A=SnowAccount,$=id=>document.getElementById(id);
const say=(t,good)=>{$('say').textContent=t;$('say').className=good?'good':''};
const run=async f=>{say('');try{await f()}catch(e){show();say(e.message)}};
const form=$('signin')||$('signup'),go=form.querySelector('button');
function show(){const s=A.session();$('out').hidden=!!s&&!!$('in');if($('in')){$('in').hidden=!s;if(s)$('who').textContent='Signed in as '+s.email+'.';calm()}}
// Back to the page of the app you came from
try{const h=sessionStorage.getItem('storm-at');if(h)for(const a of document.querySelectorAll('a[href="./"]')){a.href='./#'+encodeURIComponent(h);if(a.textContent.startsWith('‹')&&h!=='forecast')a.textContent=h==='settings'?'‹ Back to settings':'‹ Back'}}catch{}
const home=()=>document.querySelector('a[href^="./"]').href;
// The link back returns to the very page you left, still open where it was, when that page is the one before this.
addEventListener('click',e=>{const a=e.target.closest('a[href^="./"]');if(!a?.textContent.startsWith('‹'))return;const was=document.referrer&&new URL(document.referrer);if(was&&history.length>1&&was.origin===location.origin&&[new URL('./',location).pathname,new URL('index.html',location).pathname].includes(was.pathname)){e.preventDefault();history.back()}});
let busy=false;
form.addEventListener('submit',e=>{e.preventDefault();if(busy)return;run(async()=>{
 if(!form.username.value.trim()||!form.password.value)return say('Enter your email and a password.');
 const label=go.textContent;busy=true;go.disabled=true;go.textContent='One moment…';
 try{await A.enter(form.dataset.what,form.username.value.trim(),form.password.value)}finally{busy=false;go.disabled=false;go.textContent=label}
 // Leaving the page after a sign-in is what prompts the phone to offer to save the password.
 const back=sessionStorage.getItem('next'),next=$('in')&&(back==='alerts.html'||/^pit\/(route\.html)?(#saved\/[a-z0-9]+)?$/.test(back))?back:home();if($('in'))sessionStorage.removeItem('next');
 location.assign($('in')?next:'account.html')})});
// An email typed here is already filled in on the reset page.
$('forgot')?.addEventListener('click',()=>{try{sessionStorage.setItem('storm-email',form.username.value.trim())}catch{}});
$('leave')?.addEventListener('click',()=>run(async()=>{say('Signing out…',true);await Promise.race([(async()=>{await globalThis.StormAlerts?.off().catch(()=>{});await A.sync().catch(()=>{})})(),new Promise(r=>setTimeout(r,4000))]);A.leave();show();say('Signed out. Your favorites stay on this device.',true)}));
// Deleting takes two separate taps, and the first one wears off.
const del=$('delete');let sure=0,off;
function calm(){sure=0;clearTimeout(off);if(del)del.textContent='Delete account'}
del?.addEventListener('click',()=>{
 if(!sure){sure=Date.now();del.textContent='Tap again to delete for good';off=setTimeout(calm,6000);return}
 if(Date.now()-sure<800)return;
 calm();run(async()=>{await A.remove();show();say('Your account is deleted. Your favorites stay on this device.',true)})});
addEventListener('snow-session',()=>{if(!A.session()&&$('in')&&!$('in').hidden){show();say('You have been signed out.')}});
show();
}
