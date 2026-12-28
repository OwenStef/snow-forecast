import fs from 'fs'; import {weak,layers} from '/home/user/snow-forecast/public/pit/layers.mjs'; const [,,dir,...ds]=process.argv;
const info=new Map(fs.readFileSync(`/tmp/w/fdxH-all.jsonl`,'utf8').trim().split('\n').map(l=>{const d=JSON.parse(l);return[String(d.id),d]})),out=[];
for(const f of fs.readdirSync(dir)){if(!f.endsWith('.json'))continue;const x=JSON.parse(fs.readFileSync(`${dir}/${f}`)),d=info.get(f.slice(0,-5));if(!d||x.stopped||!x.prof[1]?.h?.length)continue;const p=x.prof[1],tz=d.lon<-114?-8:-7,day0=Date.parse(d.y+'-10-01');const days={...d,day:d.p.map((_,i)=>day0+i*864e5)};const H=p.h.at(-1);out.push({id:d.id,hs:d.hs,c:d.c,z:weak(p,days,tz,layers(p),3).map(w=>w.at/H)})}
fs.writeFileSync('/tmp/w/place.json',JSON.stringify(out));
