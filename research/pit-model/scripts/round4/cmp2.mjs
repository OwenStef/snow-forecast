import fs from 'fs'; import { observe } from '/home/user/snow-forecast/public/pit/observer.mjs'; const d='/tmp/w/r4/dev/',o={},P=JSON.parse(fs.readFileSync('/tmp/w/dev.json'));
for(const p of P){const x=JSON.parse(fs.readFileSync(d+p.id+'.json'));if(x.prof['1'])o[p.id]=observe(x.prof['1'],{lat:p.lat,lon:p.lon,elev:p.el,aspect:p.asp}).kinds?.join('')}
fs.writeFileSync('/tmp/w/cmp2.json',JSON.stringify(o));
