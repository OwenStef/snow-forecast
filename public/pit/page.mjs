// The Snowpack tab. pit/ picks a point, and pit/#39.6800,-105.8800 asks for its weather, runs SNOWPACK in the reader's browser and
// draws the result. Other files can use current(), open() and the 'snowpack-report' event on document.
import { ground, hourly, stations, map, gaugesFor, forcing, sky } from './weather.mjs';
import { daily } from './surfaces.mjs';
import { observe } from './observer.mjs';
import { beyond } from './far.mjs';
import { wetter } from './local.mjs';
import { TESTED } from './tested.mjs';
import { place, here, abroad, since, PLACES } from './places.mjs';
import { E, SIDES, NAMES, high, far, md, make, side as aspect, sides, problems } from './view.mjs';
import { clean, keep, recall } from './seen.mjs';
import { center } from './center.mjs';
import { form, filled, another } from './add.mjs';
import { pick, went } from './pick.mjs';
import { find, change } from './saved.mjs';
import { saver, shelf } from './shelf.mjs';
const $ = id => document.getElementById(id);
const step = (text, n) => { $('step').textContent = text; $('bar').value = n; };
const spot = () => { const [a, o] = decodeURIComponent(location.hash.slice(1)).split(',').map(Number); return Number.isFinite(a) && Number.isFinite(o) ? { lat: a, lon: o } : null; };

let pros = null; // the problems in the center's own forecast, for the report
async function local({ lat, lon }) {
  const from = location.hash, id = place(lat, lon); pros = null; $('center').textContent = ''; odds(id);
  const other = id?.match(/interior|rockies|coast/) ? 'Read the forecast from <a href="https://avalanche.ca/">Avalanche Canada</a>, or from the park if you are in one.' : /nordic|alps|tatras|pyrenees/.test(id) ? 'Find the forecast for this area at <a href="https://www.avalanches.org/">the European avalanche warning services</a>.' : id === 'south' ? lon > 160 ? 'Read the forecast from <a href="https://avalanche.net.nz/">New Zealand Avalanche Advisory</a>.' : lon > 140 ? 'Read the reports from <a href="https://mountainsafetycollective.org/">Mountain Safety Collective</a>.' : 'Ask locally for an avalanche forecast before you go.' : 'Read the forecast from <a href="https://avalanche.org/">your local avalanche center</a>.';
  let c, html = other; try { c = await center(lat, lon); html = abroad(id) ? other : /^https?:/.test(c?.link ?? '') ? `Read the <a href="${E(c.link)}">${E(c.center)} forecast</a> for this area.` : /avalanche\.ca/.test(other) ? other : `No avalanche center covers this point. ${other}`; } catch {}
  if (location.hash !== from) return; $('center').innerHTML = html; pros = c?.problems ?? null;
  if (pros && R && !R.frozen) { R.report.problems = pros; $('pros').innerHTML = problems(R.report); tell(); }
}
const odds = id => { $('odds').textContent = (PLACES[id] ?? PLACES.us).miss; };

// Flat ground and the eight aspects, split between two copies of the model that run side by side.
function model(point, weather, angle, tick) {
  const jobs = [[0, 90, 180, 270], [45, 135, 225, 315]]; let done = 0;
  return Promise.all(jobs.map(slopes => new Promise((ok, no) => {
    const w = new Worker(new URL('./worker.mjs', import.meta.url), { type: 'module' });
    w.onmessage = ({ data }) => { w.terminate(); data.error ? no(new Error(data.error)) : (tick(++done), ok(data.profiles)); }; w.onerror = e => { w.terminate(); no(new Error(e.message || 'The model could not start.')); };
    w.postMessage({ point, weather, options: { start: 1 / 3, slopes, angle } });
  }))).then(([a, b]) => ({ flat: a[0], N: a[1], E: a[2], S: a[3], W: a[4], NE: b[1], SE: b[2], SW: b[3], NW: b[4] }));
}


let R = null; // the open report: { report, frozen, key }. frozen = a saved one, whose weather and model run are not here.
export const current = () => R?.report ?? null;
const tell = () => document.dispatchEvent(new CustomEvent('snowpack-report', { detail: current() }));
// Draws a saved report as it was, without asking for weather or running the model. changed(report) is called when the skier edits their part.
export function open(report, changed, id) { turn++; report.seen = clean(report.seen); $('center').innerHTML = ''; odds(report.place); show(report, { frozen: true, changed, id }); }
function show(r, how) {
  R = { report: r, ...how }; const { at, map: m } = r;
  $('start').hidden = $('wait').hidden = true; $('test').hidden = $('back').hidden = $('out').hidden = false;
  $('where').textContent = `${at.lat.toFixed(4)}, ${at.lon.toFixed(4)}, at ${high(at.elev)}. ${at.slope < 5 ? 'The ground here is close to flat.' : `The ground here faces ${NAMES[at.faces].toLowerCase()}, about ${Math.round(at.slope)}° on the map. Real ground is often a little steeper than a map shows.`}${how.frozen ? ` Made on ${md(r.made)}.` : ''}`;
  $('out').innerHTML = `<div id="save"></div><h2>Pick an aspect</h2><div id="row"></div>
    <div class="ctl"><button data-side="flat">Flat ground</button>${how.frozen ? '' : `<label>Slope <select id="angle">${[25, 30, 35, 40, 45].map(a => `<option value="${a}"${a === r.angle ? ' selected' : ''}>${a}°</option>`).join('')}</select></label>`}</div>
    <div id="one"></div><div id="pros">${problems(r)}</div>${here(r.place, at.lat)}${TESTED}
    <h2>What it was made from</h2><p>${m ? `Rain and snow: <a href="${E(m.link)}">${E(m.name)}</a>, ${E(m.credit)}, ${E(new URL(m.link).host)}, read ${md(m.read + 'T12:00')}. ` : ''}${r.stations.length ? `Snow, water and temperature from ${r.stations.map(s => `${E(s.name)} (${high(s.elev)}, ${far(s.km)} away)`).join(', ')}.` : `<b>No SNOTEL station is within 15 miles,</b> so ${m ? 'temperature here is only the weather model’s.' : 'snowfall and temperature here are only the weather model’s. Expect it to be worse than the test results.'}`} Sun, cloud, humidity and wind from ECMWF’s 9 km model.</p>
    <ul class="s"><li><b>Handled:</b> sun on each aspect and steepness, height, air and snow temperature, rain, melting, settling and how grains change.</li><li><b>Not handled:</b> snow moved by wind, shade from ridges and trees, the exact terrain, and avalanches that already ran. Wind loading can bury a weak layer much deeper than this shows.</li><li>Model: <a href="https://www.slf.ch/en/services-and-products/snowpack/">SNOWPACK</a> by the WSL Institute for Snow and Avalanche Research SLF, LGPL 3.0, <a href="SOURCE.md">changed slightly</a> and run on your device. This tab is not an SLF product, and SLF did not check or endorse it. Weather: <a href="https://open-meteo.com/">Open-Meteo</a>, ECMWF, CC BY 4.0. Stations: USDA NRCS SNOTEL. Height, steepness and aspect: <a href="https://mapterhorn.com/attribution">Mapterhorn, from many countries’ open data</a>, or Open-Meteo when it does not answer.</li></ul>`;
  if ($('angle')) $('angle').onchange = e => { store(); go(+e.target.value, r.side); };
  draw(r.side); tell();
}
function draw(k) {
  const r = R.report; r.side = k; $('row').innerHTML = sides(r);
  $('out').querySelectorAll('[data-side]').forEach(b => b.setAttribute('aria-pressed', b.dataset.side === k));
  $('one').innerHTML = aspect(r, k, form(r.seen.sides[k], k));
}
// Keeps what is in the form. Changing the aspect or the slope does it too, so that nothing typed is lost.
let typed = false;
function store(entry = $('one').querySelector('form') && filled($('one').querySelector('form'), R.report.side), sure = false) {
  if (!typed && !sure) return true; typed = false;
  const r = R.report, next = clean({ sides: { ...r.seen.sides, [r.side]: entry } }); r.seen = next;
  const kept = R.frozen ? (R.changed?.(r), true) : keep(R.key, next); tell(); return kept;
}
$('out').addEventListener('input', e => { if (e.target.closest('.add')) typed = true; });
$('out').addEventListener('submit', e => { if (!e.target.closest('.add')) return; e.preventDefault(); const kept = store(undefined, true); draw(R.report.side); const x = $('one').querySelector('.mine') ?? $('one').querySelector('.add summary'); x.tabIndex = -1; x.focus({ preventScroll: true }); x.scrollIntoView({ block: 'nearest' }); if (!kept) x.insertAdjacentHTML('beforeend', '<p class="s">This browser could not store it, so it will be gone when you leave this page.</p>'); });
$('out').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.side) { store(); draw(b.dataset.side); $('out').querySelector(`[data-side="${b.dataset.side}"]`).focus({ preventScroll: true }); }
  else if ('more' in b.dataset) another(b.closest('form'));
  else if ('remove' in b.dataset) { store(null, true); draw(R.report.side); $('one').querySelector('.add summary').focus({ preventScroll: true }); }
});
addEventListener('pagehide', () => { if (R) store(); });

// The save box. Once a report is saved, what the skier adds later goes into the saved copy too.
let box = null;
document.addEventListener('snowpack-report', ({ detail: r }) => {
  const el = $('save'); if (!r || !el) return; if (el.innerHTML) { if (box.id && !R.frozen) change(box.id, { data: r }); return; }
  box = { id: R.id, kind: 'report', lat: r.at.lat, lon: r.at.lon, data: () => { store(); return current(); } }; saver(el, box);
});
shelf($('saved'));

let kept, turn = 0;
async function go(angle, side) {
  const id = location.hash.match(/^#saved\/([a-z0-9]+)$/)?.[1], e = id && find(id); $('lost').textContent = id && !e ? 'That saved report is not on this device. Sign in to the account it was saved to.' : '';
  if (e?.kind === 'report') return open(e.data, r => change(id, { data: r }), id);
  const mine = ++turn, at = spot(), key = location.hash.slice(1); if (R && angle == null) { R = null; tell(); } typed = false;
  $('out').hidden = true; $('wait').hidden = !at; $('start').hidden = !!at; $('test').hidden = $('back').hidden = !at;
  if (!at) { $('where').textContent = ''; return pick($('pick')); }
  try {
    if (kept?.key !== key) {
      $('where').textContent = ''; went(at.lat, at.lon); local(at); step('Getting this winter’s weather and SNOTEL readings.', 8);
      const lifted = ground(at.lat, at.lon), [g, gauges, raw, near] = await Promise.all([lifted, lifted.then(g => map(at.lat, at.lon, g.elev)), hourly(at.lat, at.lon), fetch('stations.json').then(r => r.json()).then(l => stations(l, at.lat, at.lon)).catch(() => [])]);
      if (mine !== turn) return; kept = { key, g, gauges, raw, near };
    } else if (angle == null) local(at);
    const { g, gauges, near } = kept, raw = wetter(kept.raw, at.lat, at.lon, g.elev), faces = SIDES[Math.round(g.aspect / 45) % 8];
    angle ??= Math.min(45, Math.max(25, Math.round(g.slope / 5) * 5)); if (g.slope < 20 && angle === 25) angle = 35;
    const tz = Math.round(at.lon / 15), weather = forcing(raw, gaugesFor(gauges, near, raw, at.lat, at.lon, tz), g.elev, tz, sky(at.lat, at.lon)); step(`Building the snowpack hour by hour since ${since(at.lat)}, on flat ground and 8 aspects. This can take a minute on a phone.`, 25);
    let n = 25; const creep = setInterval(() => { n += (94 - n) * .03; $('bar').value = n; }, 500);
    let P; try { P = await model({ lat: at.lat, lon: at.lon, elev: g.elev }, weather, angle, () => { n = Math.max(n, 70); }); } finally { clearInterval(creep); }
    if (mine !== turn) return;
    const learned = beyond(at.lat, at.lon, raw, g.elev); for (const [k, p] of Object.entries(P)) observe(p, { lat: at.lat, lon: at.lon, elev: g.elev, aspect: k === 'flat' ? null : SIDES.indexOf(k) * 45, ...learned });
    const r = make(P, { ...at, elev: g.elev, slope: g.slope, faces, angle, side: side ?? (g.slope < 5 ? 'N' : faces), place: place(at.lat, at.lon), map: gauges, stations: near, days: daily(weather, tz), tz, weather, problems: pros, seen: recall(key) });
    show(r, { key });
  } catch (e) { if (mine === turn) { $('bar').value = 0; $('step').innerHTML = `The snowpack could not be built. ${E(e.message ?? e)} <button id="again">Try again</button>`; $('again').onclick = () => go(angle, side); } }
}
addEventListener('hashchange', () => { if (R) store(); go(); });
go();
