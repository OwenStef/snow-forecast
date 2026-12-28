// the page's own forcing() at each station: air temperature, humidity and sky heat
import fs from 'fs'; import {forcing} from '/home/user/snow-forecast/public/pit/forcing.mjs';
const X=JSON.parse(fs.readFileSync('/tmp/w/lw/ec.json')),O={};
for(const [k,x] of Object.entries(X)){const raw={...x.raw,t:x.raw.ta.map((_,i)=>x.t0+i*36e5)},w=forcing(raw,[],x.el,x.tz,{});O[k]={ta:w.ta,rh:w.rh,ilwr:w.ilwr}}
fs.writeFileSync('/tmp/w/lw/f.json',JSON.stringify(O));
