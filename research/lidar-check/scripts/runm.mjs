// node runm.mjs : the site's model at fixed heights, slopes and aspects, daily depth [cm] for five winters
import fs from 'fs';import {fork} from 'child_process';
const R='/home/user/snow-forecast/public/pit/',lat=43.944,lon=-115.686;
if(process.send){const Snow=(await import(R+'snowpack.mjs')).default,{run,read}=await import(R+'model.mjs'),{forcing}=await import(R+'forcing.mjs'),{map}=await import(R+'weather.mjs');
 process.on('message',async j=>{if(!j)process.exit();const [y,z,a]=j,f=`m/${y}_${z}_${a}.json`;try{const d=JSON.parse(fs.readFileSync(`wx${y}.json`)),up=Math.exp(.04*(z-2100)/100);
 // PRISM totals were scaled to 2100 m by map(); its rule is 4% per 100 m, so other heights follow
 const g={...d.m,elev:z,days:Object.fromEntries(Object.entries(d.m.days).map(([k,v])=>[k,{fall:v.fall*up}]))};
 const w=forcing(d.raw,[g,...d.st],z,-8);const {res,log,code}=await run(Snow,{lat,lon,elev:z},w,{start:1/3,angle:a,...(process.env.TEST?{}:{})});
 const o={};for(const i in res)o[i]=res[i]?read(res[i]).map(p=>[p.t,p.h.at(-1)??0]):null;fs.writeFileSync(f,JSON.stringify({y,z,a,used:w.used,filled:w.filled,sum:w.psum.reduce((p,q)=>p+q,0),o,err:log.filter(l=>l.startsWith('[E]')).slice(0,3)}))}catch(e){fs.writeFileSync(f+'.err',String(e.stack))}process.send(1)});process.send(1)}
else{fs.mkdirSync('m',{recursive:true});const J=[];for(const z of [1600,1900,2200,2500])for(const y of [2021,2022,2023,2024,2025])for(const a of [35,15])if(!fs.existsSync(`m/${y}_${z}_${a}.json`))J.push([y,z,a]);
 const q=process.argv[2]?J.slice(0,+process.argv[2]):J;let k=0;const t=Date.now();await Promise.all([1,2,3,4].map(()=>new Promise(ok=>{const c=fork(process.argv[1]);c.on('message',()=>c.send(q[k++]??0));c.on('exit',ok)})));console.log(q.length,'runs',(Date.now()-t)/1000,'s')}
