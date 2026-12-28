// node rune.mjs : the site's model at 3 heights in each other place, 35 degrees on 8 aspects and flat ground
import fs from 'fs';import {fork} from 'child_process';
const R='/home/user/snow-forecast/public/pit/';
if(process.send){const Snow=(await import(R+'snowpack.mjs')).default,{run,read}=await import(R+'model.mjs'),{forcing}=await import(R+'forcing.mjs');
 process.on('message',async j=>{if(!j)process.exit();const [p,z]=j,f=`metilt/${p.id}_${z}.json`;try{const d=JSON.parse(fs.readFileSync(`aso/wx_${p.id}.json`)),up=Math.exp(.04*(z-p.Z[1])/100);
 const g=d.m&&{...d.m,elev:z,days:Object.fromEntries(Object.entries(d.m.days).map(([k,v])=>[k,{fall:v.fall*up}]))};
 const w=forcing(d.raw,g?[g,...d.st]:d.st,z,Math.round(p.lon/15)),n=w.t.findIndex(t=>t>Date.parse(p.end)+2*864e5);if(n>0)for(const k in w)if(Array.isArray(w[k]))w[k]=w[k].slice(0,n);
 const {res,log}=await run(Snow,{lat:p.lat,lon:p.lon,elev:z},w,{start:1/3,angle:70,slopes:[135,180,225]});
 const o={};for(const i in res)o[i]=res[i]?read(res[i]).map(p=>[p.t,p.h.at(-1)??0]):null;fs.writeFileSync(f,JSON.stringify({z,o,err:log.filter(l=>l.startsWith('[E]')).slice(0,3)}))}catch(e){fs.writeFileSync(f+'.err',String(e.stack))}process.send(1)});process.send(1)}
else{fs.mkdirSync('metilt',{recursive:true});const {hourly,stations,map}=await import(R+'weather.mjs'),L=JSON.parse(fs.readFileSync(R+'stations.json')),J=[];
 const P=JSON.parse(fs.readFileSync('aso/places.json')).filter(p=>!/COGE|COFR/.test(p.id));
 for(const p of P){const l=p.days.at(-1);p.end=`${l.slice(0,4)}-${l.slice(4,6)}-${l.slice(6)}`;const f=`aso/wx_${p.id}.json`;if(!fs.existsSync(f)){const now=Date.UTC(p.y+1,4,4),raw=await hourly(p.lat,p.lon,now),st=await stations(L,p.lat,p.lon,now).catch(()=>[]),m=await map(p.lat,p.lon,p.Z[1],now);fs.writeFileSync(f,JSON.stringify({raw,st,m}));console.log(p.id,raw.elev,!!raw.sn,st.map(s=>s.name+' '+s.km.toFixed(0)),m?.id)}}
 for(const k of [2,0])for(const p of P)if(!fs.existsSync(`metilt/${p.id}_${p.Z[k]}.json`))J.push([p,p.Z[k]]);if(process.argv[2])process.exit();let k=0;const t=Date.now();await Promise.all([1,2,3,4].map(()=>new Promise(ok=>{const c=fork(process.argv[1]);c.on('message',()=>c.send(J[k++]??0));c.on('exit',ok)})));console.log(J.length,'runs',(Date.now()-t)/1000)}
