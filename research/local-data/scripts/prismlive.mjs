import {readFileSync,readdirSync} from 'fs'; import {forcing} from '/home/user/snow-forecast/public/pit/forcing.mjs';
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},DAY=864e5,iso=t=>new Date(t).toISOString().slice(0,10);
for(const y of ['2020','2021']){ const d=JSON.parse(readFileSync(`dump${y}.json`)),t0=Date.parse(d.t0),R={},LO={};
 for(const p of d.P.filter(p=>p.us)){ const q=JSON.parse(readFileSync(`prism/${p.id.replaceAll(':','_')}.json`)),g=Math.exp(.04*(p.el-q.meta.elev*.3048)/100),days={};let sum=0;
  // an entry holds the 24 hours to about 5 AM that day, so it belongs to the day before
  for(const [e,w] of q.data){const t=Date.parse(e);if(t<=t0||t>t0+160*DAY)continue;days[iso(t-DAY)]={fall:sum};sum+=Math.max(0,w)*g;days[iso(t)]={fall:sum}}
  const n=p.ta.length,z=new Array(n).fill(0),raw={t:z.map((_,i)=>t0+i*36e5),ta:p.ta,td:p.td,p:p.p,sw:z,cc:z,vw:z,dw:z,elev:p.elev};
  for(const [nm,st] of [['live',p.near.map(([km,id,elev])=>({km,elev,days:d.S[id]}))],['prism',[{km:0,elev:p.el,days}]]]){ const w=forcing(raw,st,p.el,Math.round(p.lon/15));
   let s=0;const at=[];for(let i=0;i<n;i+=24){let P=0,T=0;for(let k=i;k<i+24;k++){P+=w.psum[k];T+=w.ta[k]/24} s=Math.max(0,s+P*Math.min(1,Math.max(0,(2-T)/2))-Math.max(0,T));at.push(s)}
   for(const [day,v] of Object.entries(p.obs)){const e=(at[Math.min(at.length-1,(Date.parse(day)-t0)/DAY-1)]-v)/v;for(const g of ['all',p.near.length?(p.near[0][0]<10?'0-10 km':'10-25 km'):'over 25 km',p.id.split(':')[1]])(R[g+' '+nm]??=[]).push(e)}}}
 console.log(y);for(const k of Object.keys(R).sort())console.log(' ',k,'n',R[k].length,'miss',(100*med(R[k].map(Math.abs))).toFixed(0)+'%','within a third',(100*R[k].filter(e=>Math.abs(e)<1/3).length/R[k].length).toFixed(0)+'%','lean',(100*med(R[k])).toFixed(0)+'%') }
