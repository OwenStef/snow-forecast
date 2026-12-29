// Lifts and runs over the shape of the mountain, for a ski area's page and the Runs layer of the big map.
// The runs come from public/runs/ID.json, which trails.mjs makes from OpenStreetMap. The mountain is drawn here from Mapterhorn's heights.
import { grounds, aspects, SIDES } from './pit/shade.mjs?v=2';
import { scene, CREDIT as TREES, CSS as SCENE } from './scene.mjs?v=1';
export const CREDIT = 'Runs and lifts: <a href="https://openskimap.org">OpenSkiMap</a>, <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Ground: <a href="https://mapterhorn.com/attribution">Mapterhorn</a>';
const E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), FT = 3.28084;
const files = {}, index = () => files[''] ??= json('runs/index.json').then(l => new Set(l)).catch(e => { delete files['']; throw e; });
const json = u => fetch(u + '?v=1').then(r => { if (!r.ok) throw Error(r.status); return r.json(); });
export const has = id => index().then(s => s.has(id));
export const load = id => files[id] ??= json(`runs/${id}.json`).catch(e => { delete files[id]; throw e; });
// Back from steps of 0.00001 degree to [lat, lon]
export const unpack = a => { const o = []; let y = 0, x = 0; for (let i = 0; i < a.length; i += 2) o.push([(y += a[i]) / 1e5, (x += a[i + 1]) / 1e5]); return o; };

// The colors on the signs differ: what is blue in the Alps is green in the US.
const GREEN = ['Green', '#1f8a4c'], BLUE = ['Blue', '#1c62d1'], RED = ['Red', '#d4342a'], BLACK = ['Black', '#151515'], TWO = ['Double black', '#151515'], OFF = ['Ungroomed route', '#c2650a'], NONE = ['No rating on the map', '#6d7885'];
const SIGNS = { north_america: { novice: GREEN, easy: GREEN, intermediate: BLUE, advanced: BLACK, expert: TWO, extreme: TWO, freeride: OFF }, europe: { novice: GREEN, easy: BLUE, intermediate: RED, advanced: BLACK, expert: BLACK, extreme: BLACK, freeride: OFF }, japan: { novice: GREEN, easy: GREEN, intermediate: RED, advanced: BLACK, expert: BLACK, extreme: BLACK, freeride: OFF } };
export const sign = r => (SIGNS[r.rules] ?? SIGNS.europe)[r.level] ?? NONE;
// Names in two scripts, such as Japanese and English, show the one in our letters
export const short = n => { const p = String(n).split(/\s*[,;/]\s+/), l = p.find(x => /[a-z]/i.test(x) && !/[^\u0000-\u024f\u2010-\u201f]/.test(x)) ?? p[0]; return l.length > 26 ? l.slice(0, 25).trimEnd() + '…' : l; };
const LIFT = { chair_lift: 'Chairlift', gondola: 'Gondola', cable_car: 'Tram', funicular: 'Funicular', 't-bar': 'T-bar', 'j-bar': 'J-bar', platter: 'Platter lift', rope_tow: 'Rope tow', magic_carpet: 'Moving carpet', mixed_lift: 'Chairs and gondolas', drag_lift: 'Surface lift', railway: 'Railway' };

// Light from the northwest, with a line every 200 feet or 50 m and a stronger one every fifth. tint(feet) adds a color: [r, g, b, 0 to 1], or null.
export function relief(at, m, n, { dark, metric, tint }) {
  const p = new ImageData(n, n), d = p.data, step = metric ? 50 : 200 / FT, H = new Float32Array((n + 1) * (n + 1)), w = n + 1, memo = new Map(), lines = m < 25; for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) H[y * w + x] = at(x, y);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const i = y * w + x, h = H[i], X = Math.max(1, x) + y * w, Y = Math.max(1, y) * w + x, gx = (H[X + 1] - H[X - 1]) / 2 / m, gy = (H[Y + w] - H[Y - w] || 0) / 2 / m, s = Math.max(0, (.72 + .68 * (gx + gy) * .7071) / Math.sqrt(1 + gx * gx + gy * gy)), k = (y * n + x) * 4;
    let v = dark ? 74 + 88 * Math.min(1.2, s) : 132 + 116 * Math.min(1.06, s), r = v, g = v + (dark ? 9 : 2), b = v + (dark ? 24 : 7);
    if (tint) { const f = Math.round(h * FT / 25); let c = memo.get(f); if (c === undefined) memo.set(f, c = tint(f * 25)); if (c) { const a = c[3], l = Math.min(1, (dark ? .4 + .5 * s : .45 + .62 * s)); r += (c[0] * l - r) * a; g += (c[1] * l - g) * a; b += (c[2] * l - b) * a; } }
    if (lines) { const q = Math.floor(h / step), e = Math.max(Math.floor(H[i + 1] / step), Math.floor(H[i + w] / step)), t = Math.min(Math.floor(H[i + 1] / step), Math.floor(H[i + w] / step)); if (e !== q || t !== q) { const five = Math.max(q, e) % 5 === 0, a = five ? .42 : .17, z = dark ? 28 : 60; r += (z - r) * a; g += (z - g) * a; b += (z - b) * a; } }
    d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
  }
  return p;
}

// What a tap on a run or a lift says
const words = q => { const o = { ...q, ft: v => q.ft(Math.round(v / 10) * 10) }, top = r => r.high == null ? '' : `<br>${r.low === r.high ? o.ft(r.high * FT) : `${o.ft(r.high * FT)} down to ${o.ft(r.low * FT)}`}`; return {
  say: r => `<b>${E(r.name ?? (r.ref ? 'Run ' + r.ref : 'Run without a name'))}</b><br>${[r.park ? 'Terrain park' : sign(r)[0], r.gladed ? 'glade' : ''].filter(Boolean).join(', ')}${top(r)}${r.way == null ? '' : `<br>Drops mostly to the ${SIDES[r.way][1].toLowerCase()}`}${o.fresh?.(r) ?? ''}`,
  tell: l => `<b>${E(l.name ?? (l.ref ? 'Lift ' + l.ref : 'Lift without a name'))}</b><br>${LIFT[l.type] ?? 'Lift'}${l.high == null ? '' : `<br>${o.ft(l.low * FT)} to ${o.ft(l.high * FT)}`}${o.hold?.(l) ?? ''}`,
}; };
const middle = p => p[p.length >> 1], long = p => { const a = p[0], b = p.at(-1); return Math.hypot(a[0] - b[0], a[1] - b[1]); };
const make = x => { const P = x.at.map(unpack), q = P.reduce((a, b) => b.length > a.length ? b : a); return { ...x, P, mid: q.length === 2 ? [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2] : middle(q), long: x.area ? .01 : long(q) }; };

// Lifts and runs on a Leaflet map. add(id) draws one ski area; quiet() fades the runs, and hold(chance) colors the lifts by name.
export function trails(L, map, o) {
  map.createPane('runs').style.zIndex = 420; map.createPane('names').style.zIndex = 430; map.getPane('names').style.pointerEvents = 'none';
  const draw = L.canvas({ pane: 'runs', padding: .4, tolerance: 9 }), group = L.layerGroup().addTo(map), names = L.layerGroup().addTo(map), done = new Map(); let faint = false, chance = null;
  const { say, tell } = words(o);
  const line = r => { const [, c] = sign(r), two = sign(r) === TWO, thick = faint ? 1.4 : 2.6; return { color: c, weight: r.area ? 1 : thick, opacity: faint ? .55 : .95, fillColor: c, fillOpacity: r.area ? faint ? .04 : .16 : 0, dashArray: sign(r) === OFF ? '5 5' : two && !r.area ? '10 3' : null }; };
  const steel = l => { const p = chance?.(l); return p == null ? { color: chance ? '#7d8894' : o.dark() ? '#f2f5f8' : '#2b3440', weight: 2, opacity: chance ? .6 : 1 } : { color: p >= 50 ? '#c22a1c' : p >= 17.5 ? '#e0861a' : '#2270cd', weight: 5, opacity: 1 }; };
  const place = () => { // names that would sit on another are left out
    names.clearLayers(); const z = map.getZoom(), b = map.getBounds(), put = []; if (z < 12) return;
    const all = [...done.values()].flatMap(d => [...d.lifts.filter(l => l.name && !/carpet/.test(l.type)).map(l => ({ n: short(l.name), at: l.mid, lift: 1, size: l.long })), ...z >= 15 ? d.runs.filter(r => r.name).map(r => ({ n: short(r.name), at: r.mid, c: sign(r)[1], size: r.long })) : []]).filter(x => b.contains(x.at)).sort((x, y) => (y.lift ?? 0) - (x.lift ?? 0) || y.size - x.size), seen = new Set;
    for (const x of all) { if (seen.has(x.n)) continue; const p = map.latLngToContainerPoint(x.at), w = x.n.length * (x.lift ? 6.6 : 5.9) + 8; if (put.some(q => Math.abs(q[0] - p.x) < (q[2] + w) / 2 && Math.abs(q[1] - p.y) < 15)) continue; put.push([p.x, p.y, w]); seen.add(x.n); L.marker(x.at, { pane: 'names', interactive: false, icon: L.divIcon({ className: 'tname' + (x.lift ? ' lift' : ''), html: `<span>${E(x.n)}</span>`, iconSize: [0, 0] }) }).addTo(names); }
  };
  map.on('moveend', place);
  const style = () => { for (const d of done.values()) { d.runs.forEach(r => r.shapes.forEach(s => s.setStyle(line(r)))); d.lifts.forEach(l => l.shapes.forEach(s => s.setStyle(steel(l)))); } };
  return {
    async add(id) {
      if (done.has(id)) return; const f = await load(id); if (done.has(id)) return;
      // The same run can belong to two of our ski areas
      const known = new Set([...done.values()].flatMap(d => [...d.runs, ...d.lifts].map(x => x.id)));
      const d = { runs: f.runs.filter(r => !known.has(r.id)).map(make).sort((a, b) => (b.area ?? 0) - (a.area ?? 0)), lifts: f.lifts.filter(r => !known.has(r.id)).map(make) }; done.set(id, d);
      const pop = { autoPanPadding: [12, 12], maxWidth: 240 };
      for (const r of d.runs) r.shapes = r.P.map(p => (r.area ? L.polygon : L.polyline)(p, { renderer: draw, pane: 'runs', ...line(r) }).bindPopup(() => say(r), pop).addTo(group));
      for (const l of d.lifts) l.shapes = l.P.flatMap(p => [L.polyline(p, { renderer: draw, pane: 'runs', ...steel(l) }), ...[p[0], p.at(-1)].map(q => L.circleMarker(q, { renderer: draw, pane: 'runs', ...steel(l), radius: 2.5, fill: true, fillOpacity: 1 }))].map(s => s.bindPopup(() => tell(l), pop).addTo(group)));
      place(); return d;
    },
    get bounds() { const P = [...done.values()].flatMap(d => [...d.runs, ...d.lifts].flatMap(x => x.P.flat())); return P.length ? L.latLngBounds(P) : null; },
    get lifts() { return [...done.values()].flatMap(d => d.lifts); }, get runs() { return [...done.values()].flatMap(d => d.runs); },
    quiet(on) { faint = on; style(); }, hold(f) { chance = f; style(); },
    remove() { map.off('moveend', place); group.remove(); names.remove(); draw.remove(); map.getPane('runs').remove(); map.getPane('names').remove(); delete map._panes.runs; delete map._panes.names; },
  };
}
export const key = runs => { const seen = new Map(runs.filter(r => !r.park).map(r => [sign(r)[0], sign(r)])); return `<div class="tkey">${[GREEN, BLUE, RED, BLACK, TWO, OFF, NONE].filter(s => seen.has(s[0])).map(s => `<span><i style="${s === TWO || s === OFF ? `background:repeating-linear-gradient(90deg,${s[1]} 0 7px,transparent 7px 10px)` : `background:${s[1]}`}"></i>${s[0]}</span>`).join('')}<span><i class="lf"></i>Lift</span></div>`; };

// Lift names on the map and in our lift records are not always written the same way.
const bare = s => String(s).toLowerCase().normalize('NFKD').replace(/[^a-z0-9 ]/g, '').replace(/\b(the|express|exp|quad|triple|double|lift|chair|chairlift|gondola|tram|high speed|six|sixpack|6|4|3|2)\b/g, ' ').replace(/\s+/g, ' ').trim();
const SAME = { 'Gold Coast Funitel': 'Funitel', 'Whiffletree SuperQuad': 'Whiffletree', 'Sugarloaf SuperQuad': 'SuperQuad', 'Aurora Peak Quad': 'Aurora Quad', 'Gondola Skyride': 'Mansfield Gondola', 'Summit Gondola': 'Gondola', 'Crystal Ridge Express': 'Crystal' };
export function match(list, lift) { if (!lift.name) return null; if (SAME[lift.name]) return list.find(([x]) => x === SAME[lift.name]) || null; const n = bare(lift.name); return n && list.find(([x]) => bare(x) === n) || null; }

export const CSS = SCENE + `.tmap [hidden]{display:none!important}.tmw{position:relative;container-type:inline-size}.tmb{display:flex;gap:8px;margin:10px 0}.tmb .pill[aria-expanded=true]{background:light-dark(#1a66c2,#7cbcf7);color:light-dark(#fff,#0a1524)}.tms{position:absolute;right:10px;top:10px;display:grid;border-radius:12px;overflow:hidden;box-shadow:0 1px 6px rgb(10 40 80/.3)}.tms button{width:44px;height:44px;font:600 24px/1 Barlow,system-ui,sans-serif;background:light-dark(rgb(255 255 255/.86),rgb(16 32 54/.86));color:var(--ink)}.tms button+button{border-top:1px solid light-dark(rgb(20 50 90/.15),rgb(255 255 255/.15))}.tpop{position:absolute;width:max-content;max-width:250px;padding:11px 15px;border-radius:14px;background:var(--bg);color:var(--ink);font-size:15px;line-height:1.4;box-shadow:0 3px 16px rgb(8 30 64/.35);pointer-events:none}.tpop b{font-size:17px}.tcr small{display:block;margin-top:4px;font-size:10.5px;opacity:.75}.tmap .tm{height:min(62vh,480px);min-height:340px;border-radius:18px;overflow:hidden;background:light-dark(#e3e7ec,#17212e);font:inherit;z-index:0}.tmv,.tdays{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:10px}.tdays{margin:10px 0 0}
.tmv button,.tdays button{flex:1 0 auto;min-height:44px;padding:0 11px;border-radius:12px;background:var(--fill);font-weight:600;font-size:15px;white-space:nowrap}.tmv button{padding:0 6px}.tmv [aria-pressed=true],.tdays [aria-pressed=true]{background:light-dark(#1a66c2,#7cbcf7);color:light-dark(#fff,#0a1524)}
.tkey{display:flex;flex-wrap:wrap;gap:5px 14px;margin-top:10px;font-size:14px}.tkey span{display:flex;align-items:center;gap:6px}.tkey i{width:22px;height:5px;border-radius:2px;box-shadow:0 0 0 1px light-dark(transparent,rgb(255 255 255/.45))}.tkey i.sq{height:13px;border-radius:3px}.tkey i.lf{height:2px;background:var(--ink)}
.tname{background:none;border:0}.tname span{position:absolute;transform:translate(-50%,-50%);white-space:nowrap;font:500 11.5px/1 Barlow,system-ui,sans-serif;color:light-dark(#16263a,#eef4fa);text-shadow:0 0 2px light-dark(#fff,#0a1524),0 0 3px light-dark(#fff,#0a1524),0 0 4px light-dark(#fff,#0a1524)}.tname.lift span{font-weight:700;font-size:12px}
.tsnow{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}.tsnow div{border-radius:12px;padding:8px 10px;font-size:14px}.tsnow b{display:block;font:700 24px/1.1 'Barlow Condensed',system-ui,sans-serif}.tmh{display:flex;align-items:center;gap:12px;margin-top:10px}.tmh b{flex:none;min-width:84px}.tmh input{flex:1;min-width:0;height:34px;accent-color:light-dark(#1a66c2,#7cbcf7)}
.tmap .s{margin-top:8px}.tmap .leaflet-popup-content{margin:12px 16px;font:15px/1.4 Barlow,system-ui,sans-serif;color:#0c2036}.tmap .leaflet-popup-content b{font-size:17px}.tmap .leaflet-bar a{width:40px;height:40px;line-height:40px}.tmap .leaflet-control-attribution{font-size:10px}`;
export function style() { if (!document.getElementById('tmcss')) { const s = document.createElement('style'); s.id = 'tmcss'; s.textContent = CSS; document.head.append(s); } }

const PALE = [214, 232, 250], DEEP = [22, 62, 160], RAIN = [47, 146, 110];
// The map on a ski area's page. o: id, metric, ft, inch, base, mid, summit, days = [[name, from, to]], total(from, to) = { base, mid, summit },
// hours, when(h), level(h), wet(h), first, holds = [[day name, [[lift, chance]]]], shut = the chance is of staying closed all day, mode, picked(mode), full()
export async function open(L, box, o) {
  style(); const f = await load(o.id); if (!box.isConnected) return; const dark = () => getComputedStyle(document.documentElement).colorScheme === 'dark' || (getComputedStyle(document.documentElement).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
  const MODES = [['view', 'Mountain'], ['runs', 'Flat'], ['snow', 'Snow'], ...o.hours.length ? [['line', 'Rain line']] : [], ['aspect', 'Aspect'], ...o.holds?.length ? [['lifts', o.shut ? 'Closed' : 'Holds']] : []]; let mode = MODES.some(m => m[0] === o.mode) ? o.mode : 'view', span = o.days[0], hour = o.first ?? o.hours[0], held = 0, side, lay = false, drawn;
  const coarse = matchMedia('(pointer:coarse)').matches, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  box.classList.add('tmap'); box.innerHTML = `<div class="tmw"><div class="scene"></div><div class="tm" hidden></div><div class="tms"><button data-near="1.5" aria-label="Zoom in">+</button><button data-near=".667" aria-label="Zoom out">−</button></div><div class="tpop" role="status" hidden></div></div><div class="tmb"><button class="pill" data-tlay aria-expanded="false">Layers</button><button class="pill" data-tfull>Full map</button></div><div class="tmv" role="group" aria-label="What the map shows" hidden>${MODES.map(([k, n]) => `<button data-tm="${k}">${n}</button>`).join('')}</div><div class="tmc"></div><p class="s tcr"></p>`;
  const el = box.querySelector('.tm'), card = box.querySelector('.tmc'), stage = box.querySelector('.scene'), pop = box.querySelector('.tpop'), touch = coarse; let m = null, t = null, ground = null, S = null, paint = null, gone = false;
  const lerp = v => { const t = span && o.total(span[1], span[2]), P = t && [[o.base, t.base], [o.mid, t.mid], [o.summit, t.summit]].filter(p => p[1] != null); if (!P?.length) return null; if (v <= P[0][0]) return P[0][1]; for (let i = 1; i < P.length; i++) if (v <= P[i][0]) return P[i - 1][1] + (P[i][1] - P[i - 1][1]) * (v - P[i - 1][0]) / (P[i][0] - P[i - 1][0]); return P.at(-1)[1]; };
  const tint = () => {
    if (mode === 'snow') { const a = lerp(o.base), b = lerp(o.summit), lo = Math.min(a, b), hi = Math.max(a, b); if (!(hi >= .05)) return null; return v => { const s = lerp(v), k = hi - lo < .05 ? .6 : .12 + .88 * (s - lo) / (hi - lo); return [...PALE.map((c, i) => c + (DEEP[i] - c) * k), .72]; }; }
    if (mode === 'line') { const l = o.level(hour); return l == null ? null : v => { const k = Math.max(0, Math.min(1, (l - v) / 500 + .5)); return k ? [...RAIN, .68 * k] : null; }; }
    return null;
  };
  const facts = { ft: o.ft, dark, fresh: r => { const a = r.low == null ? null : lerp(r.low * FT), b = r.high == null ? null : lerp(r.high * FT); return a == null || b == null ? '' : `<br>New snow ${span[3] ?? span[0]}: ${o.inch(a) === o.inch(b) ? o.inch(a) : `${o.inch(Math.min(a, b))} to ${o.inch(Math.max(a, b))}`}`; }, hold: l => { const c = mode === 'lifts' && match(o.holds[held][1], l); return c ? `<br>${Math.round(c[1])}% chance that it ${o.shut ? 'stays closed all day' : 'goes on hold'} on ${o.holds[held][0]}` : ''; } };
  const all = { runs: f.runs.map(make), lifts: f.lifts.map(make) }, { say, tell } = words(facts);
  // One finger scrolls the page and two move the map
  const flat = async () => {
    m = L.map(el, { zoomControl: false, dragging: !touch, scrollWheelZoom: false, minZoom: 10, maxZoom: 17, zoomSnap: .25, maxBoundsViscosity: 1 }); L.control.zoom({ position: 'topright' }).addTo(m); m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>').addAttribution(CREDIT);
    paint = tint(); ground = grounds(L, { minZoom: 9, maxZoom: 18 }, (at, px, n) => relief(at, px, n, { dark: dark(), metric: o.metric, tint: paint })).addTo(m);
    t = trails(L, m, facts);
    m.setView([o.lat, o.lon], 13); await t.add(o.id); const b = t.bounds; if (b && !gone) { m.fitBounds(b, { padding: [10, 10], animate: false }); m.setMaxBounds(b.pad(.6)); }
  };
  // The picture needs WebGL, the trees and the heights. Without them the flat map opens instead.
  const plain = () => { S?.close(); S = null; if (gone) return; MODES.shift(); box.querySelector('[data-tm=view]')?.remove(); if (mode === 'view') { mode = 'runs'; show(); } };
  const picture = () => scene(stage, { id: o.id, ...all, dark, color: r => sign(r)[1], two: r => sign(r) === TWO, name: l => short(l.name), lost: plain, tap: (x, lift, a, b) => { pop.hidden = !x; if (!x) return; pop.innerHTML = lift ? tell(x) : say(x); const w = stage.clientWidth, half = Math.min(w / 2 - 8, pop.offsetWidth / 2); pop.style.left = Math.max(half + 8, Math.min(w - half - 8, a)) + 'px'; const over = b > pop.offsetHeight + 24; pop.style.top = (over ? b - 14 : b + 14) + 'px'; pop.style.transform = `translate(-50%,${over ? '-100%' : '0'})`; } }).then(x => { if (gone) x?.close(); else S = x; }, plain);
  const again = () => ground.remove().addTo(m); // redraw() asks for tiles between two zooms here
  const chips = (list, on, k) => `<div class="tdays" role="group" aria-label="Days">${list.map((d, i) => `<button data-${k}="${i}" aria-pressed="${i === on}">${E(d[0])}</button>`).join('')}</div>`;
  let flatly; const show = async () => {
    const now = mode, solid = mode === 'view', b = box.querySelector('[data-tlay]'), row = box.querySelector('.tmv'); if (!solid) lay = true; row.hidden = !lay; b.setAttribute('aria-expanded', lay); pop.hidden = true;
    box.querySelectorAll('[data-tm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.tm === mode)); stage.hidden = box.querySelector('.tms').hidden = !solid; el.hidden = solid; box.querySelector('.tcr').innerHTML = `Volunteers draw these runs, so some are missing or out of date. The map does not show what is open today.${solid ? `<small>${CREDIT}. ${TREES}</small>` : ''}`;
    if (solid) { card.innerHTML = key(all.runs) + `<p class="s">${coarse ? 'Drag sideways to turn the mountain and pinch to zoom.' : 'Drag to turn the mountain.'} Tap a run or lift for more.</p>`; S ?? await (drawn ??= picture()); return; }
    if (!flatly) { flatly = flat(); await flatly; } else { await flatly; if (gone || now !== mode) return; paint = tint(); m.invalidateSize({ pan: false }); m.closePopup(); again(); } if (gone || now !== mode) return;
    side?.remove(); side = null; if (mode === 'aspect') side = aspects(L, { opacity: .55, maxZoom: 18, zIndex: 5 }).addTo(m); t.quiet(mode !== 'runs'); t.hold(mode === 'lifts' ? l => match(o.holds[held][1], l)?.[1] ?? null : null);
    if (mode === 'runs') card.innerHTML = key(t.runs) + `<p class="s">Pinch to zoom in on names. Tap a run for its heights, the side it faces and its new snow. Lines on the ground are ${o.metric ? '50 m' : '200 feet'} apart in height.</p>`;
    if (mode === 'snow') { const s = o.total(span[1], span[2]), none = !(Math.max(s.base ?? 0, s.summit ?? 0) >= .05); card.innerHTML = chips(o.days, o.days.indexOf(span), 'td') + `<div class="tsnow">${[['Base', 'base'], ['Middle', 'mid'], ['Top', 'summit']].map(([n, k]) => { const c = paint?.(o[k]); return `<div style="${c ? `background:rgb(${c.slice(0, 3).map(Math.round)});color:${c[0] + c[1] < 260 ? '#fff' : '#0c2036'}` : 'background:var(--fill)'}"><b>${o.inch(s[k])}</b>${n}, ${o.ft(o[k])}</div>`; }).join('')}</div><p class="s">${none ? 'No new snow in this forecast. ' : 'Darker blue is more new snow. '}The forecast is for three heights, and the map fills in between them by height alone. Wind can move much of it, so one side of a ridge can get far more.</p>`; }
    if (mode === 'line') card.innerHTML = `<div class="tmh"><b>${o.when(hour)}</b><input type="range" min="0" max="${o.hours.length - 1}" value="${o.hours.indexOf(hour)}" aria-label="Hour" aria-valuetext="${o.when(hour)}"></div><p class="s tl"></p>`, lineSay();
    if (mode === 'aspect') card.innerHTML = `<div class="tkey">${SIDES.map(([, n, c]) => `<span><i class="sq" style="background:${c};opacity:.75"></i>${n}</span>`).join('')}</div><p class="s">The way each slope faces. In sun, south and southwest sides soften and refreeze first, and north sides stay cold longest. The colors say nothing about how steep or safe a slope is.</p>`;
    if (mode === 'lifts') { const known = t.lifts.filter(l => match(o.holds[held][1], l)), miss = o.holds[held][1].filter(x => !t.lifts.some(l => match([x], l))).map(x => x[0]); card.innerHTML = chips(o.holds, held, 'tl') + `<div class="tkey">${[['#c22a1c', '50% or more'], ['#e0861a', '20 to 49%'], ['#2270cd', 'Under 20%'], ['#7d8894', 'Not tested']].map(([c, n]) => `<span><i style="background:${c}"></i>${n}</span>`).join('')}</div><p class="s">The chance that a lift ${o.shut ? 'stays closed all day' : 'goes on hold that day'}. ${known.length ? 'Tap a lift for its number. ' : ''}${miss.length ? `Not found on this map: ${miss.map(E).join(', ')}.` : ''}</p>`; }
  };
  const lineSay = () => { const l = o.level(hour), w = l == null ? 'No snow level for this hour.' : `Snow level ${o.ft(l)}. ${l <= o.base ? 'It is at or below the base, so anything that falls is snow on the whole mountain.' : l >= o.summit ? 'It is above the top, so anything that falls is rain on the whole mountain.' : 'Green ground is below it, where rain would fall.'}`; card.querySelector('.tl').textContent = w + (o.wet(hour) ? '' : ' Little or nothing falls at this hour.') + ` The line can be off by ${o.metric ? '100 m or more' : 'several hundred feet'}.`; };
  let wait; card.addEventListener('input', e => { hour = o.hours[+e.target.value]; card.querySelector('.tmh b').textContent = o.when(hour); e.target.setAttribute('aria-valuetext', o.when(hour)); lineSay(); clearTimeout(wait); wait = setTimeout(() => { paint = tint(); again(); }, 120); });
  box.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.tm) { mode = b.dataset.tm; o.picked?.(mode); show(); } if (b.dataset.td) { span = o.days[+b.dataset.td]; show(); } if (b.dataset.tl) { held = +b.dataset.tl; show(); } if ('tfull' in b.dataset) o.full(); if (b.dataset.near) S?.near(+b.dataset.near); if ('tlay' in b.dataset) { lay = !lay; if (!lay && mode !== 'view' && MODES[0][0] === 'view') { mode = 'view'; o.picked?.(mode); } show(); if (lay) box.querySelector('.tmv').scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' }); } });
  const size = new ResizeObserver(() => { if (m && !el.hidden) m.invalidateSize({ pan: false }); }); size.observe(el); show();
  return { close() { gone = true; size.disconnect(); clearTimeout(wait); S?.close(); m?.remove(); } };
}
