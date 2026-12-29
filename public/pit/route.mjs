// The route page: a line drawn on a map or read from a GPX file, the few points on or above it that path.mjs picks, and the snowpack modeled at each.
// People can remove, move and add points. route.html#saved/ID opens a saved one. It never colors or ranks a point, because the model can't say which one is safer.
import { toggle } from './shade.mjs';
import { stations, hourly, map as daily, gaugesFor, forcing, sky as heat } from './weather.mjs';
import { daily as days } from './surfaces.mjs';
import { observe } from './observer.mjs';
import { beyond } from './far.mjs';
import { wetter } from './local.mjs';
import { place, since, WHERE } from './places.mjs';
import { E, NAMES, CM, deep, make, side, problems } from './view.mjs';
import { recall } from './seen.mjs';
import { center } from './center.mjs';
import { SIDES, LONGEST, STEEP, ground, around, lie, walk, choose, longer, climb, length, apart } from './path.mjs';
import { find } from './saved.mjs';
import { saver } from './shelf.mjs';
const $ = id => document.getElementById(id), DRAFT = 'storm-route', MOST = 8, ASIDE = 2;
const tall = m => CM ? Math.round(m / 10) * 10 : Math.round(m * 3.28084 / 50) * 50, high = m => tall(m).toLocaleString('en-US') + (CM ? ' m' : ' ft'), far = km => CM ? `${km.toFixed(1)} km` : `${(km / 1.609344).toFixed(1)} mi`;
const step = (text, n) => { $('wait').hidden = false; $('bar').hidden = n == null; $('step').textContent = text; if (n != null) $('bar').value = n; };

// --- The line and the map
let line = [], route = null, L, m, drawn, pins, busy = false;
try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (Array.isArray(d) && d.every(p => p.length === 2 && p.every(Number.isFinite))) line = d; } catch {}
const canada = () => { const c = m.getCenter(); return c.lat > 49 && c.lng > -141 && c.lng < -52 && !(c.lat > 54.6 && c.lat < 60 && c.lng < -130); };
async function chart() {
  try { await new Promise((ok, no) => { const c = document.createElement('link'), j = document.createElement('script'); let n = 0; c.rel = 'stylesheet'; c.href = '../leaflet.css'; j.src = '../leaflet.js'; c.onload = j.onload = () => ++n === 2 && ok(); c.onerror = j.onerror = no; document.head.append(c, j); }); }
  catch { $('map').hidden = true; if (!route) $('hint').textContent = 'The map did not load. Check your connection and open this page again.'; return; }
  L = window.L; m = L.map('map', { minZoom: 4, maxZoom: 16 }); m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  const us = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', { className: 'topo', attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS The National Map</a>' });
  const north = L.tileLayer('https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}', { className: 'topo', attribution: '<a href="https://open.canada.ca/en/open-government-licence-canada">Natural Resources Canada</a>' });
  const relief = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}', { maxNativeZoom: 8, attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS</a>' }); // everywhere else
  const under = () => { const c = m.getCenter(), on = canada() ? north : c.lng > -52 || c.lat < 15 ? relief : us; for (const x of [north, us, relief]) if (x !== on) x.remove(); on.addTo(m); };
  drawn = L.layerGroup().addTo(m); pins = L.layerGroup().addTo(m); m.on('moveend', under);
  m.on('click', e => { if (busy) return; const p = e.latlng.wrap(), q = [+p.lat.toFixed(5), +p.lng.toFixed(5)]; if (route) return add(q); if (!place(...q)) return tell(`This works only in ${WHERE}, where the model was tested.`); if (length([...line, q]) > LONGEST) return tell(`A route can be up to ${far(LONGEST)} long.`); line.push(q); draft(); });
  const at = location.hash.match(/^#(-?[\d.]+),(-?[\d.]+)$/);
  if (line.length > 1) m.fitBounds(line, { padding: [30, 30], maxZoom: 15 }); else if (at) m.setView([+at[1], +at[2]], 13); else if (line[0]) m.setView(line[0], 14); else m.setView([42.5, -113], 5);
  under(); toggle(L, m); ink();
}
const tell = t => { $('facts').textContent = t; };
function ink() {
  if (!m) return; drawn.clearLayers(); pins.clearLayers(); $('map').classList.add('drawing');
  if (line.length > 1) { L.polyline(line, { color: '#fff', weight: 8, opacity: .85, interactive: false }).addTo(drawn); L.polyline(line, { color: '#1a66c2', weight: 4, interactive: false }).addTo(drawn); }
  if (route) route.points.forEach((p, i) => { const k = L.marker([p.lat, p.lon], { icon: L.divIcon({ className: 'n', html: i + 1, iconSize: [30, 30] }), title: `Point ${i + 1}`, draggable: !busy, autoPan: true }).on('click', () => open(i, true)).on('dragend', () => { const q = k.getLatLng().wrap(); move(i, [q.lat, q.lng]); }).addTo(pins); });
  else line.forEach((p, i) => L.circleMarker(p, { radius: i && i < line.length - 1 ? 4 : 7, color: '#fff', weight: 2, fillColor: '#0c2036', fillOpacity: 1, interactive: false }).addTo(pins));
}
function draft() {
  try { localStorage.setItem(DRAFT, JSON.stringify(line)); } catch {}
  const n = length(line); $('undo').disabled = $('clear').disabled = !line.length; $('build').hidden = line.length < 2 || !!route; tell(line.length > 1 ? `${far(n)} so far.` : line.length ? 'Tap the next point.' : ''); ink();
}
$('undo').onclick = () => { if (!busy) { line.pop(); draft(); } }; $('clear').onclick = () => { if (!busy) { line = []; draft(); } };
// A recorded track has thousands of points. Those that move the line by less than 10 m are dropped.
export function thin(P, most = .01) {
  if (P.length < 3) return P; const [a, b] = [P[0], P.at(-1)], c = Math.cos(a[0] * Math.PI / 180), xy = p => [(p[1] - a[1]) * 111.2 * c, (p[0] - a[0]) * 111.2], [bx, by] = xy(b), l = bx * bx + by * by; let k = 0, d = 0;
  P.forEach((p, i) => { const [x, y] = xy(p), t = l ? Math.max(0, Math.min(1, (x * bx + y * by) / l)) : 0, e = Math.hypot(x - t * bx, y - t * by); if (e > d) d = e, k = i; });
  return d <= most ? [a, b] : [...thin(P.slice(0, k + 1), most).slice(0, -1), ...thin(P.slice(k), most)];
}
$('gpx').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f || busy) return;
  const x = new DOMParser().parseFromString(await f.text(), 'text/xml'), read = l => [...l].map(p => [Number(p.getAttribute('lat')), Number(p.getAttribute('lon'))]).filter(p => p.every(Number.isFinite));
  const all = [...x.getElementsByTagName('trkseg')].map(s => read(s.getElementsByTagName('trkpt'))).concat([...x.getElementsByTagName('rte')].map(s => read(s.getElementsByTagName('rtept')))).filter(l => l.length > 1).sort((a, b) => length(b) - length(a)), P = all[0] && thin(all[0]);
  if (!P) return tell('That file has no track or route in it.'); if (!P.every(p => place(...p))) return tell(`That route leaves ${WHERE}, where the model was tested.`);
  if (length(P) > LONGEST) return tell(`That route is ${far(length(P))} long. The most this can do is ${far(LONGEST)}.`);
  line = P; draft(); m?.fitBounds(line, { padding: [30, 30], maxZoom: 15 }); if (all.length > 1) tell(`${far(length(P))}, the longest of ${all.length} tracks in the file.`);
};

// --- The points. The ground around the line is kept while the page is open, and so is the weather.
let land = null, sky = null;
const terrain = async () => { const k = JSON.stringify(line); if (land?.k !== k) land = { k, h: await ground(around(line, ASIDE + .2)) }; return land.h; };
async function find_() {
  if (busy || line.length < 2) return; busy = true; $('build').disabled = true;
  try {
    step('Reading the ground on and above your line.', 30); const h = await terrain(), P = walk(line, h), { picks, steep, covered } = choose(P, h), { up, down } = climb(P), every = Math.max(1, Math.ceil(P.length / 160));
    route = { v: 1, line, km: P.at(-1).km, up, down, steep, covered, longer: longer(P, h), shape: P.filter((_, i) => i % every === 0 || i === P.length - 1).map(p => [p.km, Math.round(p.z)]), points: picks }; $('wait').hidden = true; busy = false; show(null);
  } catch (e) { route = null; $('bar').hidden = true; $('step').textContent = `The ground could not be read. ${e.message ?? e}`; }
  finally { busy = false; $('build').disabled = false; }
}
// Any change starts a new, unsaved copy. When the snow in it is hours old, every point is modeled again, so that all of them share one day's weather.
function changed() { if (location.hash) history.replaceState(null, '', location.pathname); if (Date.now() - route.made > 6 * 36e5) { for (const p of route.points) delete p.report; delete route.made; delete route.problems; sky = null; } show(null); }
async function here(q) {
  const near = walk(line, () => 0).reduce((a, p) => { const d = apart(q, [p.lat, p.lon]); return d < a.d ? { d, km: p.km } : a; }, { d: 1e9 }); if (near.d > ASIDE) { tell(`Pick a point within ${far(ASIDE)} of your line.`); return null; }
  if (!place(...q)) { tell('That is outside the places where the model was tested.'); return null; }
  try { const l = lie(await terrain(), ...q); return { lat: q[0], lon: q[1], z: l.z, slope: l.slope, side: l.side, km: near.km, own: true }; } catch (e) { tell(e.message); return null; }
}
const order = () => route.points.sort((a, b) => a.km - b.km);
async function add(q) { if (route.points.length >= MOST) return tell(`${MOST} points is the most. Remove one first.`); const r = route, p = await here(q); if (!p || route !== r) return; r.points = [...r.points, p]; order(); changed(); }
async function move(i, q) { const r = route, p = await here(q); if (route !== r) return; if (!p) return ink(); r.points = r.points.map((x, k) => k === i ? p : x); order(); changed(); }

// --- The model: one run for each point, two at a time, on flat ground and the way the point faces
function run(job) {
  return new Promise((ok, no) => { const w = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data.profiles); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'The model could not start.')); }; w.postMessage(job); });
}
// The steepness the model gets: the map's, in the range slopes slide at. Flat ground is modeled flat.
const angle = p => Math.min(45, Math.max(30, Math.round(p.slope / 5) * 5));
async function build() {
  const r = route, queue = r?.points.filter(p => !p.report) ?? []; if (busy || !queue.length) return; busy = true; show(null); let creep;
  try {
    const mid = r.line[r.line.length >> 1], tz = Math.round(mid[1] / 15), all = queue.length; step('Getting this winter’s weather and SNOTEL readings.', 8);
    sky ??= await Promise.all([hourly(...mid), fetch('stations.json').then(x => x.json()).then(l => stations(l, ...mid)).catch(() => []), center(...mid).then(c => c?.problems ?? null).catch(() => null)]); const [dry, near, warned] = sky;
    let n = 20, done = 0; const say = () => step(`Building the snowpack hour by hour since ${since(mid[0])}. ${done} of ${all} points done. This can take a few minutes on a phone. Keep the page open.`, n); say(); creep = setInterval(() => { n += (20 + 75 * (done + .9) / all - n) * .02; $('bar').value = n; }, 500);
    const next = async () => {
      for (let p; p = queue.shift();) {
        const point = { lat: p.lat, lon: p.lon, elev: p.z }, map = await daily(p.lat, p.lon, p.z), raw = wetter(dry, p.lat, p.lon, p.z), weather = forcing(raw, gaugesFor(map, near, raw, p.lat, p.lon, tz), p.z, tz, heat(p.lat, p.lon)), flat = p.side === 'flat', got = await run({ point, weather, options: { start: 1 / 3, angle: angle(p), slopes: flat ? [] : [SIDES.indexOf(p.side) * 45] } });
        const P = flat ? { flat: got[0] } : { flat: got[0], [p.side]: got[1] }; for (const [s, x] of Object.entries(P)) observe(x, { ...point, aspect: s === 'flat' ? null : SIDES.indexOf(s) * 45, ...beyond(p.lat, p.lon, raw, p.z) });
        p.report = make(P, { ...point, angle: angle(p), place: place(p.lat, p.lon), stations: near, map, days: days(weather, tz), tz, weather, slope: p.slope, faces: p.side, side: p.side, seen: recall(`${p.lat.toFixed(4)},${p.lon.toFixed(4)}`) }); done++; n = Math.max(n, 20 + 75 * done / all); say();
      }
    };
    await Promise.all([next(), next()]); r.made ??= Date.now(); r.problems = warned; $('wait').hidden = true;
  } catch (e) { queue.length = 0; $('bar').hidden = true; $('step').textContent = `The snow could not be modeled. ${e.message ?? e}`; }
  finally { clearInterval(creep); busy = false; show(null); }
}
$('build').onclick = find_;

// --- What it found
const profile = r => {
  const W = innerWidth < 700 ? 380 : 900, H = 130, x0 = 8, zs = r.shape.map(s => s[1]), lo = Math.min(...zs), hi = Math.max(...zs), X = k => x0 + k / r.km * (W - 2 * x0), Y = z => 34 + (1 - (z - lo) / Math.max(50, hi - lo)) * (H - 44), over = k => Y(r.shape.reduce((a, s) => Math.abs(s[0] - k) < Math.abs(a[0] - k) ? s : a)[1]);
  return `<div class="profile"><svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Height along the route, from ${high(zs[0])} to ${high(zs.at(-1))}"><path d="M${X(0)} ${H}${r.shape.map(s => `L${X(s[0]).toFixed(1)} ${Y(s[1]).toFixed(1)}`).join('')}L${X(r.km)} ${H}Z" fill="var(--fill)" stroke="var(--blue)" stroke-width="2"/>${r.points.map((p, i) => `<path d="M${X(p.km).toFixed(1)} ${over(p.km).toFixed(1)}V${H}" stroke="var(--soft)" stroke-dasharray="2 3"/><text x="${X(p.km).toFixed(1)}" y="${(over(p.km) - 8).toFixed(1)}" text-anchor="middle">${i + 1}</text>`).join('')}<text class="soft" x="${x0}" y="${H + 16}">${high(zs[0])}</text><text class="soft" x="${W - x0}" y="${H + 16}" text-anchor="end">${far(r.km)}, ${high(zs.at(-1))}</text></svg></div>`;
};
const gist = p => { const s = p.report.sides[p.side]; return !s || s.depth < 5 ? 'The model has almost no snow here.' : `About ${deep(s.depth)} of snow. ${s.weak.length ? `Most likely weak layers ${s.weak.map(w => deep(w.at)).join(', ')} down.` : 'The model shows no weak layer. That does not mean there is none.'}`; };
const why = p => p.own ? 'You put this point here.' : p.top ? 'The highest part of your line.' : [p.cross >= .025 && `Your line crosses steep ground facing this way for ${far(Math.max(.1, p.cross))}.`, p.under >= .025 && `Steep ground facing this way is above your line for ${far(Math.max(.1, p.under))}, up to ${high(p.rise)} higher.`].filter(Boolean).join(' ');
function open(i, on) {
  const b = $('out').querySelectorAll('.part')[i], x = b?.nextElementSibling, p = route.points[i]; if (!b) return; on ||= b.getAttribute('aria-expanded') !== 'true'; b.setAttribute('aria-expanded', on); x.hidden = !on;
  if (on && !x.innerHTML) { x.innerHTML = `${p.report ? side(p.report, p.side) : '<p>Not modeled yet.</p>'}<div class="ctl"><button data-drop>Remove this point</button><a href="./#${p.lat.toFixed(4)},${p.lon.toFixed(4)}">All 8 aspects here ›</a></div>`; x.querySelector('[data-drop]').onclick = () => { if (!busy) { route.points = route.points.filter(q => q !== p); changed(); } }; }
  if (on) b.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function show(id) {
  const r = route, mid = r.line[r.line.length >> 1], left = r.points.filter(p => !p.report).length, n = r.points.length, done = n && !left; line = r.line; $('plan').hidden = $('build').hidden = true; $('problems').innerHTML = r.problems ? problems(r) : '';
  $('facts').textContent = `${far(r.km)}, climbing ${high(r.up)} and dropping ${high(r.down)}.`;
  $('out').innerHTML = `${done ? '<div id="save"></div>' : ''}${profile(r)}<h2>${n === 1 ? 'The point' : `The ${n || 'missing'} points`} to look at</h2>
    <p>${r.steep ? `We picked points where steep ground touches your line or sits above it. They stand for ${far(r.covered)} of the ${far(r.steep)} where that is so.` : '<b>We found no steep ground on your line or close above it.</b> The map misses some, so look for yourself.'}${r.longer - r.steep >= .1 ? ` <b>A rare, long slide could also reach ${far(r.longer)} of your line</b> from steep ground farther up, which these points may not cover.` : ''} Tap the map to add a point, or drag one to move it.</p>
    <ol class="parts">${r.points.map((p, i) => `<li><button class="part" aria-expanded="false"><i>${i + 1}</i><b>${NAMES[p.side]}, ${high(p.z)}${p.side === 'flat' ? '' : `, about ${Math.round(p.slope)}° on the map`}</b><span class="s">${why(p)}${p.report ? ` ${gist(p)}` : ''}</span></button><div hidden></div></li>`).join('')}</ol>
    ${left ? `<button id="model" class="big"${busy ? ' disabled' : ''}>Model the snow at ${left === n ? n === 1 ? 'this point' : `these ${n} points` : left === 1 ? 'the new point' : `the ${left} new points`}</button>` : ''}
    <div class="ctl"><button id="edit"${busy ? ' disabled' : ''}>Change the line</button>${done && Date.now() - r.made > 6 * 36e5 ? '<button id="fresh">Model it again with today’s weather</button>' : ''}</div>
    <p class="s">Numbers follow your line and say nothing about danger. Steep here means ${STEEP}° or more on the map, on the line, or uphill within 2,000 ft of it and facing it. Against slopes people measured at 1,912 pits in the western US, this map still showed 44% of those of 30° or more as gentler than that. So it can’t tell you a slope is under 30°. Maps of Canada and Alaska do worse. For long slides we look up to a mile away, at least 18° up from your line.</p>
    <p class="s">Not in it: snow moved by wind, and shade from ridges and trees. Heights: <a href="https://mapterhorn.com/attribution">Mapterhorn</a>, from open government data.${done ? ` Model: <a href="https://www.slf.ch/en/services-and-products/snowpack/">SNOWPACK</a> by SLF, run on your device. Weather: <a href="https://open-meteo.com/">Open-Meteo</a>, ECMWF, CC BY 4.0. Stations: USDA NRCS SNOTEL.${[...new Map(r.points.map(p => p.report.map).filter(x => x?.name).map(x => [x.name, x])).values()].map(x => ` Rain and snow: ${E(x.name)}${x.credit ? `, ${E(x.credit)}` : ''}${x.link ? `, ${E(new URL(x.link).host)}` : ''}${x.read ? `, read ${E(x.read)}` : ''}.`).join('')}` : ''}</p>`;
  $('out').querySelectorAll('.part').forEach((b, i) => { b.onclick = () => open(i); }); if (left) $('model').onclick = build;
  $('edit').onclick = () => { route = null; sky = null; $('out').hidden = $('wait').hidden = true; $('problems').innerHTML = ''; $('plan').hidden = false; if (location.hash) history.replaceState(null, '', location.pathname); draft(); };
  if ($('fresh')) $('fresh').onclick = () => { changed(); build(); };
  if (done) saver($('save'), { id, kind: 'route', lat: mid[0], lon: mid[1], data: () => r, saved: x => history.replaceState(null, '', '#saved/' + x) });
  $('out').hidden = false; ink();
}
function start() {
  const id = location.hash.match(/^#saved\/([a-z0-9]+)$/)?.[1]; if (!id) return draft();
  const e = find(id); if (e?.kind === 'route') { route = e.data; show(id); } else { draft(); tell('That saved route is not on this device. Sign in to the account it was saved to.'); }
}
addEventListener('hashchange', () => location.reload());
start(); chart();
