// daily series out of forcing.mjs for a packed set: node fday.mjs set opts dst
import fs from 'fs'; import {forcing} from './forcing.mjs'; const [,,set,opts,dst]=process.argv,o=JSON.parse(opts),info=new Map(fs.readFileSync('/tmp/w/daily-all.jsonl','utf8').trim().split('\n').map(l=>{const d=JSON.parse(l);return[String(d.id),d]}));
const out=[];for(const f of fs.readdirSync(`/tmp/w/in/${set}`)){const id=f.slice(0,-5),b=info.get(id);if(!b)continue;const d=JSON.parse(fs.readFileSync(`/tmp/w/in/${set}/${f}`)),p=d.pit,raw={...d.raw,t:Array.from({length:d.raw.n},(_,i)=>d.raw.t0+i*36e5)};
 let st=d.stations; if(o.nosta)st=[]; if(o.prism){const q=JSON.parse(fs.readFileSync(`/tmp/w/prism/${f}`));st=[q,...(o.pronly?[]:st.map(s=>({...s,days:Object.fromEntries(Object.entries(s.days).map(([k,v])=>[k,{avg:v.avg}]))})))]}
 const tz=p.lon<-114?-8:-7,w=forcing(raw,st,p.el,tz,o),by=new Map();w.t.forEach((t,i)=>{const k=new Date(t+tz*36e5).toISOString().slice(0,10);(by.get(k)??by.set(k,[]).get(k)).push(i)});
 const day0=Date.parse(b.y+'-10-01'),n=b.t.length,P=[],T=[],hi=[],lo=[];for(let i=0;i<n;i++){const ix=by.get(new Date(day0+i*864e5).toISOString().slice(0,10));if(!ix||ix.length<12){P.push(0);T.push(T.at(-1)??5);hi.push(hi.at(-1)??5);lo.push(lo.at(-1)??5);continue}const a=ix.map(j=>w.ta[j]);P.push(+(ix.reduce((s,j)=>s+w.psum[j],0)/10).toFixed(3));T.push(a.reduce((x,y)=>x+y)/a.length);hi.push(Math.max(...a));lo.push(Math.min(...a))}
 out.push(JSON.stringify({...b,p:P,t:T,hi,lo,d:0}))}
fs.writeFileSync(`/tmp/w/${dst}-${set}.jsonl`,out.join('\n'));console.log(set,out.length);
