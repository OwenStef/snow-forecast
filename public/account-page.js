// Runs account.html and signup.html. It never touches the fields while they are being filled.
{
const A=SnowAccount,$=id=>document.getElementById(id);
const say=t=>$('say').textContent=t;
const run=async f=>{say('');try{await f()}catch(e){say(e.message)}};
const form=$('signin')||$('signup');
function show(){const s=A.session();$('out').hidden=!!s&&!!$('in');if($('in')){$('in').hidden=!s;if(s)$('who').textContent='Signed in as '+s.email+'.'}}
form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 if(!form.username.value.trim()||!form.password.value)return say('Enter your email and a password.');
 await A.enter(form.dataset.what,form.username.value.trim(),form.password.value);
 // Leaving the page after a sign-in is what prompts the phone to offer to save the password.
 const next=$('in')&&sessionStorage.getItem('next')==='alerts.html'?'alerts.html':'./';if($('in'))sessionStorage.removeItem('next');
 location.assign($('in')?next:'account.html')})});
$('reset')?.addEventListener('click',()=>run(async()=>{const m=form.username.value.trim();if(!m)return say('Type your email above first.');await A.reset(m);say('If that email has an account, a reset link is on its way.')}));
$('leave')?.addEventListener('click',()=>run(async()=>{await globalThis.StormAlerts?.off().catch(()=>{});await A.sync().catch(()=>{});A.leave();show()}));
$('delete')?.addEventListener('click',e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete for good';return}run(async()=>{await A.remove();show()})});
show();
}
