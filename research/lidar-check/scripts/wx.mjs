import fs from 'fs';import {hourly,stations,map} from '/home/user/snow-forecast/public/pit/weather.mjs';
const L=JSON.parse(fs.readFileSync('/home/user/snow-forecast/public/pit/stations.json')).filter?.(()=>1)??null;
const lat=43.944,lon=-115.686;console.log(L.length,L[0]);
for(const y of [2021,2022,2023,2024,2025]){const now=Date.UTC(y+1,4,2);const raw=await hourly(lat,lon,now);const st=await stations(L,lat,lon,now);const m=await map(lat,lon,2100,now);
fs.writeFileSync(`wx${y}.json`,JSON.stringify({raw,st,m}));console.log(y,raw.t.length,raw.elev,!!raw.sn,st.map(s=>[s.name,s.km.toFixed(1),s.elev|0,Object.keys(s.days).length]),m?.id,m&&Object.values(m.days).at(-1))}
