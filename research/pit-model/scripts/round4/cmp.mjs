import fs from 'fs'; import { layers, weak } from '/home/user/snow-forecast/public/pit/layers.mjs'; const d='/tmp/w/r3/e_base/', o={};
for (const f of fs.readdirSync(d)) o[f]=weak(layers(JSON.parse(fs.readFileSync(d+f)).prof['1'])).map(l=>[+l.top.toFixed(2),+l.bottom.toFixed(2),l.kind]); fs.writeFileSync('/tmp/w/cmp.json',JSON.stringify(o));
