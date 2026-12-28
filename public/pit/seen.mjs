// What a skier adds about a slope they know: one entry for each aspect, or for flat ground. It is shown beside the model and never
// changes what the model says. Depths are in cm, from the snow surface down. Every field but `on` can be missing.
// { v: 1, sides: { N: { on: '2026-12-28', depth, layers: [{ at, kind, test }], wind: 'loaded' | 'scoured', signs: ['avalanche'], note } } }
import { KINDS } from './layers.mjs';
export const SIDES = ['flat', 'N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], MOST = 4, FRESH = 2; // layers for each aspect, and days a depth stays true enough to draw
export const SIGNS = { avalanche: 'a recent avalanche', cracking: 'cracks shooting through the snow', whumpf: 'whumpfing, the snow collapsing with a thump' };
export const WIND = { loaded: 'Wind has added snow here', scoured: 'Wind has stripped snow here' };
const DAY = 864e5, plain = v => v && typeof v === 'object' && !Array.isArray(v) ? v : {}, has = (o, k) => Object.hasOwn(o, k);
const cm = v => typeof v === 'number' && v > 0 && v <= 1500 ? Math.round(v * 10) / 10 : undefined, text = (v, n) => typeof v === 'string' ? v.trim().slice(0, n) || undefined : undefined;
const date = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v)) ? v : undefined;
const small = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== undefined && !(Array.isArray(v) && !v.length)));
// Anything from storage, an account or a link, with whatever is damaged or unknown left out.
export function clean(x) {
  const from = plain(plain(x).sides), sides = {};
  for (const k of SIDES) {
    const a = plain(from[k]), on = date(a.on); if (!on) continue;
    const e = small({ on, depth: cm(a.depth), wind: typeof a.wind === 'string' && has(WIND, a.wind) ? a.wind : undefined, note: text(a.note, 300),
      signs: Array.isArray(a.signs) ? Object.keys(SIGNS).filter(s => a.signs.includes(s)) : undefined,
      layers: Array.isArray(a.layers) ? a.layers.map(plain).filter(l => cm(l.at)).slice(0, MOST).map(l => small({ at: cm(l.at), kind: typeof l.kind === 'string' && has(KINDS, l.kind) ? l.kind : undefined, test: text(l.test, 40) })).sort((p, q) => p.at - q.at) : undefined });
    if (Object.keys(e).length > 1) sides[k] = e;
  }
  return { v: 1, sides };
}
// The day where the reader is, and how many days before the report something was seen.
export const today = (t = Date.now()) => { const d = new Date(t); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const daysOld = (on, t) => Math.round((Date.parse(today(t)) - Date.parse(on)) / DAY);
// Kept on this device for each point, so it is still there after a reload. The points changed longest ago go first.
const KEY = 'snowpack-seen', POINTS = 40;
const all = () => { try { return plain(JSON.parse(localStorage.getItem(KEY))); } catch { return {}; } };
export const recall = point => { const a = all(); return clean(has(a, point) ? a[point] : null); };
export function keep(point, seen) {
  const a = all(), c = clean(seen); delete a[point]; if (Object.keys(c.sides).length) a[point] = { ...c, t: Date.now() };
  const list = Object.entries(a).sort((p, q) => (q[1]?.t || 0) - (p[1]?.t || 0)).slice(0, POINTS);
  try { localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(list))); return true; } catch { return false; }
}
