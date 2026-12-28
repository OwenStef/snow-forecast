// What a modeled profile says, in a form people can read: classes of grains, joined layers, and the buried weak ones.
// profile = one entry of read() in model.mjs. Depths here are in cm from the snow surface.
import { surfaces, rank } from './surfaces.mjs';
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
// Old snow surfaces most likely to matter, in the order surfaces.mjs learned from real pits, each found in this profile by the age of
// the snow on top of it. days = daily() of the weather, tz = hours from UTC. We would rather list one too many than miss one.
// Each entry: { at [cm down], dry [days before], buried [ms], and the layer there }. The most likely first.
export function weak(p, days, tz, list = layers(p), most = 3) {
  const n = p?.h?.length ?? 0; if (n < 3 || !list.length) return [];
  const H = p.h[n - 1], near = Math.max(10, .1 * H), out = [];
  for (const s of rank(surfaces(days, H))) {
    const buried = days.day[s.k] - tz * 36e5, old = (p.t - buried) / 864e5; let i = n - 1; while (i >= 0 && p.age[i] < old) i--;
    const at = H - (i < 0 ? 0 : p.h[i]); if (at < 8 || at > H - 1 || out.some(o => Math.abs(o.at - at) <= 2 * near)) continue;
    out.push({ ...list.find(l => at < l.bottom) ?? list.at(-1), at, dry: s.dry, buried }); if (out.length === most) break;
  }
  return out;
}
