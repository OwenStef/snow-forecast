// Old snow surfaces that later storms buried, in the order they most likely matter. It needs only daily snow, rain and temperature,
// so it works from any weather source. The order was learned from the weak layers observers marked in real pits: fit WEIGHTS
// again after changing anything here, because each one belongs to one number below.
const DAY = 864e5, L = x => Math.log1p(Math.max(0, x)), density = days => .09 + .24 * (1 - Math.exp(-days / 24)); // of water, as snow settles
// Days from hourly weather out of forcing.mjs: p snow and rain [cm of water], t mean, hi, lo [C]. tz is hours from UTC.
export function daily(w, tz) {
  const by = new Map(), out = { day: [], p: [], rain: [], t: [], hi: [], lo: [] };
  w.t.forEach((t, i) => { const d = Math.floor((t + tz * 36e5) / DAY); by.has(d) ? by.get(d).push(i) : by.set(d, [i]); });
  for (const [d, ix] of by) {
    if (ix.length < 12) continue;
    const a = ix.map(i => w.ta[i]), mean = a.reduce((x, y) => x + y) / a.length; let snow = 0, rain = 0;
    for (const i of ix) { const wet = w.ph ? w.ph[i] : +(w.ta[i] > 1.2); snow += w.psum[i] * (1 - wet) / 10; rain += w.psum[i] * wet / 10; }
    out.day.push(d * DAY); out.p.push(snow); out.rain.push(rain); out.t.push(mean); out.hi.push(Math.max(...a)); out.lo.push(Math.min(...a));
  }
  return out;
}
// Every old surface under a day of new snow, with the numbers the order is made from. H is the snow depth [cm].
export function surfaces({ p, rain, t, hi, lo }, H) {
  const n = p.length, lay = new Array(n).fill(0), deep = new Array(n).fill(0);
  for (let d = 0; d < n; d++) { // each day's snow, less what melts off the top on warm days, and the depth it adds up to
    lay[d] = p[d];
    let melt = Math.max(0, t[d]) * .12; for (let k = d; k >= 0 && melt > 0; k--) { const x = Math.min(lay[k], melt); lay[k] -= x; melt -= x; }
    for (let k = 0; k <= d; k++) deep[d] += lay[k] / density(d - k + .5);
  }
  const h = lay.map((x, k) => x / density(n - k - .5)), all = h.reduce((a, b) => a + b, 0); if (all < 15) return [];
  const over = new Array(n + 1).fill(0), load = new Array(n + 1).fill(0); for (let k = n - 1; k >= 0; k--) { over[k] = over[k + 1] + h[k]; load[k] = load[k + 1] + lay[k]; }
  const snowy = lay.map((x, k) => x >= .25 ? k : -1).filter(k => k >= 0), out = [], size = Math.log(H / 100);
  for (let i = 1; i < snowy.length; i++) {
    const k = snowy[i], from = Math.min(snowy[i - 1] + 1, k - 1), dry = k - snowy[i - 1] - 1, z = over[k] / all; if (z * H < 8) continue;
    let warm = 0, cold = 0, low = 99, swing = 0, bitter = 0, wet = 0, after = 0;
    for (let d = from; d < k; d++) { warm += Math.max(0, hi[d]); cold += Math.max(0, -t[d]); low = Math.min(low, lo[d]); swing += (hi[d] - lo[d]) / (k - from); bitter += lo[d] < -15; }
    for (let d = Math.max(0, k - 4); d <= k; d++) wet += rain[d];
    for (let d = k; d < n; d++) after += t[d] / (n - k);
    const under = Math.max(5, deep[k - 1]), storm = lay[k] + (lay[k + 1] ?? 0) + (lay[k + 2] ?? 0), thaw = Math.max(hi[k - 1], hi[k], 0);
    out.push({ k, dry, ago: n - k, z, x: [L(dry), +(dry >= 4), L(cold / 10), L(cold / under), L(warm / 5), low / 10, swing / 10, Math.log(under / 100), L(load[k]), L(load[k]) ** 2, L(storm), z, z * z, Math.abs(z - .5), +(z > .85), size * z,
      L(z * H / 20), L(n - k), L(dry) * L(storm), L(dry) * z, L(cold / under) * z, thaw / 10, L(wet), L(bitter), after / 10, L(lay[k]), size * L(dry), size * L(load[k]), (k - 60) / 60] });
  }
  for (const i of [0, 3, 10]) { const most = Math.max(...out.map(s => s.x[i])); for (const s of out) s.x.push(s.x[i] - most); } // against the season's longest, coldest and biggest
  return out;
}
// The weather an old surface sat in before day k buried it, over its dry days or at least the day before: mean, low and high [C], rain [cm].
export function before({ rain, t, hi, lo }, k, dry) {
  const from = Math.max(0, k - Math.max(1, Math.round(dry))), sum = v => v.reduce((a, b) => a + b, 0);
  return { mean: sum(t.slice(from, k)) / (k - from), low: Math.min(...lo.slice(from, k)), high: Math.max(...hi.slice(from, k)), rain: sum(rain.slice(from, k + 1)) };
}
export const rank = list => list.map(s => ({ ...s, score: s.x.reduce((a, v, i) => a + v * WEIGHTS[i], 0) })).sort((a, b) => b.score - a.score);
export const WEIGHTS = [-0.01545, 0.3111, 0.6361, 0.06671, -0.05669, 0.7867, 0.7662, -1.215, -1.255, -0.1409, -0.3117, 2.697, -6.192, 0.9988, -1.581, 0.3883, 3.324, 0.4481, 0.1245, -0.04993, -0.2268, -0.2182, -0.2667, 0.3166, -0.5556, 1.06, -0.1098, -1.764, -0.2365, -0.01406, 0.03355, -0.299];
