import fs from 'fs'; import { layers, weak } from '/home/user/snow-forecast/public/pit/layers.mjs'; const o={};
for (const f of fs.readdirSync('/tmp/w/r4/dev')){const q=JSON.parse(fs.readFileSync('/tmp/w/r4/dev/'+f)).prof['1'];if(q)o[f.slice(0,-5)]=weak(q).map(w=>w.at/q.h.at(-1))}
fs.writeFileSync('/tmp/w/cmp3.json',JSON.stringify(o));
