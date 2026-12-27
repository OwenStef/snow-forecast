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
 location.assign($('in')?'./':'account.html')})});
$('reset')?.addEventListener('click',()=>run(async()=>{const m=form.username.value.trim();if(!m)return say('Type your email above first.');await A.reset(m);say('If that email has an account, a reset link is on its way.')}));
$('leave')?.addEventListener('click',()=>run(async()=>{await A.sync().catch(()=>{});A.leave();show()}));
$('delete')?.addEventListener('click',e=>{const b=e.target;if(!b.dataset.sure){b.dataset.sure=1;b.textContent='Tap again to delete for good';return}run(async()=>{await A.remove();show()})});
show();
}
// Only when the address ends in ?record: list what the browser does during a fill, to debug autofill.
// It reads how long each box is, never what is in it, and sends nothing.
if(location.search.includes('record')){
 const boxes=[...document.querySelectorAll('form input')],t0=Date.now(),KEY='record';
 const panel=document.createElement('div');panel.style.cssText='max-width:420px;margin:auto;padding:0 16px 40px';
 panel.innerHTML='<p>Recording for a bug report. Fill the boxes as usual, then tap Copy report. It holds only character counts.</p><button type="button">Copy report</button><pre style="white-space:pre-wrap;font-size:13px"></pre>';
 document.body.append(panel);
 const lines=(sessionStorage.getItem(KEY)||'').split('\n').filter(Boolean),out=panel.querySelector('pre');
 const add=l=>{lines.push(l);const t=lines.slice(-300).join('\n');sessionStorage.setItem(KEY,t);out.textContent=t};
 const note=what=>add(`${((Date.now()-t0)/1000).toFixed(1)}s ${what} [${boxes.map(b=>b.value.length).join(', ')}]`);
 add(`--- load: recorder 2, ${location.pathname.split('/').pop()}, page dated ${document.lastModified}, signed in ${!!A.session()}`);
 add(navigator.userAgent);
 for(const b of boxes){add(b.outerHTML.replace(/ value="[^"]*"/,''));for(const e of['focus','blur','beforeinput','input','change','paste'])b.addEventListener(e,x=>note(`${b.id} ${e}${x.inputType?' '+x.inputType:''}`))}
 for(const e of['focus','blur','pageshow','pagehide'])addEventListener(e,()=>note('page '+e));
 document.addEventListener('visibilitychange',()=>note('page '+document.visibilityState));
 form.addEventListener('submit',()=>note('submit'));
 let last='';setInterval(()=>{const now=boxes.map(b=>b.value.length+(b.matches(':-webkit-autofill')?'a':'')).join()+($('say').textContent?' message: '+$('say').textContent:'');if(now!==last){last=now;note('values '+now)}},300);
 panel.querySelector('button').onclick=e=>navigator.clipboard.writeText(lines.join('\n')).then(()=>e.target.textContent='Copied',()=>e.target.textContent='Select the text below and copy it');
}
