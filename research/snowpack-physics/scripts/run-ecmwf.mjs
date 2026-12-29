// Flat-ground SNOWPACK at SNOTEL stations: gauge/pillow supplies the snow, HRRR the rest. Compares radiation inputs.
import fs from 'node:fs';
const R='/home/user/snow-forecast/public/pit/';
const Snowpack=(await import(R+'snowpack.mjs')).default,{run,read}=await import(R+'model.mjs'),{forcing}=await import(R+'forcing.mjs');
const D=JSON.parse(fs.readFileSync('/tmp/ph/e.json'));const part=+process.argv[2],of=+process.argv[3],years=process.argv[4].split(','),names=process.argv[5].split(',');
const fill=a=>{let l=a.find(x=>x!=null);return a.map(x=>x==null?l:(l=x))};
const bin=fs.readFileSync(R+'snowpack.wasm');
const cal=(a,b,o,p)=>(c,ta,td)=>ta.map((t,i)=>{const T=t+273.15,x=Math.min(1,c[i]/100)**p,e=6.1078*Math.exp(17.08*td[i]/(234.2+td[i]));return ((a+b*(e*100/T)**.125)*(1-x)+o*x)*5.67e-8*T**4});const V={base:{},hrrrlw:{lw:1},hrrr10:{lw:1,lwadd:10},cal:{cal:cal(.23,.484,.88,1)},calm:{cal:cal(.23,.484,.88,1),wind:.4},cool:{cal:cal(.23,.484,.88,1),dt:-1}};Object.assign(V,{cal2:{cal:cal(.23,.484,.88,2)}});
let k=0;
for(const [id,s] of Object.entries(D))for(const y of years){ if(k++%of!==part)continue; const w=s.wx[y];if(!w?.ta)continue;
 const n=Math.min(...['ta','td','p','sn','sw','cc','u','v'].map(v=>w[v].length)),c=v=>fill(w[v].slice(0,n));
 const u=c('u'),v=c('v'),ta=c('ta'),td=c('td').map((x,i)=>Math.min(x,ta[i]));
 // damp hours get the day's measured snow (HRRR precipitation is not needed)
 const raw={t:ta.map((_,i)=>(w.t0+3600*i)*1e3),ta,td,p:c('p'),sn:c('sn').map((x,i)=>Math.min(x,w.p[i]??0)),sw:c('sw'),cc:c('cc'),vw:u.map((x,i)=>Math.hypot(x,v[i])),dw:u.map((x,i)=>(Math.atan2(-x,-v[i])*57.2958+360)%360),elev:s.mz};
 const days={};for(const [e,kk] of [['WTEQ','water'],['PREC','fall'],['TAVG','avg']])for(const [d,x] of Object.entries(s.days[e]??{}))if(x!=null)(days[d.slice(0,10)]??={})[kk]=x;
 for(const name of names){const o=V[name],f=forcing(raw,[{km:0,elev:s.elev,days}],s.elev,-7,{tfix:1,wind:o.wind??1});
  if(o.dt){f.ta=f.ta.map(x=>x+o.dt)}if(o.lw)f.ilwr=c('lw');if(o.cal){const td=f.ta.map((t,i)=>{const g=Math.log(f.rh[i])+17.08*t/(234.2+t);return 234.2*g/(17.08-g)});f.ilwr=o.cal(c('cc'),f.ta,td)}if(o.lwadd)f.ilwr=f.ilwr.map(x=>x+o.lwadd);
  const r=await run(Snowpack,{lat:s.lat,lon:s.lon,elev:s.elev},f,{slopes:[],every:1,module:{wasmBinary:bin}});
  if(!r.res[0]){console.error(id,y,name,r.code,r.log.slice(-2));continue}
  for(const p of read(r.res[0])){if(!p.h?.length||!p.rho||!p.T||!p.g)continue;p.lwc??=[];const d=new Date(p.t).toISOString().slice(0,10);
   let swe=0,H=0,mf=0,fc=0,wet=0,cold=0;p.h.forEach((h,i)=>{const z=h-(i?p.h[i-1]:0);if(!(z>0))return;H+=z;swe+=z*p.rho[i]/100;cold+=z*p.rho[i]/100*p.T[i];const g=Math.floor(p.g[i]/100);if(g===7||g===8)mf+=z;if([4,5].includes(g))fc+=z;if(p.lwc[i]>0)wet+=z});
   const ob=s.days;console.log([id,y,name,d,swe.toFixed(1),H.toFixed(1),(mf/H||0).toFixed(2),(fc/H||0).toFixed(2),(wet/H||0).toFixed(2),(swe?cold/swe:0).toFixed(2),p.T.at(-1)??'',ob.WTEQ?.[d]??'',ob.SNWD?.[d]??''].join())}
 }}
