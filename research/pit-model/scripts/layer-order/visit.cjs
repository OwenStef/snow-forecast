// node visit.cjs live|local out  : opens 12 places as a visitor, with saved hourly weather for a real winter day, reads every side's layer list
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');
const R='/home/user/snow-forecast/public',T={'.html':'text/html','.mjs':'text/javascript','.js':'text/javascript','.css':'text/css','.json':'application/json','.wasm':'application/wasm'};
const list=JSON.parse(fs.readFileSync('/tmp/w/visit.json'));
const S=http.createServer((a,b)=>{const f=path.join(R,decodeURIComponent(a.url.split('?')[0]));fs.readFile(f,(e,d)=>{b.writeHead(e?404:200,{'content-type':T[path.extname(f)]||'text/plain'});b.end(d)})}).listen(0,async()=>{
 const live=process.argv[2]==='live',base=live?'https://owenstef.github.io/snow-forecast/pit/':`http://localhost:${S.address().port}/pit/index.html`,br=await chromium.launch(),out=[];
 for(const x of list){const d=JSON.parse(fs.readFileSync(`/tmp/w/in/${x.set}/${x.id}.json`)),q=JSON.parse(fs.readFileSync(`/tmp/w/snow/${x.id}.json`)),p=d.pit,raw=d.raw,end=Date.parse(p.t.slice(0,10)+'T21:00Z'),n=Math.floor((end-raw.t0)/36e5)+1;
  const pg=await br.newPage({viewport:{width:1000,height:1100}}),bad=[];pg.on('pageerror',e=>bad.push(e.message));
  await pg.addInitScript(t=>{const D=Date,off=t-D.now();globalThis.Date=class extends D{constructor(...a){a.length?super(...a):super(D.now()+off)}static now(){return D.now()+off}}},end);
  await pg.route(u=>!u.href.startsWith('http://localhost'),async r=>{const u=r.request().url();
   if(u.includes('/elevation'))return r.fulfill({json:{elevation:[p.el,p.el,p.el,p.el,p.el]}});
   if(u.includes('/forecast?')){const s=(q.swe?q.swe:q.s.map(v=>(v??0)/.7)),c=v=>v.slice(0,n),h={time:Array.from({length:Math.min(n,raw.n)},(_,i)=>raw.t0/1000+i*3600),temperature_2m:c(raw.ta),dew_point_2m:c(raw.td),precipitation:c(raw.p),snowfall_water_equivalent:c(s),shortwave_radiation:c(raw.sw),cloud_cover:c(raw.cc),wind_speed_10m:c(raw.vw),wind_direction_10m:c(raw.dw)};return r.fulfill({json:{elevation:raw.elev,hourly:h}})}
   if(/fonts/.test(u))return r.abort();
   try{const o=r.request(),f=await fetch(u,{method:o.method(),headers:o.postData()?{'content-type':o.headers()['content-type']??'application/json'}:{},body:o.postData()??undefined});r.fulfill({status:f.status,contentType:f.headers.get('content-type'),body:Buffer.from(await f.arrayBuffer()),headers:{'access-control-allow-origin':'*'}})}catch(e){r.abort()}});
  try{await pg.goto(`${base}#${p.lat.toFixed(5)},${p.lon.toFixed(5)}`);await pg.waitForSelector('#out:not([hidden])',{timeout:150000});
  const sides=await pg.$$eval('#out [data-side]',b=>[...new Set(b.map(x=>x.dataset.side))]),got={};
  for(const s of sides){await pg.click(`#out [data-side="${s}"]`);got[s]=await pg.evaluate(()=>({h:document.querySelector('#one h2').textContent,L:[...document.querySelectorAll('#one details ol li')].map(l=>l.textContent),W:[...document.querySelectorAll('#one ol li')].filter(l=>!l.closest('details')).map(l=>l.textContent)}))}
  if(x===list[0])await pg.screenshot({path:`/tmp/w/visit-${process.argv[2]}.png`,fullPage:true});
  out.push({...x,lat:p.lat,lon:p.lon,t:p.t,got});console.log(x.id,p.t.slice(0,10),p.lat,p.lon,Object.keys(got).length,Object.values(got)[0].h,bad.join())}catch(e){console.log(x.id,'FAIL',e.message.slice(0,100),await pg.textContent('#step').catch(()=>''),bad.join())}
  await pg.close();fs.writeFileSync(process.argv[3],JSON.stringify(out));}
 await br.close();S.close();process.exit()});
