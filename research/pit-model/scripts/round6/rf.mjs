import fs from 'fs'; const T=JSON.parse(fs.readFileSync('/tmp/w/rf/trees.json'));
// chance each layer is unstable, bottom to top, from Mayer et al. 2022 (the top layer has no slab)
export const unstable=(p,cos=1)=>{const N=p.h.length,H=p.h[N-1],th=p.h.map((h,i)=>h-(i?p.h[i-1]:0)),P=Array(N).fill(0);
let m=0,d=1e-12;for(let e=N-1;e>=0&&H-p.h[e]<30;e--){m+=p.rho[e]*th[e];d+=th[e]}
let top=0,thick=0,at=-999;for(let e=N-1;e>=0&&H-p.h[e]<30;e--){if(p.g[e]===772&&p.rho[e]>500){if(at===-999){at=e;top=p.h[e];thick+=th[e]}else if(at-e<2){thick+=th[e];at=e}}else if(at>0){if(thick*cos>3)break;at=-999;top=0;thick=0}}
const pen=Math.min(.8*43.3/(m/d),(H-top)/100);let c=0,r=0,q=0;
for(let i=N-1;i>=0;i--){if(i<N-1){const rs=r/c,rc=Math.sqrt(4.6e-9*((p.rho[i]/917)*(p.gs[i]/1.25))**-2)*Math.sqrt(2*Math.max(0,p.tau[i])*1000*5.07e9*(rs/917)**5.13/(1-.04)/(9.81*rs));
const x=[p.eps[i],rc,p.sp[i],p.gs[i],pen,q/c].map(Math.fround);let s=0;for(const[L,R,F,V,W]of T){let k=0;while(L[k]>=0)k=x[F[k]]<=V[k]?L[k]:R[k];s+=W[k]}P[i]=s/T.length}
c+=th[i];r+=p.rho[i]*th[i];q+=p.rho[i]*th[i]/p.gs[i]}return P};
