// Hourly weather for one point, from a weather model corrected with the SNOTEL stations around it.
import { modelShare, snowShare } from './phase.mjs';
// raw: { t [ms], ta [C at elev], td [C], p [mm], sn [mm of p that fell as snow, if known], sw [W/m2], cc [%], vw [m/s], dw, elev [m] of the weather's own ground }
// stations: [{ km, elev [m], more [times the snow and rain, for a gauge map that catches too little], days: { 'YYYY-MM-DD': { fall, water [in, running totals], avg [F] } } }]
const DAY = 864e5, H = 36e5, day = (t, tz) => new Date(t + tz * H).toISOString().slice(0, 10);
// overcast is how much heat an overcast sky gives off, against a perfect emitter. sky() in weather.mjs says which to use where.
export const DEFAULT = { overcast: .976, lapse: 5, grad: 0.04, tfix: 1, wind: 1, max: 4, cloud: 1, sw: 1 };
// A total is read at the end of its day, so a day's snow is that day's total less the day before's.
const before = d => new Date(Date.parse(d) - DAY).toISOString().slice(0, 10);
const es = t => 6.1078 * Math.exp(17.08 * t / (234.2 + t));
export function forcing(raw, stations, elev, tz = -7, o = {}) {
  o = { ...DEFAULT, ...o };
  const n = raw.t.length, dz = (elev - raw.elev) / 1000, ta = raw.ta.map(x => x - o.lapse * dz), td = raw.td.map((x, i) => Math.min(ta[i], x - o.lapse * .8 * dz));
  const by = new Map(); raw.t.forEach((t, i) => { const d = day(t, tz); by.has(d) ? by.get(d).push(i) : by.set(d, [i]); });
  const near = stations.map(s => ({ ...s, w: 1 / ((s.km + 1) ** 1 * (1 + Math.abs(s.elev - elev) / 300)) })).sort((a, b) => b.w - a.w).slice(0, o.max);
  const psum = new Array(n).fill(0); let late = [], used = 0, filled = 0, fix = 0; const fixes = {};
  for (const [d, ix] of by) {
    let P = 0, W = 0, T = 0, V = 0;
    const own = ix.reduce((a, i) => a + ta[i], 0) / ix.length;
    for (const s of near) {
      const b = s.days[d], a = s.days[before(d)]; if (!b) continue;
      if (a?.fall != null && b.fall != null) {
        const c = (b.avg - 32) / 1.8, f = b.fall - a.fall, g = a.water != null && b.water != null ? b.water - a.water : 0, x = Math.max(0, f, c < 1 || b.avg == null ? g : 0);
        if (x < 8) { P += s.w * x * 25.4 * (s.more ?? 1) * Math.exp(o.grad * (elev - s.elev) / 100); W += s.w; }
      }
      const c = (b.avg - 32) / 1.8; if (b.avg != null && c > -45 && c < 25) { T += s.w * (c - o.lapse * (elev - s.elev) / 1000 - own); V += s.w; }
    }
    if (V && ix.length > 20) fixes[d] = Math.max(-8, Math.min(8, T / V));
    const m = ix.reduce((a, i) => a + raw.p[i], 0);
    if (!W) { filled++; for (const i of ix) psum[i] = raw.p[i]; continue; }
    // The day's measured snow falls in the hours the weather model has as wet, and a little in other damp ones. A pillow or
    // gauge often reports it late or drifts on a sunny day, so snow measured on a dry day waits for wet hours, 3 days at most.
    used++; late = [...late, P / W].slice(-4);
    const share = ix.map(i => raw.p[i] + (es(raw.td[i]) / es(raw.ta[i]) > .85 ? .1 : 0)), all = share.reduce((a, b) => a + b, 0);
    if (all < .3) continue;
    const pool = late.reduce((a, b) => a + b, 0); ix.forEach((i, k) => { psum[i] = pool * share[k] / all; }); late = [];
  }
  for (const [d, ix] of by) { const f = (fixes[d] ?? 0) * o.tfix; for (const i of ix) { ta[i] += f; td[i] = Math.min(ta[i], td[i] + f); } }
  // How much of each day's storm fell as rain, from phase.mjs. The rain goes in the hours the weather model has as least snowy and
  // warmest, so a storm that starts wet and ends cold gets its crust. ph is the share of an hour's water that is rain.
  let ph = null;
  if (raw.sn) {
    ph = new Array(n).fill(0); const above = elev - raw.elev;
    for (const ix of by.values()) {
      let w = 0, T = 0, all = 0, white = 0, tot = 0; for (const i of ix) { const k = raw.p[i] + .002; w += k; T += k * raw.ta[i]; all += raw.p[i]; white += raw.sn[i]; tot += psum[i]; }
      if (!tot) continue;
      const temp = T / w - 6.5 * above / 1000; let rain = (1 - snowShare(temp, modelShare(all, white, temp), above)) * tot;
      const wet = ix.filter(i => psum[i] > 0).map(i => [i, (raw.p[i] ? 1 - raw.sn[i] / raw.p[i] : .5) * 10 + ta[i]]).sort((a, b) => b[1] - a[1]);
      for (const [i] of wet) { const x = Math.min(psum[i], rain); ph[i] = x / psum[i]; rain -= x; if (rain <= 1e-6) break; }
    }
  }
  const rh = ta.map((t, i) => Math.max(.05, Math.min(1, es(td[i]) / es(t))));
  const ilwr = ta.map((t, i) => { const T = t + 273.15, c = Math.min(1, raw.cc[i] / 100 * o.cloud), e = rh[i] * es(t), clear = 0.23 + 0.484 * (e * 100 / T) ** (1 / 8); return ((clear * (1 - c * c) + o.overcast * c * c)) * 5.67e-8 * T ** 4; });
  return { t: raw.t, ta, rh, vw: raw.vw.map(x => x * o.wind), dw: raw.dw, iswr: raw.sw.map(x => Math.max(0, x * o.sw)), ilwr, psum, ph, used, filled };
}
