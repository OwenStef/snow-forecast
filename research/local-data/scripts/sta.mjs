// full model on flat ground at stations; writes depth and snow water on the reading dates
import { fork } from 'child_process'; import fs from 'fs';
const [,, out, opts='{}', nth='1'] = process.argv, D='/home/user/snow-forecast/public/pit/';
if (process.send) {
  const native=(await import('/tmp/w/ej/native.mjs')).native(), { files, read }=await import(D+'model.mjs'), { forcing }=await import(D+'forcing.mjs'), { dayShare }=await import(D+'phase.mjs'), o=JSON.parse(opts);
  process.on('message', async id => { if (!id) process.exit();
    const d=JSON.parse(fs.readFileSync(`/tmp/w/ein/sta/${id}.json`)), p=d.pit, raw={...d.raw,t:Array.from({length:d.raw.n},(_,i)=>d.raw.t0+i*36e5)}, tz=Math.round(p.lon/15), above=p.el-raw.elev, up=Math.exp((o.up??0)*Math.max(-10,Math.min(10,above/100)))*(o.k??1);
    raw.p=raw.p.map(x=>x*up); raw.sf=raw.sf.map(x=>x*up); const w=forcing(raw,[],p.el,tz,o), n=w.t.findIndex(t=>t>Date.UTC(2025,3,1,18));
    if (o.phase) { const by={}; raw.t.forEach((t,i)=>(by[Math.floor((t/36e5+tz)/24)]??=[]).push(i)); w.ph=[]; for (const ix of Object.values(by)) { const s=dayShare(...[raw.ta,raw.p,raw.sf].map(v=>ix.map(i=>v[i])),above); for (const i of ix) w.ph[i]=1-s; } }
    for (const k in w) if (Array.isArray(w[k])) w[k]=w[k].slice(0,n);
    const r=await native(files,{lat:p.lat,lon:p.lon,elev:p.el},w,{start:0,slopes:[0],angle:0,extra:'T_CRAZY_MIN = 150.\n'+(o.extra??'')},w.ph), P=r.res[0]?read(r.res[0]):[], g={};
    for (const day of Object.keys(p.obs)) { const t=Date.parse(day), q=P.reduce((a,b)=>Math.abs(b.t-t)<Math.abs((a?.t??0)-t)?b:a,null); if (q&&Math.abs(q.t-t)<1.6*864e5) { let s=0; const H=q.h; H.forEach((h,i)=>s+=(h-(i?H[i-1]:0))*(q.rho?.[i]??0)/100); g[day]=[H.at(-1)??0,s]; } }
    fs.writeFileSync(`${out}/${id}.json`,JSON.stringify({id,g,above,dec:raw.ta.slice(1464,3000).reduce((a,b)=>a+b,0)/1536-6.5*above/1000,log:r.log.filter(l=>l.startsWith('[E]')).slice(0,2)})); process.send('next'); });
  process.send('next');
} else { fs.mkdirSync(out,{recursive:true}); const ids=fs.readdirSync('/tmp/w/ein/sta').map(f=>f.slice(0,-5)).sort().filter((_,i)=>i%+nth===0).filter(i=>!fs.existsSync(`${out}/${i}.json`)); let k=0; const t=Date.now(); await Promise.all([1,2].map(()=>new Promise(d=>{const c=fork(process.argv[1],process.argv.slice(2));c.on('message',()=>c.send(ids[k++]??0));c.on('exit',d)}))); console.log(out,ids.length,(Date.now()-t)/1e3); }
