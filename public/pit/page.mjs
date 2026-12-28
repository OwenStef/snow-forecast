// The modeled snow pit page: #39.6800,-105.8800. It asks for the weather, runs SNOWPACK in the reader's browser and draws the result.
import { ground, hourly, stations, map, gaugesFor, forcing } from './weather.mjs';
import { daily } from './surfaces.mjs';
import { layers, weak, stretch, deeper, KINDS, HARD } from './layers.mjs';
import { observe } from './observer.mjs';
import { TESTED } from './tested.mjs';
import { place, here, PLACES } from './places.mjs';
const $ = id => document.getElementById(id), E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const SIDES = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'], NAMES = { N: 'North', NE: 'Northeast', E: 'East', SE: 'Southeast', S: 'South', SW: 'Southwest', W: 'West', NW: 'Northwest', flat: 'Flat ground' };
let CM = false; try { const u = localStorage.getItem('storm-units'); CM = u ? /cm|metric/i.test(u) : !/^en-US/i.test(navigator.language); } catch {}
const deep = cm => CM ? `${Math.round(cm)} cm` : `${Math.round(cm / 2.54)}″`, high = m => CM ? `${Math.round(m)} m` : `${(Math.round(m * 3.28084 / 10) * 10).toLocaleString('en-US')} ft`, far = k => CM ? `${Math.round(k)} km` : (n => `${n} mile${n === 1 ? '' : 's'}`)(Math.max(1, Math.round(k / 1.609)));
const md = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const step = (text, n) => { $('step').textContent = text; $('bar').value = n; };
const spot = () => { const [a, o] = decodeURIComponent(location.hash.slice(1)).split(',').map(Number); return Number.isFinite(a) && Number.isFinite(o) ? { lat: a, lon: o } : null; };

// The avalanche center whose zone holds the point. Its forecast is the one to use.
const inside = (rings, x, y) => rings.reduce((on, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; }, false);
async function center({ lat, lon }) {
  const from = location.hash; pros = ''; $('center').textContent = '';
  $('odds').textContent = (PLACES[place(lat, lon)] ?? PLACES.us).miss;
  const other = place(lat, lon)?.match(/interior|rockies|coast/) ? 'Read the forecast from <a href="https://avalanche.ca/">Avalanche Canada</a>, or from the park if you are in one.' : 'Read the forecast from <a href="https://avalanche.org/">your local avalanche center</a>.';
  try {
    const d = await (await fetch('https://api.avalanche.org/v2/public/products/map-layer')).json();
    const f = d.features.find(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).some(p => inside(p, lon, lat)));
    const u = f && (f.properties.link || f.properties.center_link);
    $('center').innerHTML = u && /^https?:/.test(u) ? `Read the <a href="${E(u)}">${E(f.properties.center)} forecast</a> for this area.` : /avalanche\.ca/.test(other) ? other : `No avalanche center covers this point. ${other}`;
    const V = globalThis.Avalanche, z = V && f && V.zone(f); if (!z || !V.live(z)) return;
    const more = V.detail(z, await (await fetch(V.productUrl(z.id, f.id))).json());
    if (location.hash === from && more?.problems.length) { pros = problems(z, more, V); if ($('pros')) $('pros').innerHTML = pros; }
  } catch { if (!$('center').innerHTML) $('center').innerHTML = other; }
}
// The problems in the center's own forecast, beside the model's layers. The model takes nothing from them, and they win when the two differ.
let pros = '';
export const problems = (z, d, V) => `<h2>What the forecasters say here today</h2><p>These come from ${E(z.center)}, whose people dig real pits. Go by them wherever the model shows something else.</p><ol>${d.problems.map(p => `<li><b>${E(p.name)}</b>${p.likely ? `, ${E(p.likely)}` : ''}. <span class="s">${V.where(p.where).map(([band, sides]) => `${band}: ${sides.length === 8 ? 'all aspects' : sides.join(', ')}`).join('. ') || 'Where is not listed'}.</span></li>`).join('')}</ol>${/^https?:/.test(z.link ?? '') ? `<p><a href="${E(z.link)}">Read the full forecast</a></p>` : ''}`;

// Flat ground and the eight aspects, split between two copies of the model that run side by side.
function model(point, weather, angle, tick) {
  const jobs = [[0, 90, 180, 270], [45, 135, 225, 315]]; let done = 0;
  return Promise.all(jobs.map(slopes => new Promise((ok, no) => {
    const w = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : (tick(++done), ok(data.profiles)); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'The model could not start.')); };
    w.postMessage({ point, weather, options: { start: 1 / 3, slopes, angle } });
  }))).then(([a, b]) => ({ flat: a[0], N: a[1], E: a[2], S: a[3], W: a[4], NE: b[1], SE: b[2], SW: b[3], NW: b[4] }));
}

const strip = (L, most) => { const H = L.at(-1)?.bottom ?? 0; return `<svg viewBox="0 0 20 100" preserveAspectRatio="none" aria-hidden="true">${L.map(l => `<rect x="0" width="20" y="${100 - (H - l.top) / most * 100}" height="${Math.max(.4, (l.bottom - l.top) / most * 100 + .1)}" fill="${KINDS[l.kind][2]}"/>`).join('')}</svg>`; };
// The usual pit drawing: depth down the side, and a bar for each layer that is longer the harder the snow is.
function drawing(L, W, T) {
  const H = L.at(-1).bottom, X = 44, w = 250, top = 24, h = 420, y = d => top + d / H * h, len = v => 18 + Math.min(6, v) / 6 * (w - 18), every = [5, 10, 20, 25, 50, 100].find(s => H / (CM ? 1 : 2.54) / s <= 9), unit = CM ? 1 : 2.54;
  let s = '';
  for (const l of L) { const a = y(l.top), b = Math.max(a + 1.2, y(l.bottom)); s += `<rect x="${X}" y="${a.toFixed(1)}" width="${len(l.hard).toFixed(1)}" height="${(b - a).toFixed(1)}" fill="${KINDS[l.kind][2]}"${b - a > 5 ? ' stroke="var(--bg)" stroke-width=".7"' : ''}/>`; }
  for (let d = 0; d * unit < H; d += every) s += `<text class="soft" x="${X - 6}" y="${y(d * unit) + 4}" text-anchor="end">${d}${CM ? '' : '″'}</text><path d="M${X - 4} ${y(d * unit)}h4" stroke="var(--soft)"/>`;
  ['F', '4F', '1F', 'P', 'K'].forEach((n, i) => { s += `<text class="soft" x="${X + len(i + 1)}" y="14" text-anchor="middle">${n}</text><path d="M${X + len(i + 1)} ${top}V${top + h}" stroke="var(--line)" stroke-dasharray="2 4"/>`; });
  let last = -99; for (const l of [...W].sort((a, b) => a.at - b.at)) { const m = y(l.at), t = Math.max(m, last + 17); last = t; s += `<path d="M${X + len(l.hard) + 3} ${m}L${X + w + 8} ${t}" stroke="var(--ink)" fill="none"/><text x="${X + w + 12}" y="${t + 4}">${deep(l.at)}, ${KINDS[l.kind][0].toLowerCase()}</text>`; }
  return `<svg viewBox="0 0 440 ${top + h + 26}" role="img" aria-label="Modeled layers from the snow surface to the ground"><path d="M${X} ${top}V${top + h}H${X + w}" stroke="var(--soft)" fill="none"/>${s}<text class="soft" x="${X}" y="${top + h + 18}">Ground. Longer bars are harder snow.</text></svg>`;
}
const PLAIN = { N: 'new or recent snow', R: 'rounded grains', X: 'facets that are rounding', F: 'facets (sugary snow)', D: 'depth hoar', S: 'buried surface hoar', C: 'a crust or ice', M: 'wet or melted grains' };
const fell = l => { const a = l.age, b = l.oldest ?? a; if (a == null) return ''; const x = md(T0 - b * 864e5), y = md(T0 - a * 864e5); return x === y ? `fell about ${x}` : `fell ${x} to ${y}`; };
let T0;
function show(P, info, side) {
  T0 = P.flat.t; const raw = Object.fromEntries(Object.entries(P).map(([k, p]) => [k, layers(p)])), by = k => stretch(raw[k].at(-1)?.bottom ?? 0), all = Object.fromEntries(Object.entries(raw).map(([k, L]) => [k, deeper(L, by(k))])), most = Math.max(1, ...Object.values(all).map(L => L.at(-1)?.bottom ?? 0));
  const draw = k => {
    side = k; const L = all[k], W = deeper(weak(P[k], info.days, info.tz, raw[k]), by(k)), H = L.at(-1)?.bottom ?? 0;
    $('out').querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === k));
    $('one').innerHTML = H < 5 ? `<h2>${NAMES[k]}</h2><p>The model has no snow here, or almost none.</p>` : `<h2>${NAMES[k]}${k === 'flat' ? '' : `, ${info.angle}° slope`}: about ${deep(H)} of snow</h2><div class="pair"><div class="pit">${drawing(L, W, P[k])}<div class="key">${Object.entries(KINDS).filter(([c]) => L.some(l => l.kind === c)).map(([, v]) => `<span><i style="background:${v[2]}"></i>${v[0]}</span>`).join('')}</div></div>
      <div><h3>Most likely weak layers in the model</h3><p class="s">Old surfaces now under newer snow, the most likely first. It lists three because missing one is worse than naming one too many.</p>${W.length ? `<ol>${W.map(l => `<li><b>${deep(l.at)} down:</b> ${l.dry >= 1.5 ? `the surface after ${Math.round(l.dry)} days with little or no snow, buried about ${md(l.buried + 432e5)}` : `an old surface buried about ${md(l.buried + 432e5)}`}. <span class="s">The model has ${PLAIN[l.kind]} here, ${HARD[Math.min(5, Math.max(0, Math.round(l.hard) - 1))].toLowerCase()} hard, grains about ${l.size.toFixed(1)} mm.</span></li>`).join('')}</ol>` : '<p>The model shows none here. That does not mean there are none.</p>'}
      <details><summary>Every modeled layer</summary><ol>${L.filter(l => l.bottom - l.top >= 1).map(l => `<li><b>${deep(l.top)} to ${deep(l.bottom)}</b> ${KINDS[l.kind][0]}, ${HARD[Math.min(5, Math.max(0, Math.round(l.hard) - 1))].toLowerCase()}. <span class="s">${fell(l)}</span></li>`).join('')}</ol></details></div></div>`;
  };
  $('out').innerHTML = `<h2>Pick an aspect</h2><div class="sides">${SIDES.map(k => `<button data-side="${k}" aria-label="${NAMES[k]}">${k}${strip(all[k], most)}</button>`).join('')}</div>
    <div class="ctl"><button data-side="flat">Flat ground</button><label>Slope <select id="angle">${[25, 30, 35, 40, 45].map(a => `<option value="${a}"${a === info.angle ? ' selected' : ''}>${a}°</option>`).join('')}</select></label></div>
    <div id="one"></div><div id="pros">${pros}</div>${here(info.place, info.lat)}${TESTED}
    <h2>What it was made from</h2><p>${info.map ? `Rain and snow: <a href="${E(info.map.link)}">${E(info.map.name)}</a>, ${E(info.map.credit)}, ${E(new URL(info.map.link).host)}, read ${md(info.map.read + 'T12:00')}. ` : ''}${info.stations.length ? `Snow, water and temperature from ${info.stations.map(s => `${E(s.name)} (${high(s.elev)}, ${far(s.km)} away)`).join(', ')}.` : `<b>No SNOTEL station is within 15 miles,</b> so ${info.map ? 'temperature here is only the weather model’s.' : 'snowfall and temperature here are only the weather model’s. Expect it to be worse than the test results.'}`} Sun, cloud, humidity and wind from ECMWF’s 9 km model.</p>
    <ul class="s"><li><b>Handled:</b> sun on each aspect and steepness, height, air and snow temperature, rain, melting, settling and how grains change.</li><li><b>Not handled:</b> snow moved by wind, shade from ridges and trees, the exact terrain, and avalanches that already ran. Wind loading can bury a weak layer much deeper than this shows.</li><li>Model: <a href="https://www.slf.ch/en/services-and-products/snowpack/">SNOWPACK</a> by the WSL Institute for Snow and Avalanche Research SLF, LGPL 3.0, <a href="SOURCE.md">changed slightly</a> and run on your device. SLF did not check or endorse this page. Weather: <a href="https://open-meteo.com/">Open-Meteo</a>, ECMWF, CC BY 4.0. Stations: USDA NRCS SNOTEL.</li></ul>`;
  $('out').onclick = e => { const b = e.target.closest('[data-side]'); if (b) draw(b.dataset.side); };
  $('angle').onchange = e => go(+e.target.value, side);
  $('wait').hidden = true; $('out').hidden = false; draw(side);
}
let kept, turn = 0;
async function go(angle, side) {
  const mine = ++turn, at = spot(); $('wait').hidden = false; $('out').hidden = true;
  if (!at) { $('where').textContent = ''; $('bar').hidden = true; $('step').innerHTML = 'Open the <a href="../#map">map</a>, choose Snow pit and tap a point.'; return; }
  try {
    if (kept?.key !== location.hash) {
      center(at); step('Getting this winter’s weather and SNOTEL readings.', 8);
      const lifted = ground(at.lat, at.lon), [g, gauges, raw, near] = await Promise.all([lifted, lifted.then(g => map(at.lat, at.lon, g.elev)), hourly(at.lat, at.lon), fetch('stations.json').then(r => r.json()).then(l => stations(l, at.lat, at.lon)).catch(() => [])]);
      if (mine !== turn) return; kept = { key: location.hash, g, gauges, raw, near };
    }
    const { g, gauges, raw, near } = kept, facing = SIDES[Math.round(g.aspect / 45) % 8];
    $('where').textContent = `${at.lat.toFixed(4)}, ${at.lon.toFixed(4)}, at ${high(g.elev)}. ${g.slope < 5 ? 'The ground here is close to flat.' : `The ground here faces ${NAMES[facing].toLowerCase()}, about ${Math.round(g.slope)}° on a coarse map.`}`;
    angle ??= Math.min(45, Math.max(25, Math.round(g.slope / 5) * 5)); if (g.slope < 20 && angle === 25) angle = 35;
    const tz = Math.round(at.lon / 15), weather = forcing(raw, gaugesFor(gauges, near, raw, at.lat, at.lon, tz), g.elev, tz); step('Building the snowpack hour by hour since October 1, on flat ground and 8 aspects. This can take a minute on a phone.', 25);
    let n = 25; const creep = setInterval(() => { n += (94 - n) * .03; $('bar').value = n; }, 500);
    let P; try { P = await model({ lat: at.lat, lon: at.lon, elev: g.elev }, weather, angle, () => { n = Math.max(n, 70); }); } finally { clearInterval(creep); }
    for (const [k, p] of Object.entries(P)) observe(p, { lat: at.lat, lon: at.lon, elev: g.elev, aspect: k === 'flat' ? null : SIDES.indexOf(k) * 45 });
    if (mine === turn) show(P, { angle, place: place(at.lat, at.lon), lat: at.lat, stations: near, map: gauges, days: daily(weather, tz), tz, elev: g.elev }, side ?? (g.slope < 5 ? 'N' : facing));
  } catch (e) { if (mine === turn) { $('bar').value = 0; $('step').innerHTML = `The pit could not be built. ${E(e.message ?? e)} <button id="again">Try again</button>`; $('again').onclick = () => go(angle, side); } }
}
addEventListener('hashchange', () => go());
go();
