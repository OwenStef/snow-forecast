// What a modeled profile says, in a form people can read: classes of grains, joined layers, and the buried weak ones.
// profile = one entry of read() in model.mjs. Depths here are in cm from the snow surface.
import { surfaces, rank } from './surfaces.mjs';
import { near as around, chance } from './far.mjs';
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
// The model leaves thin snow too thin. This is how much to stretch it: up to a third, less as it gets deeper, and nothing from about
// 125 cm or below 10 cm. Learned from 1,488 pits and checked at 171 hand-measured surveys. Stretch layers() and weak() alike, last.
export const stretch = H => 1 + (Math.min(1.35, Math.max(1, Math.exp(.066 - .3 * Math.log(Math.max(H, 5) / 100)))) - 1) * Math.min(1, Math.max(0, (H - 10) / 20));
export const deeper = (list, by) => list.map(l => ({ ...l, top: l.top * by, bottom: l.bottom * by, ...(l.at == null ? {} : { at: l.at * by }) }));
// Old snow surfaces most likely to matter, in the order surfaces.mjs learned from real pits, each found in this profile by the age of
// the snow on top of it, and moved up a little where the snow model has soft snow or a long gap in age there. Each of the two finds
// weak layers about as well alone, and together they do slightly better. days = daily() of the weather, tz = hours from UTC. We would rather list one too many than miss one.
// Each entry: { at [cm down], dry [days before], buried [ms], and the layer there }. The most likely first.
export function weak(p, days, tz, list = layers(p), most = 3) {
  const n = p?.h?.length ?? 0; if (n < 3 || !list.length) return [];
  const H = p.h[n - 1], near = Math.max(10, .1 * H), hard = (p.own ?? p.hard).slice(0, n).map(Math.abs), age = i => p.age[Math.min(n - 1, Math.max(0, i))], out = [], found = rank(surfaces(days, H)).map(s => {
    const buried = days.day[s.k] - tz * 36e5, old = (p.t - buried) / 864e5; let i = n - 1; while (i >= 0 && p.age[i] < old) i--;
    const at = H - (i < 0 ? 0 : p.h[i]); let soft = 9; for (let k = 0; k < n; k++) if (Math.abs(H - p.h[k] - at) <= 5) soft = Math.min(soft, hard[k]);
    const gap = Math.max(0, ...[-1, 0, 1].map(k => age(i - k) - age(i + 1 - k)));
    return { at, dry: s.dry, buried, score: s.score + .3 * Math.log1p(gap) - .18 * soft };
  }).filter(s => s.at >= 8 && s.at <= H - 1).sort((a, b) => b.score - a.score);
  // Outside the lower 48 observe() says where the pit is, and each surface gets the chance learned there.
  if (p.far) { const c = found.map(s => chance(around(s.at, H, list, found, p.far))); found.forEach((s, i) => { s.score = c[i]; }); found.sort((a, b) => b.score - a.score); }
  // Neighboring surfaces count together, less the farther apart they are, because the snow between them is part of the same weak zone.
  else { const sum = found.map(s => found.reduce((a, o) => a + Math.exp(o.score - found[0].score) * Math.max(0, 1 - Math.abs(o.at - s.at) / (.75 * near)), 0));
  found.forEach((s, i) => { s.score = sum[i]; }); found.sort((a, b) => b.score - a.score); }
  // Well apart at first, so the picks are different layers. Closer ones fill the list when there are too few.
  for (const gap of [2 * near, near]) for (const s of found) if (out.length < most && out.every(o => Math.abs(o.at - s.at) > gap)) out.push({ ...list.find(l => s.at < l.bottom) ?? list.at(-1), ...s });
  return out;
}
