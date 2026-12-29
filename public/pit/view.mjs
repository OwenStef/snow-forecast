// A snowpack report: what the model said at one point on one day, as plain data that can be drawn again later without running it.
// make() builds one, side() draws one aspect of it and sides() the row of aspects. Depths are in cm and times in ms.
// { v: 1, made, t, at: { lat, lon, elev, slope, faces }, angle, side, place, map, stations, problems, sides: { N: { depth, layers, weak } }, seen }
import { layers, weak, stretch, deeper, KINDS, HARD } from './layers.mjs';
import { SIGNS, WIND, FRESH, daysOld } from './seen.mjs';
export const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
export const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], NAMES = { N: 'North', NE: 'Northeast', E: 'East', SE: 'Southeast', S: 'South', SW: 'Southwest', W: 'West', NW: 'Northwest', flat: 'Flat ground' };
export let CM = false; try { const u = localStorage.getItem('storm-units'); CM = u ? /cm|metric/i.test(u) : !/^en-US/i.test(navigator.language); } catch {}
export const deep = cm => CM ? `${Math.round(cm)} cm` : `${Math.round(cm / 2.54)}″`, high = m => CM ? `${Math.round(m)} m` : `${(Math.round(m * 3.28084 / 10) * 10).toLocaleString('en-US')} ft`, far = k => CM ? `${Math.round(k)} km` : (n => `${n} mile${n === 1 ? '' : 's'}`)(Math.max(1, Math.round(k / 1.609)));
export const md = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const day = on => md(on + 'T12:00');

const round = (v, n) => v == null || !Number.isFinite(v) ? undefined : Math.round(v * 10 ** n) / 10 ** n, tidy = l => ({ top: round(l.top, 1), bottom: round(l.bottom, 1), kind: l.kind, hard: round(l.hard, 2), size: round(l.size, 2), age: round(l.age, 2), oldest: round(l.oldest, 2) });
// P = the last profile of each side, after observe(), for all sides or only some. info = { lat, lon, elev, slope, faces, angle, side, place, map, stations, days, tz, seen }.
export function make(P, info) {
  const sides = {};
  for (const [k, p] of Object.entries(P)) {
    const raw = layers(p), by = stretch(raw.at(-1)?.bottom ?? 0), L = deeper(raw, by);
    sides[k] = { depth: round(L.at(-1)?.bottom ?? 0, 1), layers: L.map(tidy), weak: deeper(weak(p, info.days, info.tz, raw), by).map(l => ({ ...tidy(l), at: round(l.at, 1), dry: round(l.dry, 1), buried: l.buried, air: l.air && Object.fromEntries(Object.entries(l.air).map(([k, v]) => [k, round(v, 1)])) })) };
  }
  const m = info.map;
  return { v: 1, made: Date.now(), t: Object.values(P)[0].t, at: { lat: info.lat, lon: info.lon, elev: info.elev, slope: info.slope, faces: info.faces }, angle: info.angle, side: info.side, place: info.place, map: m ? { name: m.name, credit: m.credit, link: m.link, read: m.read } : null, stations: (info.stations ?? []).map(({ name, elev, km }) => ({ name, elev, km: round(km, 1) })), problems: info.problems ?? null, sides, seen: info.seen ?? { v: 1, sides: {} } };
}

const strip = (L, most) => { const H = L.at(-1)?.bottom ?? 0; return `<svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true">${L.map(l => `<rect x="0" width="20" y="${100 - (H - l.top) / most * 100}" height="${Math.max(.4, (l.bottom - l.top) / most * 100 + .1)}" fill="${KINDS[l.kind][2]}"/>`).join('')}</svg>`; };
// Under the forecasters' own words, never in place of them: the model takes nothing from these, and they win when the two differ.
export const problems = r => { const p = r.problems; return !p?.list?.length ? '' : `<h2>What the forecasters said here on ${md(r.made)}</h2><p>These come from ${E(p.center)}, whose people dig real pits. Go by them wherever the model shows something else.</p><ol>${p.list.map(x => `<li><b>${E(x.name)}</b>${x.likely ? `, ${E(x.likely)}` : ''}. <span class="s">${x.where.map(([band, on]) => `${E(band)}: ${on.length === 8 ? 'all aspects' : on.map(E).join(', ')}`).join('. ') || 'Where is not listed'}.</span></li>`).join('')}</ol>${/^https?:/.test(p.link ?? '') ? `<p><a href="${E(p.link)}">Read the full forecast</a></p>` : ''}`; };
export const sides = r => { const most = Math.max(1, ...Object.values(r.sides).map(s => s.depth)); return `<div class="sides">${SIDES.filter(k => r.sides[k]).map(k => `<button data-side="${k}" aria-label="${NAMES[k]}${r.seen?.sides[k] ? ', with what you added' : ''}">${k}${r.seen?.sides[k] ? '<u></u>' : ''}${strip(r.sides[k].layers, most)}</button>`).join('')}</div>`; };
const SHORT = { N: 'new snow', R: 'rounds', X: 'facets', F: 'facets', D: 'depth hoar', S: 'surface hoar', C: 'crust or ice', M: 'wet grains' };
// The usual pit drawing: depth down the side, and a bar for each layer that is longer the harder the snow is. mine = layers the skier
// found, drawn as dashed lines with their own labels.
function drawing(L, W, mine) {
  const H = L.at(-1).bottom, X = 44, w = 250, top = 24, h = 420, y = d => top + d / H * h, len = v => 18 + Math.min(6, v) / 6 * (w - 18), every = [5, 10, 20, 25, 50, 100].find(s => H / (CM ? 1 : 2.54) / s <= 9), unit = CM ? 1 : 2.54;
  let s = '';
  for (const l of L) { const a = y(l.top), b = Math.max(a + 1.2, y(l.bottom)); s += `<rect x="${X}" y="${a.toFixed(1)}" width="${len(l.hard).toFixed(1)}" height="${(b - a).toFixed(1)}" fill="${KINDS[l.kind][2]}"${b - a > 5 ? ' stroke="var(--bg)" stroke-width=".7"' : ''}/>`; }
  for (let d = 0; d * unit < H; d += every) s += `<text class="soft" x="${X - 6}" y="${y(d * unit) + 4}" text-anchor="end">${d}${CM ? '' : '″'}</text><path d="M${X - 4} ${y(d * unit)}h4" stroke="var(--soft)"/>`;
  ['F', '4F', '1F', 'P', 'K'].forEach((n, i) => { s += `<text class="soft" x="${X + len(i + 1)}" y="14" text-anchor="middle">${n}</text><path d="M${X + len(i + 1)} ${top}V${top + h}" stroke="var(--line)" stroke-dasharray="2 4"/>`; });
  const marks = [...W.map(l => ({ at: l.at, x: X + len(l.hard) + 3, say: KINDS[l.kind][0].toLowerCase() })), ...mine.map(l => ({ at: l.at, own: true, say: SHORT[l.kind] ?? 'a layer' }))].sort((a, b) => a.at - b.at);
  // Labels keep apart, and move up together when they would run past the ground.
  let last = -99; for (const m of marks) last = m.t = Math.max(y(Math.min(m.at, H)), last + 17); for (let i = marks.length - 1, most = top + h; i >= 0; i--, most -= 17) marks[i].t = Math.min(marks[i].t, most);
  for (const m of marks) { const a = y(Math.min(m.at, H)); s += m.own ? `<path d="M${X} ${a}H${X + w}L${X + w + 8} ${m.t}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="6 4" fill="none"/><text class="own" x="${X + w + 12}" y="${m.t + 4}">You: ${deep(m.at)}, ${m.say}</text>` : `<path d="M${m.x} ${a}L${X + w + 8} ${m.t}" stroke="var(--ink)" fill="none"/><text x="${X + w + 12}" y="${m.t + 4}">${deep(m.at)}, ${m.say}</text>`; }
  return `<svg viewBox="0 0 440 ${top + h + 26}" role="img" aria-label="Modeled layers from the snow surface to the ground${mine.length ? ', with the layers you added as dashed lines' : ''}"><path d="M${X} ${top}V${top + h}H${X + w}" stroke="var(--soft)" fill="none"/>${s}<text class="soft" x="${X}" y="${top + h + 18}">Ground. Longer bars are harder snow.</text></svg>`;
}
const PLAIN = { N: 'new or recent snow', R: 'rounded grains', X: 'facets that are rounding', F: 'facets (sugary snow)', D: 'depth hoar', S: 'buried surface hoar', C: 'a crust or ice', M: 'wet or melted grains' };
const HARDS = l => HARD[Math.min(5, Math.max(0, Math.round(l.hard) - 1))].toLowerCase();
const and = a => a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;

// What the skier added, beside the model and labeled as theirs. It says where the two differ, and never that a slope is fine.
export function added(r, k) {
  const e = r.seen?.sides[k], S = r.sides[k]; if (!e) return '';
  const old = daysOld(e.on, r.made), H = S.depth, out = [];
  if (e.signs) out.push(`<li class="bad"><b>You saw ${and(e.signs.map(s => SIGNS[s]))}.</b> ${e.signs.length > 1 ? 'These are signs' : 'This is a sign'} of unstable snow, whatever the model shows.</li>`);
  if (e.wind) out.push(`<li><b>${WIND[e.wind]}.</b> The model leaves wind out, so weak layers here can be ${e.wind === 'loaded' ? 'much deeper than it shows, under a heavier slab' : 'closer to the surface than it shows'}.</li>`);
  if (e.depth) { const d = H - e.depth; out.push(`<li><b>Snow depth: ${deep(e.depth)}.</b> The model has ${deep(H)}${Math.abs(d) < Math.max(5, .1 * e.depth) ? ', about the same' : `, ${deep(Math.abs(d))} ${d > 0 ? "more" : "less"}. Its layer depths may be off here too`}.</li>`); }
  for (const l of e.layers ?? []) out.push(`<li><b>${deep(l.at)} down: ${l.kind ? KINDS[l.kind][0].toLowerCase() : 'a weak layer'}.</b> ${l.test ? `Test: ${E(l.test)}. ` : ''}<span class="s">${old > FRESH ? '' : S.weak.some(w => Math.abs(w.at - l.at) <= Math.max(10, .1 * H)) ? 'The model lists a weak layer close to this depth.' : 'The model lists no weak layer near this depth. Go by what you found.'}</span></li>`);
  if (e.note) out.push(`<li class="note">${E(e.note)}</li>`);
  return `<div class="mine"><h3>What you added, ${day(e.on)}</h3>${old > FRESH ? `<p class="s">That was ${old} days before this was made. Snow since then can have buried these layers deeper, so they are not in the drawing.</p>` : ''}<ul>${out.join('')}</ul></div>`;
}
// When a weak layer was buried and the weather it sat in before that. These are facts from the weather, not a cause: on layers that observers
// dated, cold came before facets more often than before crusts, but the difference is modest. Older saved reports have no air.
const degrees = c => `${String(Math.round(CM ? c : c * 1.8 + 32)).replace('-', '−')}°${CM ? 'C' : 'F'}`;
const story = ({ dry, buried, air: a }) => `buried about ${md(buried + 432e5)}, ${dry >= 1.5 ? `after ${Math.round(dry)}${a?.mean < -5 ? ' cold' : ''} days with little or no snow` : 'between storms'}${a ? `, ${degrees(a.low)} to ${degrees(a.high)}` : ''}${a?.rain >= .2 ? ', with some rain' : ''}`;
const fell = (l, t) => { const a = l.age, b = l.oldest ?? a; if (a == null) return ''; const x = md(t - b * 864e5), y = md(t - a * 864e5); return x === y ? `fell about ${x}` : `fell ${x} to ${y}`; };
export function side(r, k, form = '') {
  const { layers: L, weak: W, depth: H } = r.sides[k], e = r.seen?.sides[k], mine = e?.layers && daysOld(e.on, r.made) <= FRESH ? e.layers : [];
  if (H < 5) return `<h2>${NAMES[k]}</h2><p>The model has no snow here, or almost none.</p>${added(r, k)}${form}`;
  return `<h2>${NAMES[k]}${k === 'flat' ? '' : `, ${E(r.angle)}° slope`}: about ${deep(H)} of snow</h2>${k === 'flat' ? '' : `<p class="s">Depths are straight down. Measured square to a ${E(r.angle)}° slope, the same snow is about ${Math.round(100 * (1 - Math.cos(r.angle * Math.PI / 180)))}% less.</p>`}<div class="pair"><div class="pit">${drawing(L, W, mine)}<div class="key">${Object.entries(KINDS).filter(([c]) => L.some(l => l.kind === c)).map(([, v]) => `<span><i style="background:${v[2]}"></i>${v[0]}</span>`).join('')}</div></div>
      <div>${added(r, k)}${form}<h3>Most likely weak layers in the model</h3><p class="s">Old surfaces now under newer snow, the most likely first. It lists three because missing one is worse than naming one too many. Burial dates can be off by a few days, sometimes weeks.</p>${W.length ? `<ol>${W.map(l => `<li><b>${deep(l.at)} down:</b> ${story(l)}. <span class="s">The model has ${PLAIN[l.kind]} here, ${HARDS(l)} hard, grains about ${l.size.toFixed(1)} mm.</span></li>`).join('')}</ol>` : '<p>The model shows none here. That does not mean there are none.</p>'}
      <details><summary>Every modeled layer</summary><ol>${L.filter(l => l.bottom - l.top >= 1).map(l => `<li><b>${deep(l.top)} to ${deep(l.bottom)}</b> ${KINDS[l.kind][0]}, ${HARDS(l)}. <span class="s">${fell(l, r.t)}</span></li>`).join('')}</ol></details></div></div>`;
}
