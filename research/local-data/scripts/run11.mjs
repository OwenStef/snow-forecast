// node run.mjs set outdir optsJSON nth
import { fork } from 'child_process'; import fs from 'fs';
const [,, set, out, opts = '{}', nth = '1'] = process.argv, D = '/tmp/w/b11/public/pit/';
if (process.send) {
  const native = (await import('/tmp/w/ej/native.mjs')).native(), { files, read } = await import(D + 'model.mjs'), { forcing } = await import(D + 'forcing.mjs'), { observe } = await import(D + 'observer.mjs'), { layers, weak } = await import(D + 'layers.mjs'), { daily } = await import(D + 'surfaces.mjs');
  const o = JSON.parse(opts), { pillow } = await import('/tmp/w/b11/public/pit/local.mjs');
  process.on('message', async id => {
    if (!id) process.exit();
    try {
      const d = JSON.parse(fs.readFileSync(`/tmp/w/ein/${set}/${id}.json`)), p = d.pit, raw = { ...d.raw, t: Array.from({ length: d.raw.n }, (_, i) => d.raw.t0 + i * 36e5) }, tz = Math.round(p.lon / 15), above = p.el - raw.elev;
      const au = p.lat < -33 && p.lat > -44 && p.lon > 140 && p.lon < 155 ? 1 + 1.4 * Math.min(1, Math.max(0, (p.el - 1400) / 200)) : 1; if (!o.water && au > 1) o.waterNow = au; const wk = o.water ?? au; if (wk !== 1) { raw.p = raw.p.map(x => x * wk); raw.sf = raw.sf.map(x => x * wk); } raw.sn = raw.sf.map((x, i) => Math.min(raw.p[i], x)); delete raw.sf; const mp = `/tmp/w/emap/${id}.json`, G = fs.existsSync(mp) ? JSON.parse(fs.readFileSync(mp)) : { near: [] };
      if (o.tonly) for (const n of G.near) for (const d of Object.values(n.days)) { delete d.fall; delete d.water; }
      if (o.pillow && G.near.length) { const e0 = Date.parse(p.t.slice(0, 10) + 'T12:00Z') - tz * 36e5, m = raw.t.findIndex(t => t > e0), cut = Object.fromEntries(Object.entries(raw).map(([k, v]) => [k, Array.isArray(v) ? v.slice(0, m < 0 ? undefined : m) : v])), f = pillow(cut, G.near[0], tz) ** o.pillow; G.f = f; for (const n of G.near) n.more = f; if (G.m) G.m.more = (G.m.more ?? 1) * f; }
      if (o.warm) { const day = raw.t.map(t => { const h = ((t / 36e5 + p.lon / 15) % 24 + 24) % 24; return Math.min(1, Math.max(0, 2 * Math.cos((h - 13.5) / 12 * Math.PI) + .2)); }); let s = 0; const cl = raw.cc.map((c, i) => { s += 1 - c / 100; if (i >= 6) s -= 1 - raw.cc[i - 6] / 100; return s / Math.min(6, i + 1); }); // mean clear share of 6 hours
        const add = day.map((d, i) => o.warm * (1.2 + (1 - d) * (1.2 + 3.9 * cl[i]))); raw.ta = raw.ta.map((x, i) => x + add[i]); raw.td = raw.td.map((x, i) => x + add[i]); }
      if (G.m?.id === 'spartacus') G.m.more = 1;
      const w = forcing(raw, o.nomap ? [] : G.m ? [G.m, ...G.near] : G.near, p.el, tz, o), end = Date.parse(p.t.slice(0, 10) + 'T12:00Z') - tz * 36e5, n = w.t.findIndex(t => t > end);
      for (const k in w) if (Array.isArray(w[k])) w[k] = w[k].slice(0, n < 0 ? undefined : n);
      const a = Date.now(), r = await native(files, { lat: p.lat, lon: p.lon, elev: p.el }, w, { start: 1 / 3, slopes: [p.asp], angle: p.flat ? 5 : p.sl, ...o.run, extra: o.extra ?? '' });
      const pr = p.flat ? r.res[0] : r.res[1], q = pr ? read(pr).at(-1) : null; let L = [], W = [], own = []; const keep = q ? { t: q.t, h: q.h, g: q.g, rho: q.rho, T: q.T, lwc: q.lwc, sp: q.sp, gs: q.gs, hard: [...q.hard], age: q.age } : null;
      if (q?.h?.length > 2) { own = layers(q).map(l => l.kind); observe(q, { lat: p.lat, lon: p.lon, elev: p.el, aspect: p.flat ? undefined : p.asp }); L = layers(q); W = weak(q, daily(w, tz), tz, L); }
      fs.writeFileSync(`${out}/${id}.json`, JSON.stringify({ id, raw: keep, own, ms: Date.now() - a, f: G.f, src: [G.m?.id, G.near.length], sum: w.psum.reduce((x, y) => x + y, 0), above, H: q?.h?.at(-1) ?? 0, L: L.map(l => [l.top, l.bottom, l.kind, l.hard]), W: W.map(x => x.at), stopped: end - (q?.t ?? 0) > 864e5, log: r.log.filter(l => l.startsWith('[E]')).slice(0, 3) }));
    } catch (e) { fs.writeFileSync(`${out}/${id}.err`, String(e.stack)); }
    process.send('next');
  });
  process.send('next');
} else {
  fs.mkdirSync(out, { recursive: true });
  const ids = fs.readdirSync(`/tmp/w/ein/${set}`).map(f => f.slice(0, -5)).sort().filter((_, i) => i % +nth === 0).filter(i => !fs.existsSync(`${out}/${i}.json`)); let k = 0; const t = Date.now();
  await Promise.all([1, 2, 3, 4].map(() => new Promise(done => { const c = fork(process.argv[1], process.argv.slice(2)); c.on('message', () => c.send(ids[k++] ?? 0)); c.on('exit', done); })));
  console.log(set, out, ids.length, 'pits', ((Date.now() - t) / 1000).toFixed(0), 's, errors', fs.readdirSync(out).filter(f => f.endsWith('.err')).length);
}
