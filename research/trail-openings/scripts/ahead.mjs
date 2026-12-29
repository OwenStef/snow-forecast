// node ahead.mjs OUT -- hourly snow and gusts as forecast about 24 hours before, at 70% of the way up. Average of the models that answer.
import fs from 'fs'; import { AREAS } from './areas.mjs'; const out = process.argv[2];
for (const [id, k, a, b] of [['palisades', '2024', '2024-01-20', '2024-04-10'], ['palisades', 'a', '2025-11-20', '2026-04-10'], ['palisades', 'b', '2026-11-20', '2026-12-28'], ['whistlerblackcomb', 'a', '2025-11-20', '2026-04-10'], ['whistlerblackcomb', 'b', '2026-11-20', '2026-12-28']]) {
  const A = AREAS.find(x => x.id === id), sum = {};
  for (const m of ['ecmwf_ifs025', 'gfs_seamless', 'icon_seamless', 'gem_seamless']) {
    const j = await (await fetch(`https://previous-runs-api.open-meteo.com/v1/forecast?latitude=${A.lat}&longitude=${A.lon}&elevation=nan&start_date=${a}&end_date=${b}&timeformat=unixtime&wind_speed_unit=mph&models=${m}&hourly=precipitation_previous_day1,temperature_2m_previous_day1,wind_gusts_10m_previous_day1`)).json(), h = j.hourly; if (!h) { console.log(id, k, m, j.reason); continue; }
    const up = Math.exp(.04 * Math.max(-10, Math.min(10, (A.elev - j.elevation) / 100)));
    h.time.forEach((t, i) => { const p = h.precipitation_previous_day1[i], T = h.temperature_2m_previous_day1[i], g = h.wind_gusts_10m_previous_day1[i], s = sum[t * 1000] ??= { p: [], T: [], g: [] }; if (p != null) s.p.push(p * up); if (T != null) s.T.push(T - 6.5 * (A.elev - j.elevation) / 1000); if (g != null) s.g.push(g); });
  }
  const mean = v => v.length ? v.reduce((x, y) => x + y) / v.length : null, t = Object.keys(sum).map(Number).sort((x, y) => x - y);
  fs.writeFileSync(`${out}/${id}-${k}.json`, JSON.stringify({ t, p: t.map(x => mean(sum[x].p)), T: t.map(x => mean(sum[x].T)), g: t.map(x => mean(sum[x].g)) })); console.log(id, k, t.length, 'mm', Math.round(t.reduce((x, y) => x + (mean(sum[y].p) ?? 0), 0)), 'gusts', t.filter(x => sum[x].g.length).length);
}
