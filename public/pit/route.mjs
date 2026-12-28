// The route page: a line drawn on a map or read from a GPX file, split into stretches by the way the ground faces and by height, with the snowpack
// modeled for each. route.html#saved/ID opens a saved one. It never colors or ranks a stretch, because the model can't say which one is safer.
import { stations, hourly, map as daily, gaugesFor, forcing } from './weather.mjs';
import { daily as days } from './surfaces.mjs';
import { observe } from './observer.mjs';
import { place } from './places.mjs';
import { make, side } from './view.mjs';
import { forecasters, told } from './center.mjs';
import { SIDES, LONGEST, heights, walk, split, climb, length, apart } from './path.mjs';
import { find } from './saved.mjs';
import { saver } from './shelf.mjs';
const $ = id => document.getElementById(id), E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), ANGLE = 35, DRAFT = 'storm-route';
const NAMES = { N: 'North', NE: 'Northeast', E: 'East', SE: 'Southeast', S: 'South', SW: 'Southwest', W: 'West', NW: 'Northwest', flat: 'Gentle ground' };
let CM = false; try { const u = localStorage.getItem('storm-units'); CM = u ? /cm|metric/i.test(u) : !/^en-US/i.test(navigator.language); } catch {}
const deep = cm => CM ? `${Math.round(cm)} cm` : `${Math.round(cm / 2.54)}″`, tall = m => CM ? Math.round(m / 10) * 10 : Math.round(m * 3.28084 / 50) * 50, high = m => tall(m).toLocaleString('en-US') + (CM ? ' m' : ' ft'), far = km => CM ? `${km.toFixed(1)} km` : `${(km / 1.609344).toFixed(1)} mi`;
const step = (text, n) => { $('wait').hidden = false; $('bar').hidden = n == null; $('step').textContent = text; if (n != null) $('bar').value = n; };

// --- The line and the map
let line = [], route = null, L, m, drawn, pins, busy = false;
try { const d = JSON.parse(localStorage.getItem(DRAFT)); if (Array.isArray(d) && d.every(p => p.length === 2 && p.every(Number.isFinite))) line = d; } catch {}
const canada = () => { const c = m.getCenter(); return c.lat > 49 && c.lng > -141 && !(c.lat > 54.6 && c.lat < 60 && c.lng < -130); };
async function chart() {
  try { await new Promise((ok, no) => { const c = document.createElement('link'), j = document.createElement('script'); let n = 0; c.rel = 'stylesheet'; c.href = '../leaflet.css'; j.src = '../leaflet.js'; c.onload = j.onload = () => ++n === 2 && ok(); c.onerror = j.onerror = no; document.head.append(c, j); }); }
  catch { $('map').hidden = true; if (!route) $('hint').textContent = 'The map did not load. Check your connection and open this page again.'; return; }
  L = window.L; m = L.map('map', { minZoom: 4, maxZoom: 16 }); m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  const us = L.tileLayer('https://basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/{z}/{y}/{x}', { className: 'topo', attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS The National Map</a>' });
  const north = L.tileLayer('https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}', { className: 'topo', attribution: '<a href="https://open.canada.ca/en/open-government-licence-canada">Natural Resources Canada</a>' });
  const under = () => { const [on, off] = canada() ? [north, us] : [us, north]; off.remove(); on.addTo(m); };
  drawn = L.layerGroup().addTo(m); pins = L.layerGroup().addTo(m); m.on('moveend', under);
  m.on('click', e => { if (route || busy) return; const p = e.latlng.wrap(), q = [+p.lat.toFixed(5), +p.lng.toFixed(5)]; if (!place(...q)) return tell('This works only in the western US, western Canada and Alaska, where the model was tested.'); if (length([...line, q]) > LONGEST) return tell(`A route can be up to ${far(LONGEST)} long.`); line.push(q); draft(); });
  const at = location.hash.match(/^#(-?[\d.]+),(-?[\d.]+)$/);
  if (line.length > 1) m.fitBounds(line, { padding: [30, 30], maxZoom: 15 }); else if (at) m.setView([+at[1], +at[2]], 13); else if (line[0]) m.setView(line[0], 14); else m.setView([42.5, -113], 5);
  under(); ink();
}
const tell = t => { $('facts').textContent = t; };
function ink() {
  if (!m) return; drawn.clearLayers(); pins.clearLayers(); $('map').classList.toggle('drawing', !route);
  if (line.length > 1) { L.polyline(line, { color: '#fff', weight: 8, opacity: .85, interactive: false }).addTo(drawn); L.polyline(line, { color: '#1a66c2', weight: 4, interactive: false }).addTo(drawn); }
  if (route) route.parts.forEach((p, i) => L.marker(p.at, { icon: L.divIcon({ className: 'n', html: i + 1, iconSize: [28, 28] }), title: `${i + 1}: ${NAMES[p.side]}` }).on('click', () => pick(i, true)).addTo(pins));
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
  if (!P) return tell('That file has no track or route in it.'); if (!P.every(p => place(...p))) return tell('That route leaves the western US, western Canada and Alaska, where the model was tested.');
  if (length(P) > LONGEST) return tell(`That route is ${far(length(P))} long. The most this can do is ${far(LONGEST)}.`);
  line = P; draft(); m?.fitBounds(line, { padding: [30, 30], maxZoom: 15 }); if (all.length > 1) tell(`${far(length(P))}, the longest of ${all.length} tracks in the file.`);
};

// --- The model: one run for each band of height, two at a time, with only the aspects the route crosses there
function run(job) {
  return new Promise((ok, no) => { const w = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' }); w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : ok(data.profiles); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'The model could not start.')); }; w.postMessage(job); });
}
async function build() {
  if (busy || line.length < 2) return; busy = true; $('build').disabled = true; let creep;
  try {
    step('Reading the ground under your line.', 5); const P = await walk(line, heights()), { bands, parts } = split(P), mid = P[P.length >> 1], tz = Math.round(mid.lon / 15);
    step('Getting this winter’s weather and SNOTEL readings.', 12);
    const own = bands.map((elev, b) => { const mine = parts.filter(p => p.band === b), long = mine.sort((x, y) => y.to - y.from - x.to + x.from)[0]; return { elev, b, sides: [...new Set(mine.map(p => p.side))].filter(s => s !== 'flat'), at: long && P[(long.from + long.to) >> 1] }; }).filter(b => b.at);
    const [raw, near, warned, maps] = await Promise.all([hourly(mid.lat, mid.lon), fetch('stations.json').then(r => r.json()).then(l => stations(l, mid.lat, mid.lon)).catch(() => []), forecasters(mid.lat, mid.lon).catch(() => null), Promise.all(own.map(b => daily(b.at.lat, b.at.lon, b.elev)))]);
    let n = 25, done = 0; const say = () => step(`Building the snowpack hour by hour since October 1. ${done} of ${own.length} heights done. This can take a few minutes on a phone. Keep the page open.`, n); say(); creep = setInterval(() => { n += (25 + 70 * (done + .9) / own.length - n) * .02; $('bar').value = n; }, 500);
    const reports = {}, queue = own.map((b, i) => ({ ...b, map: maps[i] })).sort((a, b) => b.sides.length - a.sides.length);
    const next = async () => {
      for (let b; b = queue.shift();) {
        const point = { lat: b.at.lat, lon: b.at.lon, elev: b.elev }, weather = forcing(raw, gaugesFor(b.map, near, raw, point.lat, point.lon, tz), b.elev, tz), got = await run({ point, weather, options: { start: 1 / 3, angle: ANGLE, slopes: b.sides.map(s => SIDES.indexOf(s) * 45) } });
        const all = Object.fromEntries(['flat', ...b.sides].map((s, i) => [s, got[i]])); for (const [s, p] of Object.entries(all)) observe(p, { ...point, aspect: s === 'flat' ? null : SIDES.indexOf(s) * 45 });
        reports[b.b] = make(all, { ...point, angle: ANGLE, place: place(point.lat, point.lon), stations: near, map: b.map, days: days(weather, tz), tz }); done++; n = Math.max(n, 25 + 70 * done / own.length); say();
      }
    };
    await Promise.all([next(), next()]);
    const { up, down } = climb(P), every = Math.max(1, Math.ceil(P.length / 160));
    route = { v: 1, made: Date.now(), line, km: P.at(-1).km, up, down, shape: P.filter((_, i) => i % every === 0 || i === P.length - 1).map(p => [p.km, Math.round(p.z)]), reports, problems: warned,
      parts: parts.map(p => { const w = P.slice(p.from, p.to + 1), z = w.map(q => q.z), c = w[w.length >> 1]; return { side: p.side, band: p.band, from: w[0].km, to: P[Math.min(P.length - 1, p.to + 1)].km, low: Math.min(...z), high: Math.max(...z), at: [c.lat, c.lon] }; }) };
    $('wait').hidden = true; show(null);
  } catch (e) { $('wait').hidden = false; $('bar').hidden = true; $('step').textContent = `The route could not be modeled. ${e.message ?? e}`; }
  finally { clearInterval(creep); busy = false; $('build').disabled = false; }
}
$('build').onclick = build;

// --- What it found
const profile = r => {
  const W = innerWidth < 700 ? 380 : 900, H = 130, x0 = 8, zs = r.shape.map(s => s[1]), lo = Math.min(...zs), hi = Math.max(...zs), X = k => x0 + k / r.km * (W - 2 * x0), Y = z => 34 + (1 - (z - lo) / Math.max(50, hi - lo)) * (H - 44), over = k => Y(r.shape.reduce((a, s) => Math.abs(s[0] - k) < Math.abs(a[0] - k) ? s : a)[1]);
  return `<div class="profile"><svg viewBox="0 0 ${W} ${H + 20}" role="img" aria-label="Height along the route, from ${high(zs[0])} to ${high(zs.at(-1))}"><path d="M${X(0)} ${H}${r.shape.map(s => `L${X(s[0]).toFixed(1)} ${Y(s[1]).toFixed(1)}`).join('')}L${X(r.km)} ${H}Z" fill="var(--fill)" stroke="var(--blue)" stroke-width="2"/>${r.parts.slice(1).map(p => `<path d="M${X(p.from).toFixed(1)} ${over(p.from).toFixed(1)}V${H}" stroke="var(--soft)" stroke-dasharray="2 3"/>`).join('')}${r.parts.map((p, i) => { const k = (p.from + p.to) / 2; return X(p.to) - X(p.from) < 16 ? '' : `<text x="${X(k).toFixed(1)}" y="${(over(k) - 8).toFixed(1)}" text-anchor="middle">${i + 1}</text>`; }).join('')}<text class="soft" x="${x0}" y="${H + 16}">${high(zs[0])}</text><text class="soft" x="${W - x0}" y="${H + 16}" text-anchor="end">${far(r.km)}, ${high(zs.at(-1))}</text></svg></div>`;
};
const gist = (r, p) => { const s = r.reports[p.band].sides[p.side]; return !s || s.depth < 5 ? 'The model has almost no snow here.' : `About ${deep(s.depth)} of snow. ${s.weak.length ? `Most likely weak layers ${s.weak.map(w => deep(w.at)).join(', ')} down.` : 'The model shows no weak layer. That does not mean there is none.'}`; };
function pick(i, scroll) {
  const b = $('out').querySelectorAll('.part')[i], on = b.getAttribute('aria-expanded') !== 'true' || scroll, p = route.parts[i];
  b.setAttribute('aria-expanded', on); b.nextElementSibling.hidden = !on; if (on && !b.nextElementSibling.innerHTML) b.nextElementSibling.innerHTML = side(route.reports[p.band], p.side); if (scroll) b.scrollIntoView({ block: 'start', behavior: 'smooth' });
}
function show(id) {
  const r = route, mid = r.line[r.line.length >> 1]; line = r.line; $('plan').hidden = $('build').hidden = true; $('problems').innerHTML = told(r.problems, r.made);
  $('facts').textContent = `${far(r.km)}, climbing ${high(r.up)} and dropping ${high(r.down)}.`;
  $('out').innerHTML = `<div id="save"></div>${profile(r)}<h2>Stretch by stretch</h2><p class="s">A new stretch starts where the ground turns to face another way, or gets much higher or lower. Slopes are modeled at ${ANGLE}°, whatever the real steepness. The list is in the order you reach them, not by danger.</p>
    <ol class="parts">${r.parts.map((p, i) => `<li><button class="part" aria-expanded="false"><i>${i + 1}</i><b>${NAMES[p.side]}, ${tall(p.low) === tall(p.high) ? high(p.low) : `${tall(p.low).toLocaleString('en-US')} to ${high(p.high)}`}</b><span class="s">${far(p.from)} to ${far(p.to)}. ${gist(r, p)}</span></button><div hidden></div></li>`).join('')}</ol>
    <p class="s">Not in it: snow moved by wind, shade from ridges and trees, slopes above and beside the line, and how steep the ground is. Heights: <a href="https://registry.opendata.aws/terrain-tiles/">Terrain Tiles</a> on AWS, with data from USGS and others. Model: SNOWPACK by SLF, run on your device. Weather: <a href="https://open-meteo.com/">Open-Meteo</a>, ECMWF, CC BY 4.0. Stations: USDA NRCS SNOTEL.${[...new Set(Object.values(r.reports).map(q => q.map?.name).filter(Boolean))].map(n => ` Rain and snow: ${E(n)}.`).join('')}</p>
    <div class="ctl"><button id="edit">Change the line</button><button id="fresh">Model it again with today’s weather</button></div>`;
  $('out').querySelectorAll('.part').forEach((b, i) => { b.onclick = () => pick(i); });
  const back = go => { route = null; $('out').hidden = true; $('problems').innerHTML = ''; $('plan').hidden = false; if (location.hash) history.replaceState(null, '', location.pathname); draft(); if (go) build(); };
  $('edit').onclick = () => back(); $('fresh').onclick = () => back(true);
  saver($('save'), { id, kind: 'route', lat: mid[0], lon: mid[1], data: () => r, saved: x => history.replaceState(null, '', '#saved/' + x) });
  $('out').hidden = false; ink();
}
function start() {
  const id = location.hash.match(/^#saved\/([a-z0-9]+)$/)?.[1]; if (!id) return draft();
  const e = find(id); if (e?.kind === 'route') { route = e.data; show(id); } else { draft(); tell('That saved route is not on this device. Sign in to the account it was saved to.'); }
}
addEventListener('hashchange', () => location.reload());
start(); chart();
