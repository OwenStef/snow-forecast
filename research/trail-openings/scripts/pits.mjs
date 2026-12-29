// node pits.mjs WX OUT  -- for every area and winter: the backcountry pit each morning, and each storm on a skied base. 4 processes.
import fs from 'fs'; import { fork } from 'child_process';
const [,, wx, out] = process.argv, H = 36e5, DAY = 24 * H;
const CODES = { '0501': 'h', '0502': 'rho', '0503': 'T', '0506': 'lwc', '0505': 'date', '0512': 'gs', '0532': 'sn', '0533': 'sk', '0601': 'st' };
const read = text => { const o = []; let cur, data = false; for (const l of text.split('\n')) { if (!data) { data = l.startsWith('[DATA]'); continue; } const c = l.slice(0, 4); if (c === '0500') { const m = l.match(/(\d+)\.(\d+)\.(\d+) (\d+):(\d+)/).slice(1).map(Number); o.push(cur = { t: Date.UTC(m[2], m[1] - 1, m[0], m[3], m[4]) }); } else if (cur && CODES[c]) cur[CODES[c]] = l.split(',').slice(2).map(Number); } return o; };
// A skied base: 100 cm of rounded, bonded snow at 450 kg/m3, 1 C colder at the top each 25 cm down to the storm's air.
const base = (t0, air) => { const top = Math.min(-.5, Math.max(-12, air)); let s = ''; const d = new Date(t0 - 10 * DAY).toISOString().slice(0, 16); for (let k = 0; k < 10; k++) { const T = (top * (k + 1) / 10 + 273.15).toFixed(2), ice = 450 / 917; s += `${d} 0.1 ${T} ${ice.toFixed(4)} 0.0000 ${(1 - ice).toFixed(4)} 0 0 0 0 0.5 0.25 0 1 0 0 1 0 0\n`; } return s; };
if (process.send) {
  const Snowpack = (await import('../../../public/pit/snowpack.mjs')).default, { files } = await import('../../../public/pit/model.mjs');
  const go = async (p, w, opt, hard) => { const { out: F, end } = files(p, w, opt), M = await Snowpack({ print() {}, printErr() {} }); M.FS.mkdir('/in'); M.FS.mkdir('/out'); for (let [k, v] of Object.entries(F)) { if (hard && k.endsWith('.sno')) v = v.replace('HS_Last = 0.0000', 'HS_Last = 1.0000').replace('nSnowLayerData = 0', 'nSnowLayerData = 10').replace(/ProfileDate = .*/, 'ProfileDate = ' + new Date(w.t[0] + 3 * H).toISOString().slice(0, 16)) + base(w.t[0], hard.air); M.FS.writeFile(k, v); } let code; try { code = M.callMain(['-c', '/io.ini', '-e', end]); } catch (e) { code = String(e?.message ?? e); } const r = {}; for (const n of ['', '1']) try { r[n || '0'] = read(M.FS.readFile(`/out/P${n}_x.pro`, { encoding: 'utf8' })); } catch { r[n || '0'] = []; } return { code, r }; };
  process.on('message', async f => {
    if (!f) process.exit();
    const d = JSON.parse(fs.readFileSync(`${wx}/${f}`)), w = d.w, p = { lat: d.lat, lon: d.lon, elev: d.elev }, at = (7 - d.tz - 3) / 24, cut = (a, b) => Object.fromEntries(Object.entries(w).filter(([k, v]) => Array.isArray(v)).map(([k, v]) => [k, v.slice(a, b)]));
    const res = { id: d.id, pit: [], storms: [] };
    // Fourth argument: a folder with finished backcountry pits, so that only the storms are run again.
    const old = process.argv[4] && JSON.parse(fs.readFileSync(`${process.argv[4]}/${f}`)), full = old ? null : await go(p, cut(0), { slopes: [0], start: at }); res.code = old?.code ?? full.code;
    // Only what the scores need, to keep files small: each morning's layers from the top 150 cm.
    const slim = q => { if (!q.h?.length) return { t: q.t, H: 0 }; const top = q.h.at(-1), k = q.h.findIndex(x => x > top - 150), o = { t: q.t, H: top }; for (const c of ['h', 'rho', 'T', 'lwc', 'sn', 'sk', 'st', 'gs']) { const v = q[c]; if (v) o[c] = v.slice(v.length - q.h.length).slice(k); } return o; };
    res.pit = old?.pit ?? full.r[1].map(slim);
    // Storm: starts when 5 mm or more falls in 24 hours after a day with less, and lasts 9 days at most.
    const n = w.t.length, S = i => { let s = 0; for (let j = i; j < Math.min(n, i + 24); j++) s += w.psum[j] * (1 - (w.ph?.[j] ?? 0)); return s; };
    const m0 = w.t.findIndex(t => (t / H) % 24 === (7 - d.tz)), wet = []; for (let i = m0; i + 24 <= n; i += 24) wet.push([i, S(i) >= 5]);
    for (let k = 0; k < wet.length; k++) if (wet[k][1] && !(k && wet[k - 1][1])) {
      const i = wet[k][0]; if (w.t[i] < w.t[0] + 45 * DAY) continue; const x = cut(i - 3, i + 24 * 9 + 2), air = x.ta.slice(0, 24).reduce((a, b) => a + b) / 24, r = await go(p, x, { slopes: [0], start: .001 }, { air });
      res.storms.push({ t0: w.t[i], code: r.code, days: r.r[1].map(slim) });
    }
    fs.writeFileSync(`${out}/${f}`, JSON.stringify(res)); console.log(f, res.code, res.pit.length, res.storms.length, res.storms.filter(s => s.days.length < 3).length); process.send('next');
  });
  process.send('next');
} else {
  fs.mkdirSync(out, { recursive: true }); const F = fs.readdirSync(wx).filter(f => !fs.existsSync(`${out}/${f}`)); let k = 0;
  await Promise.all([1, 2, 3, 4].map(() => new Promise(done => { const c = fork(process.argv[1], process.argv.slice(2)); c.on('message', () => c.send(F[k++] ?? 0)); c.on('exit', done); })));
}
