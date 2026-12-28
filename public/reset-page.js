// Runs reset.html: asks for a reset email and, when opened from the link in that email, takes the new password.
// The link leads here only once the "action URL" is set in Firebase, see ACCOUNTS.md. Until then it opens Firebase's own page.
{
const A=SnowAccount,$=id=>document.getElementById(id),q=new URLSearchParams(location.search),code=q.get('oobCode'),mode=q.get('mode');
const say=(t,good)=>{$('say').textContent=t;$('say').className=good?'good':''};
const show=id=>{for(const s of document.querySelectorAll('section'))s.hidden=s.id!==id};
let busy=false;
const on=(form,f)=>form.addEventListener('submit',async e=>{e.preventDefault();if(busy)return;
 const go=form.querySelector('button'),label=go.textContent;say('');busy=true;go.disabled=true;go.textContent='One moment…';
 try{await f()}catch(x){say(x.message)}finally{busy=false;go.disabled=false;go.textContent=label}});
// A link that no longer works leads back to asking for a new one.
const dead=e=>{if(!/OOB_CODE/.test(e.code))throw e;show('ask');say(e.message+' Send yourself a new one.')};

try{$('email').value=sessionStorage.getItem('storm-email')||''}catch{}
on($('send'),async()=>{const m=$('email').value.trim();if(!m)return say('Enter your email.');await A.reset(m);$('to').textContent=m;show('sent')});
$('again').addEventListener('click',()=>{say('');show('ask');$('email').focus()});
on($('change'),async()=>{
 const password=$('password').value;let email;
 if(password.length<6)return say('Use a password of at least 6 characters.');
 try{email=await A.renew(code,password)}catch(e){return dead(e)}
 // From here the new password counts, so a failure to sign in must not look like a failed reset.
 try{const s=A.session();if(s&&s.email!==email)A.leave();await A.enter('signInWithPassword',email,password)}catch{return show('done')}
 location.replace('account.html')});

// Firebase sends every kind of account email to the same address. Only password resets are handled here.
if(code&&mode!=='resetPassword')location.replace(`https://${A.CONFIG.projectId}.firebaseapp.com/__/auth/action${location.search}`);
else if(code){
 show('');say('Checking your link…',true);
 const check=()=>A.renew(code).then(email=>{$('username').value=email;say('');show('choose')}).catch(dead).catch(e=>{say(e.message);
  const b=document.createElement('button');b.textContent='Try again';b.onclick=()=>{say('Checking your link…',true);check()};$('say').append(b)});
 check()}
}
