// the page's layers and the raw ones for each pit: node lay.mjs set dir out
import fs from 'fs'; const R=process.env.PIT??'/home/user/snow-forecast/public/pit/'; const {layers,kind}=await import(R+'layers.mjs'),{observe}=await import(R+'observer.mjs');
const [,,set,dir,out]=process.argv,P=JSON.parse(fs.readFileSync(set+'.json')),O=[];
for(const q of P){let x;try{x=JSON.parse(fs.readFileSync(`${dir}/${q.id}.json`))}catch{continue}const flat=q.sl===0,p=x.prof[flat?0:1];if(x.stopped||!p?.h?.length||p.h.length<3)continue;
const raw=layers(structuredClone(p));observe(p,{lat:q.lat,lon:q.lon,elev:q.el,aspect:flat?null:q.asp});const f=L=>L.map(l=>[+l.top.toFixed(1),+l.bottom.toFixed(1),l.kind,+l.hard.toFixed(1),+(l.age??0).toFixed(1),+(l.oldest??0).toFixed(1),+l.size.toFixed(2)]);O.push({id:q.id,H:p.h.at(-1),raw:f(raw),page:f(layers(p))})}
fs.writeFileSync(out,JSON.stringify(O));console.log(set,O.length);
