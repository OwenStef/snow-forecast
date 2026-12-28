import fs from 'fs'; import { read, run } from './pit.mjs'; import { forcing } from './forcing.mjs'; import S2 from '../js2/snowpack.mjs';
const id=process.argv[2], d = JSON.parse(fs.readFileSync(`/tmp/w/in/dev/${id}.json`)), p = d.pit, raw = { ...d.raw, t: Array.from({ length: d.raw.n }, (_, i) => d.raw.t0 + i * 36e5) }, w = forcing(raw, d.stations, p.el, p.lon < -114 ? -8 : -7, {}), end = Date.parse(p.t.slice(0, 10) + 'T21:00Z'), n = w.t.findIndex(t => t > end);
for (const k in w) if (Array.isArray(w[k])) w[k] = w[k].slice(0, n < 0 ? undefined : n);
const r=await run(S2,{lat:p.lat,lon:p.lon,elev:p.el},w,{start:1/3,slopes:[p.asp,(p.asp+180)%360],angle:p.sl}); console.log(r.code,p.t,p.r,p.el,p.hs,'P',w.psum.reduce((a,b)=>a+b,0));
const L=r.log.filter(l=>!/adaptive|reduced to|advanced/.test(l)); console.log(L.length,L.slice(0,14).join('\n').slice(0,2500)); 
const q=read(r.res[1]); let s=''; for(let i=0;i<q.length;i+=4) s+=new Date(q[i].t).toISOString().slice(5,10)+':'+(q[i].h.at(-1)??0).toFixed(0)+' '; console.log(s);
