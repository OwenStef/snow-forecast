// the page's own map() and stations(), as they would have answered on the day of each pit
import fs from 'fs'; import { map, stations } from '/tmp/w/b4/public/pit/weather.mjs';
const real=fetch; globalThis.fetch=(u,o)=>real(String(u).replace('//api.open-meteo.com','//historical-forecast-api.open-meteo.com'),o);
const [,, set]=process.argv, list=JSON.parse(fs.readFileSync('/tmp/w/b4/public/pit/stations.json')), P=JSON.parse(fs.readFileSync(`/tmp/w/${set}.json`)).filter(p=>p.lon<-50&&p.lat>0); fs.mkdirSync('/tmp/w/emap',{recursive:true}); let k=0, bad=0, n={};
await Promise.all([1,2,3,4].map(async()=>{ while(k<P.length){ const p=P[k++], f=`/tmp/w/emap/${p.id}.json`; if(fs.existsSync(f)) continue; const now=Date.parse(p.t.slice(0,10)+'T18:00Z');
  try { const usa=(p.lat<49.4&&p.lat>24)||p.y>=2023, m=usa?await map(p.lat,p.lon,p.el,now):null, near=await stations(list,p.lat,p.lon,now); fs.writeFileSync(f,JSON.stringify({m,near})); const key=(m?.name??'none')+'/'+near.length; n[key]=(n[key]??0)+1; } catch(e){ bad++; if(bad<4) console.log(p.id,String(e).slice(0,150)); } } }));
console.log(P.length,'failed',bad,n);
