// The start of the Snowpack tab: a map to tap, a search for ski areas and touring spots, and the reader's own location.
import { place, abroad, WHERE } from './places.mjs';
import { E } from './view.mjs';
import { toggle } from './shade.mjs';
const USGS = 'https://basemap.nationalmap.gov/arcgis/rest/services', LAST = 'snowpack-last', WORLD = [[-60, -190], [75, 190]];
const load = (tag, set) => new Promise((ok, no) => { const x = Object.assign(document.createElement(tag), set); x.onload = ok; x.onerror = () => { x.remove(); no(new Error('The map could not be loaded.')); }; document.head.append(x); });
let leaflet; const ready = () => leaflet ??= Promise.all([load('link', { rel: 'stylesheet', href: '../leaflet.css' }), load('script', { src: '../leaflet.js' })]).then(() => window.L, e => { leaflet = null; throw e; });
export const went = (lat, lon) => { try { localStorage.setItem(LAST, JSON.stringify([lat, lon])); } catch {} };
const last = () => { try { const [a, o] = JSON.parse(localStorage.getItem(LAST)); return Number.isFinite(a) && Number.isFinite(o) ? [a, o] : null; } catch { return null; } };
const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
let map;
export async function pick(box) {
  if (map) { map.invalidateSize(); return; }
  box.innerHTML = `<p>Tap a slope and a snow model builds the layers there since the start of winter, for all 8 aspects. It works in ${WHERE}.</p>
    <div class="ctl"><input id="find" type="search" placeholder="Find a ski area or touring spot" aria-label="Find a ski area or touring spot" autocomplete="off"><button id="me">Use my location</button></div><ul id="found"></ul><p id="say" class="s" role="status"></p><div id="tap"></div>`;
  const say = t => { box.querySelector('#say').textContent = t; };
  // A result waits for the map. When the map cannot load, it opens its own point, so the search still works.
  let spots = null, L = null; const loading = ready();
  const read = async name => (await fetch(`../data/${name}.json`)).json(), names = async () => {
    if (spots) return spots; const [all, touring] = await Promise.all([read('regions'), read('spots').then(d => d.spots, () => ({}))]);
    return spots = all.flatMap(g => g.resorts.map(r => ({ name: r.name, area: g.name, lat: r.lat ?? touring[r.id]?.lat, lon: r.lon ?? touring[r.id]?.lon }))).filter(r => r.lat != null && place(r.lat, r.lon));
  };
  const look = async (lat, lon, zoom = 13) => { if (!map) say('Loading the map.'); await loading.catch(() => {}); if (map) { map.closePopup(); map.setView([lat, lon], zoom); say('Now tap the slope you want.'); box.querySelector('#tap').scrollIntoView({ block: 'nearest' }); } else location.hash = `${lat.toFixed(4)},${lon.toFixed(4)}`; };
  const find = box.querySelector('#find'), found = box.querySelector('#found');
  find.oninput = async () => {
    const q = plain(find.value.trim()); if (q.length < 2) { found.innerHTML = ''; return; }
    try { const all = await names(); if (plain(find.value.trim()) !== q) return; const hit = all.filter(s => plain(s.name).includes(q)).sort((a, b) => !plain(a.name).startsWith(q) - !plain(b.name).startsWith(q)).slice(0, 6); found.innerHTML = hit.map(s => `<li><button data-at="${s.lat},${s.lon}"><b>${E(s.name)}</b> <span class="s">${E(s.area)}</span></button></li>`).join('') || '<li class="s">No place with that name where the model works.</li>'; } catch { found.innerHTML = '<li class="s">The list of places could not be loaded.</li>'; }
  };
  found.onclick = e => { const b = e.target.closest('[data-at]'); if (!b) return; found.innerHTML = ''; find.value = ''; look(...b.dataset.at.split(',').map(Number)); };
  box.querySelector('#me').onclick = () => {
    if (!navigator.geolocation) return say('This browser cannot share your location.'); say('Finding where you are.');
    navigator.geolocation.getCurrentPosition(({ coords: c }) => place(c.latitude, c.longitude) ? look(c.latitude, c.longitude, 14) : say('You are outside the places where the model was tested.'), () => say('Your location could not be read. Search or use the map instead.'), { timeout: 15000 });
  };
  try { L = await loading; } catch (e) { say(e.message); return; }
  const el = box.querySelector('#tap'); el.classList.add('on');
  map = L.map(el, { minZoom: 3, maxZoom: 16 }); map.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
  // The same maps as the Map tab: USGS in the US, Canada's own north of the border, and plain relief everywhere else.
  const topo = L.tileLayer(`${USGS}/USGSTopo/MapServer/tile/{z}/{y}/{x}`, { attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS The National Map</a>' });
  const canada = L.tileLayer('https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}', { attribution: '<a href="https://open.canada.ca/en/open-government-licence-canada">Natural Resources Canada</a>' });
  const relief = L.tileLayer(`${USGS}/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}`, { maxNativeZoom: 8, attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS</a>' });
  let ground; const under = () => { const c = map.getCenter(), p = place(c.lat, c.lng), want = map.getZoom() >= 7 && p && p !== 'us' && p !== 'alaska' ? abroad(p) ? relief : canada : c.lng > -52 || c.lat < 15 ? relief : topo; if (want !== ground) { ground?.remove(); ground = want.addTo(map); } };
  map.on('moveend', under); const was = last(); was ? map.setView(was, 12) : map.fitBounds([[36, -122], [49, -105]]); map.setMaxBounds(WORLD); under(); toggle(L, map);
  map.on('click', ({ latlng: { lat, lng } }) => L.popup().setLatLng([lat, lng]).setContent(place(lat, lng) ? `<b>${lat.toFixed(4)}, ${lng.toFixed(4)}</b>${map.getZoom() < 10 ? '<br>Zoom in to pick a single slope.' : ''}<a href="#${lat.toFixed(4)},${lng.toFixed(4)}">Build the snowpack ›</a>` : `The model works only in ${WHERE}, where we tested it on real pits.`).openOn(map));
}
