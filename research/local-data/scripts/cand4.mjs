// node cand2.mjs out set:dir ... : grain types, layers and the numbers of far.mjs at each surface and at 50 depths, by the site's own code
import fs from 'fs'; const D='/home/user/snow-forecast/public/pit/'; const {forcing}=await import(D+'forcing.mjs'),{daily,surfaces,rank}=await import(D+'surfaces.mjs'),{observe}=await import(D+'observer.mjs'),{layers,weak,stretch}=await import(D+'layers.mjs'),{beyond}=await import(D+'far.mjs'),{wetter}=await import(D+'local.mjs');
const [,,out,...S]=process.argv,R=[];
for(const s of S){const [set,dir]=s.split(':');for(const f of fs.readdirSync('/tmp/w/eo/'+dir)){if(!f.endsWith('.json'))continue;let r;try{r=JSON.parse(fs.readFileSync(`/tmp/w/eo/${dir}/${f}`))}catch{continue}const id=f.slice(0,-5),q=r.raw,ef=`/tmp/w/ein/${set}/${id}.json`;if(r.stopped||!q||q.h.length<3||!fs.existsSync(ef))continue;
 const d=JSON.parse(fs.readFileSync(ef)),p=d.pit,raw={...d.raw,t:Array.from({length:d.raw.n},(_,i)=>d.raw.t0+i*36e5)},tz=Math.round(p.lon/15);raw.sn=raw.sf.map((x,i)=>Math.min(raw.p[i],x));delete raw.sf;Object.assign(raw,wetter(raw,p.lat,p.lon,p.el));const mp=`/tmp/w/emap/${id}.json`,G=fs.existsSync(mp)?JSON.parse(fs.readFileSync(mp)):{near:[]};
 const w=forcing(raw,G.m?[G.m,...G.near]:G.near,p.el,tz,{}),end=Date.parse(p.t.slice(0,10)+'T12:00Z')-tz*36e5,m=w.t.findIndex(t=>t>end);for(const k in w)if(Array.isArray(w[k]))w[k]=w[k].slice(0,m<0?undefined:m);
 const days=daily(w,tz),n=q.h.length,H=q.h[n-1],asp=p.flat?null:p.asp,at={lat:p.lat,lon:p.lon,elev:p.el,aspect:asp};const old=observe({...q},at),O=layers(old),W0=weak(old,days,tz,O).map(x=>x.at);
 const pp=observe({...q},{...at,...beyond(p.lat,p.lon,raw,p.el,Date.parse(p.t.slice(0,10)))}),L=layers(pp),W=weak(pp,days,tz,L);
 R.push({id,H,by:stretch(H),O:L.map(l=>[l.top,l.bottom,l.kind,l.hard]),L:L.map(l=>[l.top,l.bottom,l.kind,l.hard]),W0:W.map(x=>x.at),W:W.map(x=>x.at)});}}
fs.writeFileSync(out,JSON.stringify(R));console.log(R.length);
