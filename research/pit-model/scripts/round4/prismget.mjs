import fs from 'fs'; import {local} from './local.mjs'; fs.mkdirSync('prism',{recursive:true});
const J=[];for(const s of ['dev','train2','wsub','more','pro'])for(const f of fs.readdirSync(`in/${s}`))if(!fs.existsSync(`prism/${f}`))J.push([s,f]);
let ok=0,no=0;await Promise.all([1,2,3].map(async()=>{let j;while(j=J.pop()){const d=JSON.parse(fs.readFileSync(`in/${j[0]}/${j[1]}`)),p=d.pit;const r=await local(p.lat,p.lon,p.el,d.raw.t0-864e5,d.raw.t0+d.raw.n*36e5);r?(ok++,fs.writeFileSync(`prism/${j[1]}`,JSON.stringify(r))):no++}}));console.log('prism',ok,'missing',no);
