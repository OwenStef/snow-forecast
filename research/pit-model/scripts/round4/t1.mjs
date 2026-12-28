import Snowpack from './snowpack.mjs'; import { run, read, files } from './pit.mjs'; import fs from 'fs';
const V='temperature_2m,relative_humidity_2m,precipitation,wind_speed_10m,wind_direction_10m,shortwave_radiation,direct_radiation,cloud_cover';
const lat=39.68,lon=-105.88,elev=3500;
const u=`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&elevation=${elev}&start_date=2026-10-01&end_date=2026-12-27&hourly=${V}&models=ecmwf_ifs&wind_speed_unit=ms&timeformat=unixtime`;
let j; try{j=JSON.parse(fs.readFileSync('/tmp/w/js/t1.json'))}catch{j=await(await fetch(u)).json();fs.writeFileSync('/tmp/w/js/t1.json',JSON.stringify(j))}
if(!j.hourly) {console.log(j);process.exit()}
const h=j.hourly,sb=5.67e-8;
const w={t:h.time.map(x=>x*1000),ta:h.temperature_2m,rh:h.relative_humidity_2m.map(x=>x/100),vw:h.wind_speed_10m,dw:h.wind_direction_10m,iswr:h.shortwave_radiation,psum:h.precipitation,ilwr:h.temperature_2m.map((t,i)=>{const T=t+273.15,e=h.relative_humidity_2m[i]/100*6.1078*Math.exp(17.08*t/(234.2+t)),c=h.cloud_cover[i]/100,ec=1.24*(e/T)**(1/7);return Math.max(100,(ec*(1-c**2)+0.98*c**2)*sb*T**4)})};
console.log('precip',w.psum.reduce((a,b)=>a+b,0), 'nulls', Object.fromEntries(Object.entries(w).map(([k,v])=>[k,v.filter(x=>x==null).length])));
const a=Date.now(),r=await run(Snowpack,{lat,lon,elev},w,{slopes:[0,90,180,270]});
console.log('ms',Date.now()-a,'code',r.code); console.log(r.log.slice(0,3).join('\n'),'\n...\n',r.log.slice(-12).join('\n'));
for(const i in r.res){ if(!r.res[i]) {console.log(i,'none');continue} const p=read(r.res[i]).at(-1); console.log(i,new Date(p.t).toISOString(),'HS',p.h.at(-1),'n',p.h.length,'g',p.g?.join(' ').slice(0,300)); }
fs.writeFileSync('/tmp/w/js/last.pro',r.res[1]||'');
const F=files({lat,lon,elev},w,{slopes:[0,90,180,270]}); fs.mkdirSync('/tmp/w/js/natrun/in',{recursive:true}); fs.mkdirSync('/tmp/w/js/natrun/out',{recursive:true});
for(const [k,v] of Object.entries(F.out)) fs.writeFileSync('/tmp/w/js/natrun'+k,v.replaceAll('= /in','= ./in').replaceAll('= /out','= ./out')); console.log(F.end);
