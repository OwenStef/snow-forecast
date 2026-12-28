// node cand.mjs out.json set:dir ... : every old surface with its numbers, as weak() sees them, for refitting the order
import fs from 'fs'; const D='/tmp/w/b6/public/pit/'; const {forcing}=await import(D+'forcing.mjs'),{daily,surfaces}=await import(D+'surfaces.mjs'),{observe}=await import(D+'observer.mjs'),{layers,weak,stretch}=await import(D+'layers.mjs');
const [,,out,...S]=process.argv,R=[];
for(const s of S){const [set,dir]=s.split(':');for(const f of fs.readdirSync('/tmp/w/eo/'+dir)){if(!f.endsWith('.json'))continue;let r;try{r=JSON.parse(fs.readFileSync(`/tmp/w/eo/${dir}/${f}`))}catch{continue}const id=f.slice(0,-5),q=r.raw,ef=`/tmp/w/ein/${set}/${id}.json`;if(r.stopped||!q||q.h.length<3||!fs.existsSync(ef))continue;
 const d=JSON.parse(fs.readFileSync(ef)),p=d.pit,raw={...d.raw,t:Array.from({length:d.raw.n},(_,i)=>d.raw.t0+i*36e5)},tz=Math.round(p.lon/15);raw.sn=raw.sf.map((x,i)=>Math.min(raw.p[i],x));delete raw.sf;const mp=`/tmp/w/emap/${id}.json`,G=fs.existsSync(mp)?JSON.parse(fs.readFileSync(mp)):{near:[]};
 const w=forcing(raw,G.m?[G.m,...G.near]:G.near,p.el,tz,{}),end=Date.parse(p.t.slice(0,10)+'T12:00Z')-tz*36e5,m=w.t.findIndex(t=>t>end);for(const k in w)if(Array.isArray(w[k]))w[k]=w[k].slice(0,m<0?undefined:m);
 const days=daily(w,tz),n=q.h.length,H=q.h[n-1],hard=q.hard.slice(0,n).map(Math.abs),age=i=>q.age[Math.min(n-1,Math.max(0,i))];
 const c=surfaces(days,H).map(s=>{const buried=days.day[s.k]-tz*36e5,old=(q.t-buried)/864e5;let i=n-1;while(i>=0&&q.age[i]<old)i--;const at=H-(i<0?0:q.h[i]);let soft=9;const g=[];for(let k=0;k<n;k++)if(Math.abs(H-q.h[k]-at)<=5){soft=Math.min(soft,hard[k]);g.push(q.g[k])}const gap=Math.max(0,...[-1,0,1].map(k=>age(i-k)-age(i+1-k)));return{at,x:s.x,gap:Math.log1p(gap),soft,g:[...new Set(g.map(v=>Math.floor(v/100)))],k:s.k,dry:s.dry}}).filter(s=>s.at>=8&&s.at<=H-1);
 const pp={...q,hard:q.hard};observe(pp,{lat:p.lat,lon:p.lon,elev:p.el,aspect:p.flat?null:p.asp});const L=layers(pp),W=weak(pp,days,tz,L);
 R.push({id,H,by:stretch(H),c,W:W.map(x=>x.at),L:L.map(l=>[l.top,l.bottom,l.kind,l.hard]),n:days.p.length});}}
fs.writeFileSync(out,JSON.stringify(R));console.log(R.length);
