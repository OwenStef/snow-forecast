import {readFileSync} from 'fs'; import {forcing} from './forcing2.mjs'; import {local} from '/home/user/snow-forecast/public/pit/local.mjs';
const med=a=>{a=[...a].sort((x,y)=>x-y);return a[a.length>>1]},DAY=864e5; let cur; globalThis.fetch=async u=>{const s=new URL(u).searchParams;return{ok:true,json:async()=>({meta:cur.meta,data:cur.data.filter(x=>x[0]>=s.get('sdate')&&x[0]<=s.get('edate')).map(x=>[x[0],x[1]])})}};
for(const y of ['2020','2021']){const d=JSON.parse(readFileSync(`dump${y}.json`)),t0=Date.parse(d.t0),R={};
 for(const p of d.P.filter(p=>p.us&&!/:(BC|AB):/.test(p.id))){cur=JSON.parse(readFileSync(`prism/${p.id.replaceAll(':','_')}.json`));const lat=40,l=await local(lat,p.lon,p.el,t0,t0+159*DAY),n=p.ta.length,z=new Array(n).fill(0),raw={t:z.map((_,i)=>t0+i*36e5),ta:p.ta,td:p.td,p:p.p,sw:z,cc:z,vw:z,dw:z,elev:p.elev};
  const S=p.near.map(([km,id,elev])=>({km,elev,days:d.S[id]}));
  for(const [nm,st] of [['weather model alone',[]],['stations',S],['map',l?[l]:[]]]){const w=forcing(raw,st,p.el,Math.round(p.lon/15));let s=0;const at=[];for(let i=0;i<n;i+=24){let P=0,T=0;for(let k=i;k<i+24;k++){P+=w.psum[k];T+=w.ta[k]/24}s=Math.max(0,s+P*Math.min(1,Math.max(0,(2-T)/2))-Math.max(0,T));at.push(s)}
   for(const [day,v] of Object.entries(p.obs))(R[nm]??=[]).push((at[Math.min(at.length-1,(Date.parse(day)-t0)/DAY-1)]-v)/v)}}
 for(const k in R)console.log(y,k,'n',R[k].length,'miss',(100*med(R[k].map(Math.abs))).toFixed(0)+'%','within a third',(100*R[k].filter(e=>Math.abs(e)<1/3).length/R[k].length).toFixed(0)+'%','lean',(100*med(R[k])).toFixed(0)+'%')}
