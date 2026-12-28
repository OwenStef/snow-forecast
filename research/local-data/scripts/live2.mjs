import {readFileSync} from 'fs'; import {forcing} from '/home/user/snow-forecast/public/pit/forcing.mjs';
const F=o=>Object.fromEntries(Object.entries(o).map(([k,v])=>[k,{fall:v.fall,avg:v.avg}]));const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]};
for(const y of ['2020','2021']){ const d=JSON.parse(readFileSync(`dump${y}.json`)),t0=Date.parse(d.t0),R={};
 for(const p of d.P){ const n=p.ta.length,z=new Array(n).fill(0),raw={t:z.map((_,i)=>t0+i*36e5),ta:p.ta,td:p.td,p:p.p,sw:z,cc:z,vw:z,dw:z,elev:p.elev};
  for(const [nm,st] of [['live',p.near],['fallonly',p.near],['none',[]]]){ const w=forcing(raw,st.map(([km,id,elev])=>({km,elev,days:nm==='fallonly'?F(d.S[id]):d.S[id]})),p.el,Math.round(p.lon/15));
   let s=0;const at=[];for(let i=0;i<n;i+=24){let P=0,T=0;for(let k=i;k<i+24;k++){P+=w.psum[k];T+=w.ta[k]/24} s=Math.max(0,s+P*Math.min(1,Math.max(0,(2-T)/2))-Math.max(0,T));at.push(s)}
   for(const [day,v] of Object.entries(p.obs)){const i=Math.min(at.length-1,(Date.parse(day)-t0)/864e5-1); const e=(at[i]-v)/v,g=(p.us?'US':'AK')+' '+(p.near.length?(p.near[0][0]<10?'0-10':'10-25'):'none in 25')+' '+nm; (R[g]??=[]).push(e);(R[(p.us?'US':'AK')+' all '+nm]??=[]).push(e)}}}
 console.log(y);for(const k of Object.keys(R).sort())console.log(' ',k,'n',R[k].length,'miss',(100*med(R[k].map(Math.abs))).toFixed(0)+'%','lean',(100*med(R[k])).toFixed(0)+'%') }
