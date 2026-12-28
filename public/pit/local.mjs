// Measured rain and snow for a point that may have no station near it, read straight from the reader's browser.
// Each source is a daily map drawn from many gauges. It comes back shaped like one station at the point itself, so forcing.mjs
// needs nothing new: { id, name, credit, link, read, km, elev, days: { 'YYYY-MM-DD': { fall } } }, where fall is the running total in inches at the end of that local day.
// Canada gets the average of several weather models, which came much closer to hand-measured snow than the page's one model (README, Modeled
// snow pits). In Alaska and Switzerland an average did no better or worse, so every other point keeps the page's one model.
import { place } from './places.mjs';
import { dayShare, snowShare } from './phase.mjs';
const DAY = 864e5, H = 36e5, iso = t => new Date(t).toISOString().slice(0, 10);
const get = async url => { const r = await fetch(url, { signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); };
// Running totals from [day, inches or null]. A missing day gets no total, so the weather model fills it and its amount never lands
// on another day. After a gap the total picks up again from the day before. When only one day is missing, that would make the missing
// day read as dry, so the day after it is left to the weather model too.
export function totals(rows) {
  const days = {}; let sum = 0, open = false;
  for (const [t, v] of rows) {
    if (v == null) { open = false; continue; }
    if (!open && !days[iso(t - 2 * DAY)]) days[iso(t - DAY)] = { fall: +sum.toFixed(3) };
    days[iso(t)] = { fall: +(sum += v).toFixed(3) }; open = true;
  }
  return days;
}
// More falls higher up: 4% per 100 m above or below the ground the amount was made for, for 1,000 m at most.
const higher = (elev, ground) => Math.exp(.04 * Math.max(-10, Math.min(10, (elev - ground) / 100)));
const SOURCES = [
  {
    id: 'prism', name: 'PRISM daily precipitation map', credit: 'PRISM Group, Oregon State University', link: 'https://prism.oregonstate.edu',
    box: [24, 49.4, -125, -66.5],
    async rows(lat, lon, elev, from, to) {
      // An entry holds the 24 hours that end about 5 AM that day, so nearly all of it belongs to the day before.
      const j = await get(`https://data.rcc-acis.org/GridData?loc=${lon.toFixed(4)},${lat.toFixed(4)}&grid=21&sdate=${iso(from + DAY)}&edate=${iso(to)}&elems=pcpn&meta=elev&output=json`);
      const cell = j.meta?.elev * .3048; if (!(cell > -500)) return [];
      const up = higher(elev, cell);
      return j.data.map(([d, v]) => [Date.parse(d) - DAY, typeof v === 'number' && v >= 0 ? v * up : null]);
    },
  },
  {
    id: 'spartacus', name: 'SPARTACUS daily precipitation map', credit: 'GeoSphere Austria, CC BY 4.0', link: 'https://data.hub.geosphere.at/dataset/spartacus-v2-1d-1km',
    box: [46.3, 49.1, 9.5, 17.2],
    async rows(lat, lon, elev, from, to) { // A day runs from 7 AM to 7 AM the next day. Points outside Austria come back empty.
      const j = await get(`https://dataset.api.hub.geosphere.at/v1/timeseries/historical/spartacus-v2-1d-1km?parameters=RR&lat_lon=${lat.toFixed(4)},${lon.toFixed(4)}&start=${iso(from)}&end=${iso(to)}`);
      const v = j.features?.[0]?.properties.parameters.RR.data ?? []; return j.timestamps.map((t, i) => [Date.parse(t.slice(0, 10)), v[i] >= 0 && v[i] != null ? v[i] / 25.4 : null]);
    },
  },
];
export const covered = (lat, lon) => SOURCES.find(({ box: [s, n, w, e] }) => lat >= s && lat <= n && lon >= w && lon <= e)?.id ?? null;
// Weather models from different countries, each from Open-Meteo at its own nearest point and own ground. The last, Canada's own at
// 2.5 km, must be among them. It covers Canada and a strip of the northern US and Alaska, and answers with an error elsewhere.
const MODELS = ['ecmwf_ifs', 'icon_global', 'gfs_global', 'gem_hrdps_continental'];
async function models(lat, lon, elev, from, now, tz) {
  if (lat < 41 || lat > 71 || lon < -153 || lon > -41) return null; // roughly where Canada's model answers
  const host = now - from < 90 * DAY ? 'api' : 'historical-forecast-api', first = Math.floor((from + tz * H) / DAY), count = Math.floor((now + tz * H) / DAY) - first + 1;
  const each = await Promise.all(MODELS.map(async m => {
    try {
      const j = await get(`https://${host}.open-meteo.com/v1/forecast?latitude=${lat.toFixed(5)}&longitude=${lon.toFixed(5)}&elevation=nan&cell_selection=nearest&models=${m}&start_date=${iso(from)}&end_date=${iso(now)}&timeformat=unixtime&hourly=precipitation`);
      const up = higher(elev, j.elevation), day = new Array(count).fill(0);
      j.hourly.time.forEach((t, i) => { const k = Math.floor((t * 1000 + tz * H) / DAY) - first; if (t * 1000 <= now && k >= 0 && k < count) day[k] += (j.hourly.precipitation[i] ?? NaN) * up; });
      return Number.isFinite(up) && day.filter(Number.isFinite).length >= .9 * count ? day : null;
    } catch { return null; }
  }));
  const got = each.filter(Boolean); if (!each.at(-1) || got.length < 2) return null;
  const rows = Array.from({ length: count }, (_, k) => { const v = got.map(d => d[k]).filter(Number.isFinite); return [(first + k) * DAY, v.length ? v.reduce((a, b) => a + b, 0) / v.length / 25.4 : null]; });
  return { id: 'models', name: `Average of ${got.length} weather models`, credit: 'Open-Meteo', link: 'https://open-meteo.com', read: iso(now), km: 0, elev, days: totals(rows) };
}
// The best daily rain and snow for this point: a map drawn from gauges where one covers it and answers with nine tenths of the season,
// or else the average of the weather models in Canada. Null anywhere else. tz: hours from UTC, as given to forcing().
export async function local(lat, lon, elev, from, now = Date.now(), tz = Math.round(lon / 15)) {
  const s = SOURCES.find(s => s.id === covered(lat, lon));
  try {
    const rows = s ? await s.rows(lat, lon, elev, from, now) : [], have = rows.filter(r => r[1] != null).length;
    // PRISM's terms ask for its name, address and the day the data was read wherever it is used, so show credit, link and read together.
    if (have >= 5 && have >= .9 * ((now - from) / DAY - 3)) return { id: s.id, name: s.name, credit: s.credit, link: s.link, read: iso(now), km: 0, elev, days: totals(rows) };
  } catch {} // the models can still answer
  return models(lat, lon, elev, from, now, tz);
}
// The weather model has far too little rain and snow in Australia's high country: at Spencers Creek it left 40% of the measured snow over 8
// winters, and at 1,460 m, at Three Mile Dam, about the right amount. So there it gets more, up to 2.4 times from 1,600 m up.
// In the Tatras its snow was 30% too shallow on 149 pits, about the same every winter, and 1.6 times as much was right.
export function wetter(raw, lat, lon, elev) {
  const au = lat < -33 && lat > -44 && lon > 140 && lon < 155 && elev > 1400, tatras = place(lat, lon) === 'tatras' && elev > 800; if (!au && !tatras) return raw;
  const by = au ? 1 + 1.4 * Math.min(1, (elev - 1400) / 200) : 1 + .6 * Math.min(1, (elev - 800) / 200); return { ...raw, p: raw.p.map(x => x * by), ...(raw.sn && { sn: raw.sn.map(x => x * by) }) };
}
// NOAA's own estimate of the snow on the ground today, on a 1 km map of the lower 48 and southern Canada: { swe [mm of water], depth [cm] } or null.
const NOAA = 'https://mapservices.weather.noaa.gov/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer/identify?';
export async function noaa(lat, lon) {
  try {
    const j = await get(NOAA + new URLSearchParams({ geometry: `${lon.toFixed(5)},${lat.toFixed(5)}`, geometryType: 'esriGeometryPoint', sr: 4326, layers: 'all:3,7', tolerance: 1, mapExtent: [lon - .5, lat - .5, lon + .5, lat + .5].join(), imageDisplay: '400,400,96', returnGeometry: false, f: 'json' }));
    const v = id => Number(j.results.find(r => r.layerId === id)?.attributes['Service Pixel Value'] ?? NaN), depth = v(3) * 100, swe = v(7);
    return swe >= 0 && depth >= 0 ? { swe, depth } : null;
  } catch { return null; }
}
// What to multiply all of the winter's snow by, so that the snow on the ground today is 7 parts ours and 3 parts NOAA's. Only tested with PRISM.
// raw is the hourly weather with snow [mm of water] in it, days comes from local(), and gauge makes up for snow that gauges miss.
export function mix(raw, days, elev, theirs, tz, gauge = 1.09) {
  const by = new Map(), above = elev - raw.elev; let ours = 0, last = null;
  raw.t.forEach((t, i) => { const d = iso(t + tz * H); by.has(d) ? by.get(d).push(i) : by.set(d, [i]); });
  for (const [d, ix] of by) {
    const at = k => ix.map(i => raw[k][i]), ta = at('ta'), p = at('p'), snow = at('snow'), t = ta.reduce((a, b) => a + b, 0) / ta.length - 6.5 * above / 1000;
    const water = last != null && days[d] ? (days[d].fall - last) * 25.4 * gauge : p.reduce((a, b) => a + b, 0) * higher(elev, raw.elev); last = days[d]?.fall ?? null;
    ours = Math.max(0, ours + water * dayShare(ta, p, snow, above) - .5 * Math.max(0, t));
  }
  return ours > 0 && theirs ? Math.min(2, .7 + .3 * theirs.swe / ours) : 1;
}
// How far off the same simple reckoning is at a snow station: the snow water its pillow holds today over what its own rain, snow and
// temperature would leave there. On mild coasts too much of a storm counts as snow, and this shows by how much. Multiply the winter's rain
// and snow at points near the station by it. Tested in Alaska with each of 13 stations hidden in turn (README, Snowpack tab).
// station is one entry from stations(), raw the hourly weather with sn [mm of water that fell as snow]. 1 when the station has no pillow today.
export function pillow(raw, station, tz) {
  const by = new Map(), up = station.elev - raw.elev, days = station.days; let snow = 0, last = null;
  raw.t.forEach((t, i) => { const d = iso(t + tz * H); by.has(d) ? by.get(d).push(i) : by.set(d, [i]); });
  for (const [d, ix] of by) {
    const b = days[d], a = days[iso(Date.parse(d) - DAY)]; let w = 0, T = 0, mean = 0, all = 0, white = 0;
    for (const i of ix) { const k = raw.p[i] + .002, t = raw.ta[i] - 5 * up / 1000; w += k; T += k * t; mean += t / ix.length; all += raw.p[i]; white += raw.sn[i]; }
    const own = b?.avg == null ? null : (b.avg - 32) / 1.8, fix = own == null ? 0 : Math.max(-8, Math.min(8, own - mean));
    let water = all;
    if (a?.fall != null && b?.fall != null) { const gain = a.water != null && b.water != null && (own == null || own < 1) ? b.water - a.water : 0, x = Math.max(0, b.fall - a.fall, gain); if (x < 8) water = x * 25.4; }
    snow = Math.max(0, snow + water * snowShare(T / w + fix, white / Math.max(all, .05), up) - .5 * Math.max(0, mean + fix));
    if (b?.water != null) last = { t: Date.parse(d), ratio: (b.water * 25.4 + 20) / (snow + 20) };
  }
  return last && raw.t.at(-1) - last.t < 4 * DAY ? Math.max(.3, Math.min(3, last.ratio)) : 1;
}
