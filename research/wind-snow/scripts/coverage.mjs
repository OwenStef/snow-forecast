import {REGIONS,WEST} from '/home/user/snow-forecast/places.mjs';import fs from 'fs';
const T=fs.readFileSync('/mnt/project-files/terrain-wind/wind-station-terrain.csv','utf8').trim().split('\n').map(l=>l.split(',')),H=T[0],c=n=>H.indexOf(n);
const S=T.slice(1).map(r=>({id:r[0],net:r[3],lat:+r[4],lon:+r[5],b1:+r[c('below1000')],b5:+r[c('below5000')]}));
const cur=JSON.parse(fs.readFileSync('/tmp/work/live.json'));
const R=S.filter(s=>s.b1>=.8&&s.b5>=.8),L=R.filter(s=>cur.includes(s.id)),k=Math.PI/180;
const km=(a,b)=>12742*Math.asin(Math.sqrt(Math.sin((b.lat-a.lat)*k/2)**2+Math.cos(a.lat*k)*Math.cos(b.lat*k)*Math.sin((b.lon-a.lon)*k/2)**2));
console.log('ridge stations',R.length,'reporting wind in the last day',L.length);
for(const [n,f] of [['ski areas',r=>!r.touring],['backcountry',r=>r.touring]]){const P=REGIONS.filter(r=>!r.abroad&&(WEST.includes(r.id)||r.west)&&f(r)).flatMap(r=>r.resorts);
 for(const [w,Q] of [['all',R],['live',L]]) console.log(n,P.length,w,[8,16,25].map(d=>`${d} km: ${P.filter(p=>Q.some(s=>km(p,s)<=d)).length}`).join(', '));}
