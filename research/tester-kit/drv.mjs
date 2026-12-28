import http from 'node:http';import fs from 'node:fs';import path from 'node:path';import {createRequire} from 'node:module';
const require=createRequire('/usr/lib/node_modules/');let pw;try{pw=require('playwright')}catch{pw=createRequire(process.env.PWDIR+'/')('playwright')}
const T='/home/user/t',MIME={html:'text/html; charset=utf-8',js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',png:'image/png',svg:'image/svg+xml',txt:'text/plain'};
for(const [port,v] of [[8101,'new'],[8102,'live'],[8103,'map']])http.createServer((q,s)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';const root=T+'/'+v+(process.env['ROOT_'+v]||'/public');const f=path.join(root,p);if(!f.startsWith(root)||!fs.existsSync(f)||fs.statSync(f).isDirectory())return s.writeHead(404).end('Not found');s.writeHead(200,{'Content-Type':MIME[f.split('.').pop()]||'application/octet-stream','Cache-Control':'no-store'}).end(fs.readFileSync(f))}).listen(port,'127.0.0.1');
const px=process.env.HTTPS_PROXY,br=await pw.chromium.launch({args:['--no-sandbox'],...(px?{proxy:{server:px,bypass:'localhost,127.0.0.1'}}:{})});
const S={};
const NOPE=/identitytoolkit|securetoken|firestore|firebase|fcmregistrations/;
async function vis(s){return s.page.evaluate(()=>{const H=innerHeight,W=innerWidth,out=[];const nav=document.querySelector('nav');
 const seen=el=>{const r=el.getBoundingClientRect();if(r.width<2||r.height<2||r.bottom<=2||r.top>=H-2||r.right<=0||r.left>=W)return null;const x=Math.min(W-1,Math.max(0,(Math.max(0,r.left)+Math.min(W,r.right))/2)),y=Math.min(H-1,Math.max(0,(Math.max(0,r.top)+Math.min(H,r.bottom))/2));const t=document.elementFromPoint(x,y);if(!t||!(el===t||el.contains(t)||t.contains(el)))return null;return[Math.round(x),Math.round(y)]};
 for(const el of document.querySelectorAll('a,button,input,select,summary,textarea,[role=button],[data-i],label')){const p=seen(el);if(!p)continue;const n=(el.getAttribute('aria-label')||el.innerText||el.placeholder||el.value||'').replace(/\s+/g,' ').trim().slice(0,90);out.push({t:el.tagName.toLowerCase(),n,x:p[0],y:p[1]})}
 return{controls:out,scrollY:Math.round(scrollY),pageH:document.documentElement.scrollHeight,H,W}})}
async function shot(s){s.n++;const f=`${T}/shots/${s.name}-${String(s.n).padStart(3,'0')}.png`;await s.page.screenshot({path:f});const v=await vis(s);
 return`SCREEN: ${f}\nPosition: screen ${(v.scrollY/v.H+1).toFixed(1)} of ${(v.pageH/v.H).toFixed(1)}  | taps so far ${s.taps}, scrolls ${s.scrolls}\nTappable things on screen now:\n`+v.controls.map((c,i)=>`  [${c.x},${c.y}] ${c.t}: ${c.n||'(no label)'}`).join('\n')}
const C={
 async start(name,a){if(S[name])await S[name].ctx.close();const ver=a.includes('live')?'live':a.includes('map')?'map':'new',desk=a.includes('desktop'),dark=a.includes('dark'),loc=(a.find(x=>x.startsWith('locale='))||'locale=en-US').slice(7),tz=(a.find(x=>x.startsWith('tz='))||'tz=America/Los_Angeles').slice(3);
  const small=a.includes('small');
  const ctx=await br.newContext({viewport:desk?{width:a.includes('wide')?1920:1366,height:a.includes('wide')?1000:768}:small?{width:320,height:568}:{width:390,height:700},isMobile:!desk,hasTouch:!desk,deviceScaleFactor:1,locale:loc,timezoneId:tz,colorScheme:dark?'dark':'light',serviceWorkers:'block',...(desk?{}:{userAgent:'Mozilla/5.0 (iPhone; CPU iPhone OS 18_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.5 Mobile/15E148 Safari/604.1'})});
  await ctx.route(NOPE,r=>r.abort());const page=await ctx.newPage();const s=S[name]={name,ctx,page,n:0,taps:0,scrolls:0,desk,port:{new:8101,live:8102,map:8103}[ver],err:[]};
  page.on('pageerror',e=>s.err.push(String(e).slice(0,300)));page.on('dialog',d=>{s.err.push('dialog: '+d.message());d.dismiss()});ctx.on('page',p=>{if(p!==page){s.err.push('Opened an outside page in a new tab: '+p.url());p.close()}});
  if(a.some(x=>x.startsWith('large')))await page.addInitScript(()=>addEventListener('DOMContentLoaded',()=>document.documentElement.style.zoom='1.3'));
  await page.goto(`http://localhost:${s.port}/`);await page.waitForTimeout(1200);return shot(s)},
 async look(n){return shot(S[n])},
 async tap(n,a){const s=S[n];let x,y;if(a.length===2&&a.every(v=>/^\d+$/.test(v))){[x,y]=a.map(Number)}else{const q=a.join(' ').toLowerCase(),v=await vis(s),m=v.controls.filter(c=>c.n.toLowerCase()===q),k=m.length?m:v.controls.filter(c=>c.n.toLowerCase().includes(q));if(!k.length)return`Nothing tappable on this screen says "${q}". You may need to scroll, or it may not be tappable.`;if(k.length>1&&!m.length)return`Several match, tap by position instead: `+k.map(c=>`[${c.x},${c.y}] ${c.n}`).join(' ; ');({x,y}=k[0])}
  s.taps++;const u=s.page.url();s.desk?await s.page.mouse.click(x,y):await s.page.touchscreen.tap(x,y);await s.page.waitForTimeout(700);
  if(!s.page.url().startsWith('http://localhost')){const o=s.page.url();await s.page.goto(u);await s.page.waitForTimeout(600);return`That link leaves the site for ${o}. You looked and came back.\n`+await shot(s)}return shot(s)},
 async scroll(n,a){const s=S[n],d=a[0]==='up'?-1:1,k=+a[1]||.85;s.scrolls++;await s.page.evaluate(v=>scrollBy({top:v*innerHeight,behavior:'instant'}),d*k);await s.page.waitForTimeout(250);return shot(s)},
 async swipe(n,a){const s=S[n],[x,y,dx]=a.map(Number);await s.page.evaluate(([x,y,dx])=>{let e=document.elementFromPoint(x,y);while(e&&!(e.scrollWidth>e.clientWidth+2&&/auto|scroll/.test(getComputedStyle(e).overflowX)))e=e.parentElement;e?.scrollBy({left:dx,behavior:'instant'})},[x,y,dx]);await s.page.waitForTimeout(250);return shot(s)},
 async drag(n,a){const s=S[n],[x,y,x2,y2]=a.map(Number);await s.page.mouse.move(x,y);await s.page.mouse.down();await s.page.mouse.move(x2,y2,{steps:8});await s.page.mouse.up();await s.page.waitForTimeout(400);return shot(s)},
 async hover(n,a){const s=S[n];await s.page.mouse.move(+a[0],+a[1]);await s.page.waitForTimeout(300);return shot(s)},
 async type(n,a){const s=S[n];await s.page.keyboard.type(a.join(' '),{delay:20});await s.page.waitForTimeout(600);return shot(s)},
 async clear(n){const s=S[n];await s.page.keyboard.press('Control+A');await s.page.keyboard.press('Delete');await s.page.waitForTimeout(400);return shot(s)},
 async key(n,a){const s=S[n];await s.page.keyboard.press(a[0]);await s.page.waitForTimeout(500);return shot(s)},
 async select(n,a){const s=S[n],[x,y,...l]=a;await s.page.evaluate(([x,y,l])=>{const e=document.elementFromPoint(+x,+y).closest('select');const o=[...e.options].find(o=>o.text.toLowerCase().includes(l.toLowerCase()));if(!o)throw Error('options: '+[...e.options].map(o=>o.text).join(' | '));e.value=o.value;e.dispatchEvent(new Event('change',{bubbles:true}))},[x,y,l.join(' ')]);await s.page.waitForTimeout(600);return shot(s)},
 async back(n){const s=S[n];s.taps++;await s.page.goBack();await s.page.waitForTimeout(700);return shot(s)},
 async reload(n){const s=S[n];await s.page.reload();await s.page.waitForTimeout(1200);return shot(s)},
 async link(n,a){const s=S[n];await s.page.goto(`http://localhost:${s.port}/${a[0]||''}`);await s.page.waitForTimeout(1000);return shot(s)},
 async errors(n){return S[n].err.join('\n')||'none'},
 async eval(n,a){return JSON.stringify(await S[n].page.evaluate(a.join(' ')),null,1)},
 async stop(n){await S[n].ctx.close();delete S[n];return'closed'}};
http.createServer((q,r)=>{let b='';q.on('data',d=>b+=d).on('end',async()=>{try{const[c,n,...a]=JSON.parse(b);if(c!=='start'&&!S[n])throw Error('start '+n+' first');r.end(await C[c](n,a)+'\n')}catch(e){r.end('ERROR '+(e.message||e)+'\n')}})}).listen(9100,'127.0.0.1');
console.log('up');
