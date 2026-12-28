import fs from 'fs'; import { execFileSync } from 'child_process'; import { files, read, run } from './pit.mjs'; import { forcing } from './forcing.mjs';
import S1 from './snowpack.mjs'; import S2 from '../js2/snowpack.mjs';
for (const id of process.argv.slice(2)) {
  const d = JSON.parse(fs.readFileSync(`/tmp/w/in/dev/${id}.json`)), p = d.pit, raw = { ...d.raw, t: Array.from({ length: d.raw.n }, (_, i) => d.raw.t0 + i * 36e5) }, w = forcing(raw, d.stations, p.el, p.lon < -114 ? -8 : -7, {}), end = Date.parse(p.t.slice(0, 10) + 'T21:00Z'), n = w.t.findIndex(t => t > end);
  for (const k in w) if (Array.isArray(w[k])) w[k] = w[k].slice(0, n < 0 ? undefined : n);
  const pt = { lat: p.lat, lon: p.lon, elev: p.el };
  const say = (n, txt) => { const q = read(txt).at(-1); console.log(id, n, new Date(q.t).toISOString().slice(0, 16), 'HS', q.h.at(-1), 'n', q.h.length, 'swe', q.rho?.reduce((a, r, i) => a + r * (q.h[i] - (q.h[i - 1] ?? 0)) / 100, 0).toFixed(0)); };
  for (const slopes of [[0, 90, 180, 270], [0, 180]]) {
    const sl = slopes.map(x => (p.asp + x) % 360), o = { start: 1 / 3, slopes: sl, angle: p.sl }, F = files(pt, w, o);
    for (const [n, b] of [['nat orig', '/tmp/w/nat/snowpack.orig'], ['nat fast', '/tmp/w/nat/src/snowpack/bin/snowpack']]) { const dir = fs.mkdtempSync('/dev/shm/f'); fs.mkdirSync(dir + '/in'); fs.mkdirSync(dir + '/out'); for (const [k, v] of Object.entries(F.out)) fs.writeFileSync(dir + k, v.replaceAll('= /in', '= ./in').replaceAll('= /out', '= ./out')); execFileSync(b, ['-c', 'io.ini', '-e', F.end], { cwd: dir, stdio: 'ignore' }); say(n + ' ' + slopes.length, fs.readFileSync(dir + '/out/P1_x.pro', 'utf8')); }
    say('wasm orig ' + slopes.length, (await run(S1, pt, w, o)).res[1]); say('wasm fast ' + slopes.length, (await run(S2, pt, w, o)).res[1]);
  }
}
