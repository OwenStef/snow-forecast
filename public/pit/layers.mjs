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
const PERSISTENT = 'FDS';
// Buried weak layers: soft persistent grains with harder snow above them, the clearest first. Neighbors up to 2 cm apart
// join into one entry of at most 25 cm. Two are listed: on the tuning pits a longer list found more only by covering more of the snow.
export function weak(list, most = 2) {
  const found = list.flatMap((l, i) => {
    if (!i || !PERSISTENT.includes(l.kind) || l.top < 8 || l.hard > 2.6 && l.kind !== 'S') return [];
    const above = Math.max(...list.slice(Math.max(0, i - 3), i).map(x => x.hard));
    return [{ ...l, score: above - l.hard + .5 * Math.min(l.size, 3) + ({ S: 1.5, D: .5 }[l.kind] ?? 0) }];
  }).sort((a, b) => b.score - a.score), out = [];
  for (const l of found) {
    const t = out.find(x => l.top <= x.bottom + 2 && l.bottom >= x.top - 2 && Math.max(l.bottom, x.bottom) - Math.min(l.top, x.top) <= 25);
    if (!t) { out.push(l); continue; }
    t.top = Math.min(t.top, l.top); t.bottom = Math.max(t.bottom, l.bottom); t.age = Math.min(t.age, l.age); t.oldest = Math.max(t.oldest, l.oldest);
  }
  return out.slice(0, most);
}
