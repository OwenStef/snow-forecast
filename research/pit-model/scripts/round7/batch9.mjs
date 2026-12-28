// node batch.mjs set outdir optsJSON [every nth]  -- runs all pits of a set in 4 processes
import { fork } from 'child_process'; import fs from 'fs';
const [,, set, out, opts = '{}', nth = '1'] = process.argv;
if (process.send) {
  const Snowpack = (await import('./snowpack.mjs')).default, { run, read } = await import('./pit.mjs'), { runNative } = await import('./nat9.mjs'), { forcing } = await import('./forcing.mjs');
  const o = JSON.parse(opts);
  process.on('message', async id => {
    if (!id) process.exit();
    try {
      const d = JSON.parse(fs.readFileSync(`/tmp/w/in/${set}/${id}.json`)), p = d.pit, raw = { ...d.raw, t: Array.from({ length: d.raw.n }, (_, i) => d.raw.t0 + i * 36e5) };
      if (o.phase) { const q = JSON.parse(fs.readFileSync(`/tmp/w/snow/${id}.json`)); raw.sn = q.swe ? q.swe.map(x => x ?? 0) : q.s.map(x => (x ?? 0) / .7); }
      let st = o.nosta ? [] : d.stations;
      if (o.fall) st = st.map(s => ({ ...s, days: Object.fromEntries(Object.entries(s.days).map(([k, v]) => [k, { ...v, water: undefined }])) }));
      if (o.prism != null) { const q = JSON.parse(fs.readFileSync(`/tmp/w/prism/${id}.json`)); { let up = (o.gain ?? 1) * Math.exp((o.prism - 4) / 100 * (q.dz ?? 0)) ; for (const k in q.days) q.days[k].fall *= up; } st = o.both ? [{ ...q, km: o.both }, ...st] : [q, ...st.map(s => ({ ...s, days: Object.fromEntries(Object.entries(s.days).map(([k, v]) => [k, { avg: v.avg }])) }))]; }
      const w = forcing(raw, st, p.el, p.lon < -114 ? -8 : -7, o), end = Date.parse(p.t.slice(0, 10) + 'T21:00Z'), n = w.t.findIndex(t => t > end);
      for (const k in w) if (Array.isArray(w[k])) w[k] = w[k].slice(0, n < 0 ? undefined : n);
      if (o.vw != null) w.vw = w.vw.map(v => v * o.vw); const a = Date.now(), r = await (o.native ? runNative : (...x) => run(Snowpack, ...x))({ lat: p.lat, lon: p.lon, elev: p.el }, w, { start: 1 / 3, slopes: (o.rel ?? [0, 90, 180, 270]).map(x => (p.asp + x) % 360), angle: p.sl * (o.af ?? 1), ...o.run, extra: o.extra ?? '' });
      const prof = {}; for (const i in r.res) if (r.res[i]) { const q = read(r.res[i]); prof[i] = q.at(-1); }
      fs.writeFileSync(`${out}/${id}.json`, JSON.stringify({ id, ms: Date.now() - a, used: w.used, filled: w.filled, sum: w.psum.reduce((x, y) => x + y, 0), ifs: raw.p.slice(0, w.t.length).reduce((x, y) => x + y, 0), prof, stopped: end - (prof[0]?.t ?? 0) > 864e5, log: r.log.filter(l => l.startsWith('[E]')).slice(0, 3) }));
    } catch (e) { fs.writeFileSync(`${out}/${id}.err`, String(e.stack)); }
    process.send('next');
  });
  process.send('next');
} else {
  fs.mkdirSync(out, { recursive: true });
  const ids = fs.readdirSync(`/tmp/w/in/${set}`).map(f => f.slice(0, -5)).sort().filter((_, i) => i % +nth === 0).filter(i => !fs.existsSync(`${out}/${i}.json`)); let k = 0; const t = Date.now();
  await Promise.all([1, 2, 3, 4].map(() => new Promise(done => { const c = fork(process.argv[1], process.argv.slice(2)); c.on('message', () => c.send(ids[k++] ?? 0)); c.on('exit', done); })));
  console.log(set, out, ids.length, 'pits', ((Date.now() - t) / 1000).toFixed(0), 's, errors', fs.readdirSync(out).filter(f => f.endsWith('.err')).length);
}
