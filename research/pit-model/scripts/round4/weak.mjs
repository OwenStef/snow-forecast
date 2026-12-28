// days: { p: snow and rain water [cm], t, hi, lo [C] }, one entry per day since October 1. Returns the old surfaces later snow buried.
export function surfaces(days, H, o = {}) {
  const { melt = .25, th = .25, warm = 1.5, base = .09, set = .24, tau = 18 } = o, { p, t, hi, lo } = days, n = p.length, lay = new Array(n).fill(0), deep = new Array(n).fill(0);
  const rho = a => base + set * (1 - Math.exp(-a / tau));
  for (let d = 0; d < n; d++) {
    if (t[d] < warm) lay[d] = p[d];
    let m = Math.max(0, t[d]) * melt; for (let k = d; k >= 0 && m > 0; k--) { const x = Math.min(lay[k], m); lay[k] -= x; m -= x; }
    let h = 0; for (let k = 0; k <= d; k++) h += lay[k] / rho(d - k + .5); deep[d] = h;
  }
  const h = lay.map((x, k) => x / rho(n - k - .5)), tot = h.reduce((a, b) => a + b, 0); if (tot < 15) return [];
  const out = []; let up = 0, wab = 0; const upTo = new Array(n + 1).fill(0), wTo = new Array(n + 1).fill(0);
  for (let k = n - 1; k >= 0; k--) { up += h[k]; wab += lay[k]; upTo[k] = up; wTo[k] = wab; }
  const L = x => Math.log1p(Math.max(0, x)), wet = lay.map((x, k) => x >= th ? k : -1).filter(k => k >= 0); let prev = wet[0] - 1;
  for (const k of wet) {
    const first = k === wet[0], a = first ? Math.max(0, k - 1) : prev + 1, dry = first ? 0 : k - prev - 1, from = k > a ? a : Math.max(0, k - 1), to = k > a ? k : k || 1, z = upTo[k] / tot;
    let w = 0, c = 0, low = 99, sw = 0, m = 0, rain = 0, vc = 0; for (let d = from; d < to; d++) { w += Math.max(0, hi[d]); c += Math.max(0, -t[d]); low = Math.min(low, lo[d]); sw += hi[d] - lo[d]; m++; vc += lo[d] < -15; } for (let d = Math.max(0, k - 4); d <= k; d++) if (t[d] > .5) rain += p[d];
    const un = Math.max(5, deep[Math.max(0, k - 1)]), nxt = (lay[k] + (lay[k + 1] ?? 0) + (lay[k + 2] ?? 0)); let after = 0, na = 0; for (let d = k; d < n; d++) { after += t[d]; na++; }
    const hd = Math.log(H / 100), day = Math.max(hi[Math.max(0, k - 1)], hi[k], 0);
    if (z * H >= 8 && !first) out.push({ day: k, back: n - k, dry, z, x: [L(dry), +(dry >= 4), L(c / 10), L(c / un), L(w / 5), low / 10, sw / m / 10, Math.log(un / 100), L(wTo[k]), L(wTo[k]) ** 2, L(nxt), z, z * z, Math.abs(z - .5), +(z > .85), hd * z, L(z * H / 20), L(n - k), L(dry) * L(nxt), L(dry) * z, L(c / un) * z, day / 10, L(rain), L(vc), after / na / 10, L(lay[k]), hd * L(dry), hd * L(wTo[k]), (k - 60) / 60] });
    prev = k;
  }
  for (const i of [0, 3, 10]) { const m = Math.max(...out.map(s => s.x[i])); for (const s of out) s.x.push(s.x[i] - m); }
  return out;
}
