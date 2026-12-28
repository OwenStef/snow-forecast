// What a modeled profile says, in a form people can read: classes of grains, joined layers, and the buried weak ones.
// profile = one entry of read() in model.mjs. Depths here are in cm from the snow surface.
export const KINDS = {
  N: ['New snow', 'PP, DF', '#8fd16a'], R: ['Rounded grains', 'RG', '#f5b7c4'], X: ['Rounding facets', 'FCxr', '#cfe3ef'], F: ['Facets', 'FC', '#9cc8e8'],
  D: ['Depth hoar', 'DH', '#3f63d6'], S: ['Surface hoar', 'SH', '#d94fd3'], C: ['Crust or ice', 'MFcr, IF', '#e2483d'], M: ['Wet or melted grains', 'MF', '#f0a19a'],
};
export const HARD = ['Fist', 'Four finger', 'One finger', 'Pencil', 'Knife', 'Ice'];
// SNOWPACK names grains with three digits: the main form, the second form, and 2 at the end for a crust.
export function kind(code) { const a = Math.floor(code / 100); return a === 7 ? code % 10 === 2 ? 'C' : 'M' : { 1: 'N', 2: 'N', 3: 'R', 4: 'F', 5: 'D', 6: 'S', 8: 'C', 9: 'X' }[a] ?? 'N'; }
// Neighbors with the same grains and about the same hardness become one layer. Top layer first.
export function layers(p) {
  const out = [], n = p?.h?.length ?? 0; if (!n || !p.g || !p.hard) return out;
  const H = p.h[n - 1];
  for (let i = n - 1; i >= 0; i--) {
    const l = { top: H - p.h[i], bottom: H - (i ? p.h[i - 1] : 0), kind: p.kinds?.[i] ?? kind(p.g[i]), hard: Math.abs(p.hard[i]), size: p.gs[i], rho: p.rho[i], temp: p.T[i], age: p.age?.[i] }, t = out.at(-1);
    if (t && t.kind === l.kind && Math.abs(t.hard - l.hard) < .6) { const a = t.bottom - t.top, b = l.bottom - l.top; for (const k of ['hard', 'size', 'rho', 'temp']) t[k] = (t[k] * a + l[k] * b) / (a + b); t.bottom = l.bottom; t.oldest = l.age; }
    else out.push({ ...l, oldest: l.age });
  }
  return out;
}
// Old snow surfaces most likely to matter: where the longest dry spells ended under new snow, softer snow first. Dry spells are when
// facets, surface hoar and crusts form, and the next storm buries them. On pits it was not tuned on this found the layer
// observers marked as a concern as often as always naming the same two depths, and looking for soft facets did worse than that.
// Each entry: { at [cm down], dry [days], buried [days ago], and the layer there }. The clearest first.
export function weak(p, list = layers(p), most = 2) {
  const n = p?.h?.length ?? 0; if (n < 3 || !list.length) return [];
  const H = p.h[n - 1], top = p.h.map(x => H - x), hard = p.hard.slice(0, n).map(Math.abs), at = i => Math.min(n - 1, Math.max(0, i)), near = Math.max(10, .1 * H), found = [], out = [];
  for (let i = 0; i < n; i++) {
    let dry = 0, buried = 0, soft = 9; for (const k of [-1, 0, 1]) { const a = p.age[at(i - k)], b = p.age[at(i + 1 - k)]; if (a - b > dry) { dry = a - b; buried = b; } }
    for (let k = 0; k < n; k++) if (Math.abs(top[k] - top[i]) <= 5) soft = Math.min(soft, hard[k]);
    found.push({ i, dry, buried, score: Math.log1p(dry) - .6 * soft });
  }
  // Looked at in 100 steps from the top, so that thin layers count as little as they would in a pit.
  const steps = Array.from({ length: 100 }, (_, k) => { const d = (k + .5) / 100 * H; let i = n - 1; while (i > 0 && top[i - 1] <= d) i--; return { at: d, ...found[i] }; }).filter(s => s.at >= 8);
  while (out.length < most) {
    const s = steps.filter(s => out.every(o => Math.abs(o.at - s.at) > 2 * near)).reduce((a, b) => a && a.score >= b.score ? a : b, null); if (!s) break;
    out.push({ ...list.find(l => s.at <= l.bottom) ?? list.at(-1), at: s.at, dry: s.dry, buried: s.buried });
  }
  return out;
}
