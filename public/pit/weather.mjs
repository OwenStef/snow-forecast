// Gets what the model needs for one point, straight from the reader's browser: hourly weather from Open-Meteo, daily snow,
// water and temperature from SNOTEL, and the height of the ground. Nothing passes through our refresh or uses its daily limit.
import { forcing } from './forcing.mjs';
import { local, pillow } from './local.mjs';
import { place } from './places.mjs';
import { point } from './terrain.mjs';
const DAY = 864e5, NOW = 'https://api.open-meteo.com/v1/', PAST = 'https://historical-forecast-api.open-meteo.com/v1/', SNOTEL = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?';
const iso = t => new Date(t).toISOString().slice(0, 10);
const get = async (url, tries = 2) => { for (;;) { try { const r = await fetch(url), j = await r.json(); if (!r.ok) throw new Error(j.reason ?? r.status); return j; } catch (e) { if (!--tries) throw e; await new Promise(ok => setTimeout(ok, 1500)); } } };
export const km = (a, b, c, d) => Math.hypot((a - c) * 111.2, (b - d) * 111.2 * Math.cos(a * Math.PI / 180));
// The ground at a point: height, steepness and the way it faces. When the finer map does not answer, a 90 m grid does.
export async function ground(lat, lon, fine = point) { try { return await fine(lat, lon); } catch { return coarse(lat, lon); } }
async function coarse(lat, lon) {
  const s = 90 / 111200, e = s / Math.cos(lat * Math.PI / 180), P = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]];
  const { elevation: z } = await get(`${NOW}elevation?latitude=${P.map(p => (lat + p[0] * s).toFixed(5))}&longitude=${P.map(p => (lon + p[1] * e).toFixed(5))}`);
  const north = (z[1] - z[2]) / 180, east = (z[3] - z[4]) / 180;
  return { elev: z[0], slope: Math.atan(Math.hypot(north, east)) * 180 / Math.PI, aspect: (Math.atan2(-east, -north) * 180 / Math.PI + 360) % 360 };
}
// October 1, or April 1 south of the equator.
export const seasonStart = (now, lat = 45) => { const m = lat < 0 ? 3 : 9, d = new Date(now), y = d.getUTCFullYear() - (d.getUTCMonth() < m); return Date.UTC(y, m, 1); };
export async function hourly(lat, lon, now = Date.now()) {
  const from = seasonStart(now, lat), host = now - from < 90 * DAY ? NOW + 'forecast' : PAST + 'forecast';
  const j = await get(`${host}?latitude=${lat.toFixed(5)}&longitude=${lon.toFixed(5)}&elevation=nan&cell_selection=nearest&models=ecmwf_ifs&start_date=${iso(from)}&end_date=${iso(now)}&wind_speed_unit=ms&timeformat=unixtime&hourly=temperature_2m,dew_point_2m,precipitation,snowfall_water_equivalent,shortwave_radiation,cloud_cover,wind_speed_10m,wind_direction_10m`), h = j.hourly;
  let n = h.time.findLastIndex(t => t * 1000 <= now) + 1;
  const V = { ta: 'temperature_2m', td: 'dew_point_2m', p: 'precipitation', sw: 'shortwave_radiation', cc: 'cloud_cover', vw: 'wind_speed_10m', dw: 'wind_direction_10m' };
  const raw = { t: h.time.slice(0, n).map(t => t * 1000), elev: j.elevation };
  for (const [k, name] of Object.entries(V)) {
    const v = h[name].slice(0, n), gaps = v.filter(x => x == null).length; if (gaps > n * .02) throw new Error('The weather archive has gaps for this point.');
    for (let i = 0; i < n; i++) v[i] ??= v[i - 1] ?? v.find(x => x != null); // a missing hour takes the one before it
    raw[k] = v;
  }
  // How much of it was snow. Without that, the snow model goes by temperature alone.
  const sn = h.snowfall_water_equivalent?.slice(0, n); if (sn?.some(x => x != null)) raw.sn = sn.map((x, i) => Math.min(raw.p[i], x ?? 0));
  return raw;
}
// The nearest stations, with their days. A station that does not answer is left out.
export async function stations(list, lat, lon, now = Date.now()) {
  const near = list.map(([id, name, a, o, elev]) => ({ id, name, elev, km: km(lat, lon, a, o) })).filter(s => s.km < 25).sort((a, b) => a.km - b.km).slice(0, 4);
  if (!near.length) return [];
  const j = await get(SNOTEL + new URLSearchParams({ stationTriplets: near.map(s => s.id).join(), elements: 'WTEQ,PREC,TAVG,SNWD', duration: 'DAILY', beginDate: iso(seasonStart(now)), endDate: iso(now) })), K = { WTEQ: 'water', PREC: 'fall', TAVG: 'avg', SNWD: 'depth' };
  for (const s of near) { s.days = {}; for (const e of j.find(x => x.stationTriplet === s.id)?.data ?? []) for (const v of e.values) if (v.value != null) (s.days[v.date.slice(0, 10)] ??= {})[K[e.stationElement.elementCode]] = v.value; }
  return near.filter(s => Object.values(s.days).filter(d => d.fall != null).length > 5);
}
// The best daily rain and snow for a point, where there is something better than one weather model: a map drawn from gauges, or in
// Canada an average of weather models. It counts as a gauge 2 km away. Gauges miss some
// snow in wind. The map was raised 12% for that until the sky's heat was put right (sky() below). Now its own numbers give the right depth.
// Austria's map keeps the 12% because it has no fix to the sky's heat: that is how the Alps were scored.
export async function map(lat, lon, elev, now = Date.now()) { const m = await local(lat, lon, elev, seasonStart(now, lat), now); return m && { ...m, km: 2, ...(m.id === 'spartacus' && { more: 1.12 }) }; }
// Options for forcing() at a point. An overcast sky counted as .976 of a perfect emitter gives the snow 20 W/m2 too much heat at three NOAA
// stations with this cloud data, so snow melted too early. .88 is close (research/snowpack-physics). It is used in
// interior British Columbia and the Canadian Rockies too, where it took the depth miss on 266 pits from 26% to 22%. Elsewhere it did
// not help: in the Alps the weather model's nights are 3 to 5 C too cold, and the old number makes up for that (research/local-data).
export const sky = (lat, lon) => /^(us|interior|rockies)$/.test(place(lat, lon)) ? { overcast: .88 } : {};
// In Alaska the nearest station's own snow says how much too much, or too little, the season's snow comes out there. Everything measured
// nearby is multiplied by that. Not used elsewhere, where correcting to nearby stations did not help.
export function gaugesFor(gauges, near, raw, lat, lon, tz) {
  const all = gauges ? [gauges, ...near] : near; if (!near.length || !raw.sn || place(lat, lon) !== 'alaska') return all;
  const by = pillow(raw, near[0], tz); return all.map(s => ({ ...s, more: (s.more ?? 1) * by }));
}
export { forcing };
