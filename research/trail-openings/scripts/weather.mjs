// node weather.mjs OUT  -- one file per area and winter: the Snowpack tab's own weather (ECMWF, PRISM, SNOTEL) at 70% of the way up, and four models' gusts.
import fs from 'fs';
import { AREAS } from './areas.mjs';
const P = '../../../public/pit/'; const { hourly, stations, map, gaugesFor, sky, forcing } = await import(P + 'weather.mjs');
const list = JSON.parse(fs.readFileSync(new URL(P + 'stations.json', import.meta.url))), out = process.argv[2];
const W = { a: Date.UTC(2026, 3, 11), b: Date.UTC(2026, 11, 29) }, iso = t => new Date(t).toISOString().slice(0, 10);
const jobs = AREAS.flatMap(a => Object.entries(W).map(([k, now]) => [a, k, now])).filter(([a, k]) => !fs.existsSync(`${out}/${a.id}-${k}.json`));
async function one([a, k, now]) {
  const raw = await hourly(a.lat, a.lon, now), near = await stations(list, a.lat, a.lon, now).catch(() => []), m = await map(a.lat, a.lon, a.elev, now).catch(() => null);
  const w = forcing(raw, gaugesFor(m, near, raw, a.lat, a.lon, a.tz), a.elev, a.tz, sky(a.lat, a.lon));
  const u = `https://historical-forecast-api.open-meteo.com/v1/forecast?latitude=${a.lat}&longitude=${a.lon}&start_date=${iso(raw.t[0] + 31 * 864e5)}&end_date=${iso(now)}&hourly=wind_gusts_10m&wind_speed_unit=mph&timeformat=unixtime&models=ecmwf_ifs,gfs_seamless,icon_seamless,gem_seamless`;
  const g = (await (await fetch(u)).json()).hourly, G = {}; if (!g) throw new Error('gusts'); g.time.forEach((t, i) => { const v = Object.keys(g).filter(x => x !== 'time').map(x => g[x][i]).filter(x => x != null); if (v.length) G[t * 1000] = v.reduce((x, y) => x + y) / v.length; });
  w.gust = w.t.map(t => G[t] ?? null);
  fs.writeFileSync(`${out}/${a.id}-${k}.json`, JSON.stringify({ ...a, near: near.map(s => [s.name, +s.km.toFixed(1), s.elev]), map: m?.id ?? null, w })); console.log(a.id, k, w.t.length, near.length, m?.id, 'mm', Math.round(w.psum.reduce((x, y) => x + y, 0)));
}
await Promise.all([0, 1, 2, 3].map(async () => { for (let j; (j = jobs.shift());) await one(j).catch(e => console.log('FAILED', j[0].id, j[1], e.message)); }));
