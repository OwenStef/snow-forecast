// Fetches every source, tolerates any of them failing, and returns one plain object for the page.
import { GAUGES } from './gauges.mjs';
import { ALSO, REGIONS, MODELS, NEAR, LONG, GUIDES, WEIGHTS, GUSTS, LOWS, HIGHS, ADD, SWING, AIR } from './places.mjs';
import { program } from './own.mjs';
import { wall } from './clock.mjs';
import './public/extras.js';

export { wall };

export const DAYS = 15, BLOCKS = DAYS * 2;      // block 0 = 6am-6pm on day 0, block 1 = 6pm-6am, ...
const HOUR = 3600e3, LAPSE = 0.0065; // deg C per metre
const M = 0.3048, round = (x, d = 1) => x == null || !isFinite(x) ? null : +x.toFixed(d);
const cToF = c => c * 9 / 5 + 32;

export async function get(url, type = 'json') {
  let err;
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(url, { headers: { 'User-Agent': 'storm-sense/1.0', Accept: type === 'json' ? 'application/json' : '*/*' }, signal: AbortSignal.timeout(30000) });
      if (r.ok) return await r[type]();
      err = new Error(`HTTP ${r.status} ${(await r.text()).slice(0, 160)}`);
      if (r.status < 500 && r.status !== 429) break;
    } catch (e) { err = e; }
    await new Promise(s => setTimeout(s, 3000 * (i + 1) ** 2));
  }
  throw err;
}

export const dayZero = (now, tz) => { const w = wall(now, tz) - 6 * HOUR; return w - w % (24 * HOUR) + 6 * HOUR; };

// Share of precipitation falling as snow, and inches of snow per inch of water, from air temperature (C).
// thaw = the region's rule for wet snow near freezing (THAW in places.mjs). At -3 C and colder both rules are the same.
export const RAIN = 2.5, THAW_RAIN = 2;
export const snowShare = (t, thaw) => Math.min(1, Math.max(0, ((thaw ? THAW_RAIN : RAIN) - t) / 2));
export const snowRatio = (t, thaw) => thaw && t > -3 ? Math.max(5, 9 - 2.65 / 3 * t) : Math.min(18, Math.max(8, 10 - 0.55 * t));
// Wet bulb temperature (C): air temperature (C) corrected for humidity (%), at a height in feet.
export const wetBulb = (t, rh, ft) => {
  const es = x => 6.112 * Math.exp(17.67 * x / (x + 243.5)), p = 1013.25 * (1 - 2.25577e-5 * ft * M) ** 5.25588;
  const e = es(t) * Math.min(100, Math.max(1, rh)) / 100;
  let lo = t - 30, hi = t;
  for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; es(m) - 0.000665 * (1 + 0.00115 * m) * p * (t - m) > e ? hi = m : lo = m; }
  return (lo + hi) / 2;
};
// The snow level (ft): the height where wet bulb is 1 C. c = air temperature at mid-mountain, drop = how far wet bulb sits
// below it (nwsDrop). Where humidity isn't known, drop is missing and this is the height where air is 1 C.
// Only the line uses humidity. On two past winters it told rain from snow better at airports, but the same rule did not
// pass for snow totals, so snowShare stays on air temperature.
const snowLevel = (mid, c, drop) => mid + (c - (drop ?? 0) - 1) / LAPSE / M;
export const snowInches = (mm, t, thaw) => mm / 25.4 * snowShare(t, thaw) * snowRatio(t, thaw);

// One model at one resort: hourly precipitation and mid-mountain temperature into 12-hour blocks.
// scale corrects a region where every model is too wet or too dry (SCALE in places.mjs). drop = nwsDrop, for the snow level.
export function toBlocks(h, resort, start, nowWall, scale = 1, drop = null, thaw = false) {
  const mk = () => Array(BLOCKS).fill(null);
  const out = { snow: { base: mk(), mid: mk(), summit: mk() }, liquid: mk(), lo: mk(), hi: mk(), wind: mk(), gust: mk(), steady: mk(), level: mk() };
  const acc = Array.from({ length: BLOCKS }, () => ({ n: 0, base: 0, mid: 0, summit: 0, liq: 0, t: [], w: [], g: [], lv: 0, lw: 0 }));
  h.time.forEach((iso, i) => {
    // Precipitation at a timestamp is the total for the hour that ends then.
    const t = Date.parse(iso + 'Z') - HOUR, b = Math.floor((t - start) / (12 * HOUR));
    if (b < 0 || b >= BLOCKS || t + HOUR <= nowWall) return;
    const c = h.temperature_2m?.[i], a = acc[b];
    let p = h.precipitation?.[i];
    if (p == null || c == null) return;
    p *= scale;
    a.n++; a.liq += p; a.t.push(c);
    for (const e of ['base', 'mid', 'summit']) a[e] += snowInches(p, c - (resort[e] - resort.mid) * M * LAPSE, thaw);
    const lv = snowLevel(resort.mid, c, drop?.[Math.round((t - start) / HOUR)]), w = p + 0.01;
    a.lv += lv * w; a.lw += w;
    if (h.wind_speed_10m?.[i] != null) a.w.push(h.wind_speed_10m[i]);
    if (h.wind_gusts_10m?.[i] != null) a.g.push(h.wind_gusts_10m[i]);
  });
  acc.forEach((a, b) => {
    const s = start + b * 12 * HOUR, hours = Math.min(12, (s + 12 * HOUR - nowWall) / HOUR);
    if (hours <= 0 && acc[b + 1]?.n) { for (const e of ['base', 'mid', 'summit']) out.snow[e][b] = 0; return; } // already over
    if (!a.n || a.n < hours * 0.8) return;
    for (const e of ['base', 'mid', 'summit']) out.snow[e][b] = round(a[e], 2);
    out.liquid[b] = round(a.liq / 25.4, 2);
    out.lo[b] = Math.round(cToF(Math.min(...a.t))); out.hi[b] = Math.round(cToF(Math.max(...a.t)));
    out.wind[b] = a.w.length ? Math.round(a.w.reduce((x, y) => x + y) / a.w.length) : null;
    out.gust[b] = a.g.length ? Math.round(Math.max(...a.g)) : null;
    out.steady[b] = a.g.length ? round(a.g.reduce((x, y) => x + y) / a.g.length, 1) : null; // the average gust, for the chance of lift holds
    out.level[b] = Math.round(Math.max(0, a.lv / a.lw) / 100) * 100;
  });
  return out;
}

// The same average hour by hour, for the storm view. list = [[model id, its hourly response, its 12-hour blocks]].
// Only models that count in a 12-hour block count in its hours, so the hours add up to the totals shown
// elsewhere, within about 2%. Past 36 hours several models only give 3 to 6 hour steps, which Open-Meteo spreads evenly.
// rain = the temperature (C) from which no snow counts, where that is not 2.5. agree = percent of the models with snow at mid-mountain in that hour. Hours already over are null.
export const HOURS = 24 * 7;
export function byHour(list, resort, start, nowWall, weights, scale = 1, drop = null, air = weights, thaw = false) {
  const mk = () => Array(HOURS).fill(null), out = { rain: thaw ? THAW_RAIN : undefined, snow: { base: mk(), mid: mk(), summit: mk() }, water: mk(), temp: mk(), level: mk(), gust: mk(), agree: mk() };
  const acc = Array.from({ length: HOURS }, () => ({ w: 0, n: 0, base: 0, mid: 0, summit: 0, liq: 0, t: 0, g: 0, gw: 0, yes: 0 }));
  for (const [id, h, blocks] of list) h.time.forEach((iso, k) => {
    const t = Date.parse(iso + 'Z') - HOUR, i = Math.round((t - start) / HOUR), a = acc[i], p = h.precipitation?.[k] * scale, c = h.temperature_2m?.[k];
    if (!a || t + HOUR <= nowWall || !isFinite(p) || h.precipitation[k] == null || c == null || blocks.snow.mid[Math.floor(i / 12)] == null) return;
    const w = weight(id, Math.floor(i / 24) + 1, weights);
    a.w += w; a.n++; a.liq += w * p; a.t += c;
    for (const e of ['base', 'mid', 'summit']) a[e] += w * snowInches(p, c - (resort[e] - resort.mid) * M * LAPSE, thaw);
    if (snowInches(p, c, thaw) >= 0.01) a.yes++;
    if (h.wind_gusts_10m?.[k] != null) { const q = gustWeight(id, Math.floor(i / 24) + 1, air); a.g += q * h.wind_gusts_10m[k]; a.gw += q; }
  });
  acc.forEach((a, i) => {
    if (!a.n) return;
    const c = a.t / a.n;
    for (const e of ['base', 'mid', 'summit']) out.snow[e][i] = round(a[e] / a.w, 2);
    out.water[i] = round(a.liq / a.w / 25.4, 2); out.temp[i] = Math.round(cToF(c)); out.gust[i] = a.gw ? Math.round(a.g / a.gw) : null;
    out.level[i] = Math.round(Math.max(0, snowLevel(resort.mid, c, drop?.[i])) / 100) * 100; out.agree[i] = Math.round(a.yes / a.n * 100);
  });
  return out;
}

export function average(lists) {
  return Array.from({ length: BLOCKS }, (_, b) => {
    const v = lists.map(l => l[b]).filter(x => x != null);
    return v.length ? v.reduce((x, y) => x + y) / v.length : null;
  });
}

// The snow average. by = { model id: list of 12-hour amounts }. weights = the region's list in WEIGHTS: models that did better
// there count more through day 4, or on day 1 only. A model with no value is left out and the others share its weight.
export const weight = (id, day, weights) => day <= 4 ? WEIGHTS[weights]?.[id]?.[day === 1 ? 0 : 1] ?? 1 : 1;
// The same for gusts, lows and daytime highs. air = the region's line in AIR, which says through which day each list is used.
const airWeight = (kind, list) => (id, day, air) => day <= (AIR[air]?.[kind] ?? 0) ? list[id] ?? 1 : 1;
export const gustWeight = airWeight('gust', GUSTS), lowWeight = airWeight('low', LOWS), highWeight = airWeight('high', HIGHS);
// The high of the day. by = each model's 12-hour highs, lows = the averaged 12-hour lows. Only the 6 AM to 6 PM blocks were checked, so
// nights keep the equal average. The day's low is the lower of the day and the night after it, which comes closest to a midnight to midnight low.
export function highs(by, air, lows = []) {
  const even = blend(by, null), up = blend(by, air, highWeight), last = AIR[air]?.high ?? 0, swing = AIR[air]?.swing ?? 0;
  return even.map((x, b) => {
    if (x == null || b % 2 || (b >> 1) >= last) return x;
    const low = Math.min(...[lows[b], lows[b + 1]].filter(v => v != null));
    return up[b] + ((b >> 1) < swing && Number.isFinite(low) ? SWING.start + SWING.share * Math.max(0, up[b] - low) : ADD);
  });
}
export function blend(by, weights, count = weight) {
  return Array.from({ length: BLOCKS }, (_, b) => {
    let v = 0, w = 0;
    for (const [id, list] of Object.entries(by)) if (list[b] != null) { const k = count(id, (b >> 1) + 1, weights); v += k * list[b]; w += k; }
    return w ? v / w : null;
  });
}

// What the grading needs: one model's water and snow water (inches) at a snow station, for each of the next 7 whole
// station days. SNOTEL days run midnight to midnight, standard time. first = start of the first one, in ms UTC. fresh adds inches of new snow.
export const LEADS = 7;
export function stationDays(h, utcOffset, midFt, stationFt, first, fresh = false) {
  const sum = Array.from({ length: LEADS }, () => [0, 0, 0, 0]);
  h.time.forEach((iso, i) => {
    const d = Math.floor((Date.parse(iso + 'Z') - utcOffset * 1000 - HOUR - first) / (24 * HOUR)), p = h.precipitation?.[i], c = h.temperature_2m?.[i];
    if (d < 0 || d >= LEADS || p == null || c == null) return;
    const s = sum[d]; s[0]++; s[1] += p / 25.4; s[2] += p / 25.4 * snowShare(c - (stationFt - midFt) * M * LAPSE); s[3] += snowInches(p, c - (stationFt - midFt) * M * LAPSE);
  });
  return sum.map(([n, p, w, s]) => n === 24 ? [round(p, 2), round(w, 2), ...fresh ? [round(s, 1)] : []] : null);
}
export const nextStationDay = (now, zone = -8) => { const t = now + zone * HOUR; return t - t % (24 * HOUR) + 24 * HOUR - zone * HOUR; };

// What "what actually fell" is compared with: the average for each hour of the next whole station day, at the station's height.
// Rain and snow are in inches, gusts in mph. list = [[model id, its hourly response, seconds from UTC]].
export function nextDay(list, midFt, stationFt, first, weights, scale = 1, air = weights) {
  const acc = Array.from({ length: 24 }, () => ({ w: 0, snow: 0, water: 0, g: 0, gw: 0 }));
  for (const [id, h, offset] of list) h.time.forEach((iso, k) => {
    const a = acc[Math.round((Date.parse(iso + 'Z') - offset * 1000 - HOUR - first) / HOUR)], p = h.precipitation?.[k], c = h.temperature_2m?.[k];
    if (!a || p == null || c == null) return;
    const w = weight(id, 1, weights);
    a.w += w; a.water += w * p * scale / 25.4; a.snow += w * snowInches(p * scale, c - (stationFt - midFt) * M * LAPSE);
    if (h.wind_gusts_10m?.[k] != null) { const q = gustWeight(id, 1, air); a.g += q * h.wind_gusts_10m[k]; a.gw += q; }
  });
  return { snow: acc.map(a => a.w ? round(a.snow / a.w, 2) : null), water: acc.map(a => a.w ? round(a.water / a.w, 3) : null), gust: acc.map(a => a.gw ? Math.round(a.g / a.gw) : null) };
}

const seconds = d => { const m = d.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/) || []; return (+(m[1] || 0) * 24 + +(m[2] || 0)) * 3600 + +(m[3] || 0) * 60; };
// Weather Service grid values cover variable intervals; spread each evenly over its hours.
export function nwsSnow(layer, start, now, tz) {
  const sum = Array(BLOCKS).fill(0), n = Array(BLOCKS).fill(0);
  for (const { validTime, value } of layer?.values || []) {
    const [a, d] = validTime.split('/'), hrs = Math.max(1, Math.round(seconds(d) / 3600)), t0 = Date.parse(a);
    for (let i = 0; i < hrs; i++) {
      const t = t0 + i * HOUR, b = Math.floor((wall(t, tz) - start) / (12 * HOUR));
      if (t + HOUR <= now || b < 0 || b >= BLOCKS || value == null) continue;
      sum[b] += value / 25.4 / hrs; n[b]++;
    }
  }
  return sum.map((s, b) => { const need = Math.min(12, (start + (b + 1) * 12 * HOUR - wall(now, tz)) / HOUR); return need <= 0 && n[b + 1] ? 0 : n[b] && n[b] >= need * 0.8 ? round(s, 2) : null; });
}

// The Weather Service's own snow level (ft), wind (mph, and the degrees it blows from) and cloud (%), hour by hour from `start`.
// Hours it does not cover are null, and a layer it leaves out is missing.
export const NWS_HOURS = 24 * 5;
export function nwsHours(p, start, tz) {
  const out = {}, mph = v => Math.round(v / 1.609344);
  for (const [name, layer, f] of [['level', 'snowLevel', v => Math.round(v / M / 100) * 100], ['wind', 'windSpeed', mph], ['gust', 'windGust', mph], ['dir', 'windDirection', Math.round], ['sky', 'skyCover', Math.round]]) {
    const list = Array(NWS_HOURS).fill(null);
    for (const { validTime, value } of p[layer]?.values || []) {
      const [a, d] = validTime.split('/'), from = Math.round((wall(Date.parse(a), tz) - start) / HOUR);
      if (value != null) for (let i = Math.max(0, from); i < Math.min(NWS_HOURS, from + Math.max(1, Math.round(seconds(d) / 3600))); i++) list[i] = f(value);
    }
    if (list.some(v => v != null)) out[name] = list;
  }
  return Object.keys(out).length ? out : null;
}

// How far wet bulb sits below air temperature (C), hour by hour from `start`, from the Weather Service's temperature and
// humidity, which reach about 7 days ahead. Later hours are null. Very dry hours stop at 3 C: they are rarely the ones with
// rain or snow, and would drag the line far down between storms.
export function nwsDrop(p, start, tz) {
  const ft = p.elevation?.value / M, read = layer => {
    const list = Array(BLOCKS * 12).fill(null);
    for (const { validTime, value } of layer?.values || []) {
      const [a, d] = validTime.split('/'), from = Math.round((wall(Date.parse(a), tz) - start) / HOUR);
      if (value != null) for (let i = Math.max(0, from); i < Math.min(list.length, from + Math.max(1, Math.round(seconds(d) / 3600))); i++) list[i] = value;
    }
    return list;
  };
  const t = read(p.temperature), rh = read(p.relativeHumidity);
  return t.map((c, i) => c == null || rh[i] == null || !isFinite(ft) ? null : Math.min(3, c - wetBulb(c, rh[i], ft)));
}

export async function pool(items, size, fn) {
  const out = []; let i = 0;
  await Promise.all(Array.from({ length: size }, async () => { while (i < items.length) { const k = i++; out[k] = await fn(items[k]); } }));
  return out;
}

export const miles = (a, b) => Math.hypot(a.lat - b.latitude, (a.lon - b.longitude) * Math.cos(a.lat * Math.PI / 180)) * 69;
// Closest snow station within 15 miles, counting 100 ft of height difference as one mile.
export function nearest(r, list) {
  const score = s => miles(r, s) + Math.abs(s.elevation - r.mid) / 100;
  return list.filter(s => miles(r, s) < 15).sort((a, b) => score(a) - score(b))[0];
}
// A backcountry spot shows up to three stations within 20 miles, the closest match first.
export function around(r, list) {
  const score = s => miles(r, s) + Math.abs(s.elevation - r.mid) / 100;
  return list.filter(s => miles(r, s) < 20).sort((a, b) => score(a) - score(b)).slice(0, 3);
}
export function inside(r, geometry) {
  const polys = geometry?.type === 'Polygon' ? [geometry.coordinates] : geometry?.type === 'MultiPolygon' ? geometry.coordinates : [];
  return polys.some(rings => rings.reduce((odd, ring) => {
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [x, y] = ring[i], [u, v] = ring[j];
      if ((y > r.lat) !== (v > r.lat) && r.lon < (u - x) * (r.lat - y) / (v - y) + x) odd = !odd;
    }
    return odd;
  }, false));
}
// Adds each station's newest hourly reading: { at, temp, low, high, depth, day }, where day is the change in depth over 24 hours.
async function latest(out, used, now) {
  const stamp = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' '), q = new URLSearchParams({ stationTriplets: [...used.keys()].join(), elements: 'TOBS,SNWD', duration: 'HOURLY', beginDate: stamp(now - 36 * HOUR), endDate: stamp(now) });
  for (const s of await get(`${AWDB}data?${q}`)) if (out[s.stationTriplet]) out[s.stationTriplet].hourly = reading(s.data, used.get(s.stationTriplet).dataTimeZone ?? -8, now);
}
// The Northeast has no SNOTEL. Weather Service observers there report snow depth once a day, most of them around 7am.
// The stations are the same shape as SNOTEL's, without water or hourly readings.
const IEM = 'https://mesonet.agron.iastate.edu/api/1/';
// Some are named after an observer's mailing address: keep only the town.
const title = name => { const s = name.replace(/^P\.?O\.? Box( \d+| at)?\s+/i, '').replace(/\s+(NH|ME|VT|MA|NY)$/i, ''); return s === s.toUpperCase() ? s.toLowerCase().replace(/\b[a-z]/g, c => c.toUpperCase()) : s; };
export async function observers(resorts, nowWall) {
  const nets = ['NH', 'ME', 'VT', 'MA', 'NY'].map(s => s + '_COOP'), day = d => new Date(nowWall - d * 24 * HOUR).toISOString().slice(0, 10), depth = {};
  const places = (await pool(nets, 2, n => get(`${IEM}network/${n}.json`))).flatMap(x => x.data);
  await pool(nets.flatMap(n => [8, 7, 2, 1, 0].map(d => [n, day(d)])), 2, async ([n, date]) => {
    for (const x of (await get(`${IEM}daily.json?network=${n}&date=${date}`)).data) if (x.snowd != null && x.snowd >= 0) (depth[x.station] ??= []).push([date, Math.round(x.snowd)]);
  });
  const all = places.filter(p => p.elevation > -100 && depth[p.id]?.some(v => v[0] >= day(2))).map(p => ({ ...p, stationTriplet: p.id, elevation: Math.round(p.elevation / M) })), out = {};
  for (const r of resorts) {
    const near = around(r, all);
    if (near.length) r.station = near[0].id;
    r.stations = near.map(s => ({ id: s.id, miles: Math.round(miles(r, s)) }));
    for (const s of near) out[s.id] = { name: title(s.name), elevation: s.elevation, depth: depth[s.id].sort((a, b) => a[0] < b[0] ? -1 : 1), water: null, normal: null };
  }
  if (!Object.keys(out).length) throw new Error('no reports here');
  return out;
}
export function reading(data, zone, now) {
  const el = c => (data.find(d => d.stationElement.elementCode === c)?.values ?? []).filter(v => v.value != null).map(v => [Date.parse(v.date.replace(' ', 'T') + 'Z') - zone * HOUR, v.value]).filter(v => v[0] <= now && now - v[0] <= 30 * HOUR);
  const t = el('TOBS'), d = el('SNWD'), last = t.at(-1), deep = d.at(-1);
  if (!last || now - last[0] > 12 * HOUR) return null; // too old to call current
  const day = t.filter(v => last[0] - v[0] < 24 * HOUR).map(v => v[1]), before = deep && d.find(v => v[0] === deep[0] - 24 * HOUR);
  return { at: new Date(last[0]).toISOString(), temp: Math.round(last[1]), low: Math.round(Math.min(...day)), high: Math.round(Math.max(...day)), depth: deep?.[1] ?? null, day: before ? deep[1] - before[1] : null };
}
const once = fn => { let p; return () => p ??= fn(); };
const AWDB = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/';

// Lookups that cover every region are shared, so each is fetched once per refresh.
export const shared = () => ({
  stations: once(() => get(`${AWDB}stations?stationTriplets=${encodeURIComponent('*:*:SNTL')}&activeOnly=true`)),
  avalanche: once(() => get('https://api.avalanche.org/v2/public/products/map-layer')),
  program: program(),
});

const VARS = ['temperature_2m', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m'];
// A combined response names each series variable_model.
export const pick = (hourly, id) => Object.fromEntries([['time', hourly.time], ...VARS.map(v => [v, hourly[`${v}_${id}`]])]);

// The result's `hours` go in a file of their own, which only ski area and day pages load. `evening` is saved by fell.mjs.
// track, if given, collects each station's forecast for grading.
export async function build(region, common = shared(), log = () => {}, track = null) {
  const { tz, abroad } = region, canada = region.id.startsWith('canada'), asked = MODELS.filter(m => !abroad || !NEAR.includes(m.id));
  const now = Date.now(), nowWall = wall(now, tz), start = dayZero(now, tz), sources = [];
  const attempt = async (id, name, by, url, fn) => {
    try { const v = await fn(); sources.push({ id, name, by, url, ok: true }); return v; }
    catch (e) { log(`${region.id}, ${name}: ${e.message}`); sources.push({ id, name, by, url, ok: false, error: 'No data on this refresh' }); return null; }
  };
  const resorts = region.resorts.map(r => ({ ...r, models: {}, nws: null, guide: GUIDES[r.id] }));
  const raw = {}, hourly = {}, official = {}, drops = {}, { west, weights, air } = region;

  // One request for every model costs less than half of one request each: Open-Meteo counts
  // variables x models / 10 for each place, more past 14 days (LONG in places.mjs). The daily sum is in places.mjs. If it fails, ask for each model alone.
  const ask = async ids => {
    const q = new URLSearchParams({
      latitude: resorts.map(r => r.lat).join(), longitude: resorts.map(r => r.lon).join(), elevation: resorts.map(r => Math.round(r.mid * M)).join(),
      hourly: VARS.join(), models: ids.join(), timezone: tz, wind_speed_unit: 'mph', forecast_days: ids.some(id => LONG.includes(id)) ? '16' : '14',
    });
    const own = await common.program?.(region, q, resorts.length, ids);
    if (!own && common.ownOnly) throw new Error("no answer from Open-Meteo's own program");
    const j = own ?? await get('https://api.open-meteo.com/v1/forecast?' + q);
    return Array.isArray(j) ? j : [j];
  };
  const batch = long => ask(asked.filter(m => LONG.includes(m.id) === long).map(m => m.id)).catch(e => { log(`${region.id}, combined request: ${e.message}`); return null; });
  const combined = batch(true).then(async far => ({ far, near: await batch(false) }));
  const models = combined.then(both => pool(asked, 2, m => attempt(m.id, m.name, m.by, 'https://open-meteo.com/', async () => {
    const all = both[LONG.includes(m.id) ? 'far' : 'near'], got = all ?? await ask([m.id]), list = got.map(x => all ? pick(x.hourly, m.id) : x.hourly);
    hourly[m.id] = list.map((h, i) => ({ h, offset: got[i].utc_offset_seconds }));
    await nws; // for the humidity. Missing in Canada and abroad, and attempt() never throws
    raw[m.id] = list.map((h, i) => toBlocks(h, resorts[i], start, nowWall, region.scale, drops[resorts[i].id], region.thaw));
    if (!raw[m.id].some(x => x.snow.mid.some(v => v != null))) { delete raw[m.id]; throw new Error('no usable values'); }
  })));

  let nws, alerts, discussions;
  if (!canada && !abroad) {
    const zones = new Set(), offices = new Set();
    nws = attempt('nws', 'National Weather Service', 'US government forecasters', 'https://www.weather.gov/', async () => {
      let good = 0;
      await pool(resorts, 4, async r => {
        try {
          const p = (await get(`https://api.weather.gov/points/${r.lat},${r.lon}`)).properties;
          r.zones = [p.forecastZone, p.county].filter(Boolean).map(u => u.split('/').pop());
          if (p.forecastZone) zones.add(r.zones[0]);
          if (p.cwa) offices.add(p.cwa);
          const [g, f] = await Promise.all([get(p.forecastGridData), get(p.forecast)]);
          r.nws = {
            snow: nwsSnow(g.properties.snowfallAmount, start, now, tz), elevation: Math.round(g.properties.elevation.value / M),
            periods: f.properties.periods.map(x => ({ name: x.name, ends: x.endTime, temp: x.temperature, text: x.detailedForecast || x.shortForecast })),
          };
          official[r.id] = nwsHours(g.properties, start, tz);
          drops[r.id] = nwsDrop(g.properties, start, tz);
          good++;
        } catch (e) { log(`NWS ${r.name}: ${e.message}`); }
      });
      if (!good) throw new Error('no resort returned data');
    });
    alerts = nws.then(() => attempt('alerts', 'Weather alerts', 'National Weather Service', 'https://www.weather.gov/', async () => {
      if (!zones.size) throw new Error('no zones');
      const j = await get(globalThis.Extras.alertsUrl([...zones]));
      return globalThis.Extras.readAlerts(j);
    }));
    discussions = nws.then(() => attempt('afd', 'Forecast discussions', 'National Weather Service', 'https://www.weather.gov/', async () => {
      const out = (await pool([...offices], 3, async o => {
        try {
          const l = await get('https://api.weather.gov/products/types/AFD/locations/' + o);
          const p = await get('https://api.weather.gov/products/' + l['@graph'][0].id);
          return { office: o, issued: p.issuanceTime, text: p.productText };
        } catch (e) { log(`Discussion ${o}: ${e.message}`); return null; }
      })).filter(Boolean);
      if (!out.length) throw new Error('none returned');
      return out;
    }));
  }
  // Avalanche.org and SNOTEL cover only the US.
  const avalanche = abroad ? null : attempt('avalanche', 'Avalanche danger', 'Avalanche.org forecast centers', 'https://avalanche.org/', async () => {
    const j = await common.avalanche();
    const hits = j.features.filter(f => resorts.some(r => inside(r, f.geometry)));
    if (!hits.length) throw new Error('no forecast zone here');
    return hits.map(({ properties: p }) => ({ zone: p.name, center: p.center, danger: p.danger, advice: p.travel_advice, link: p.link }));
  });
  const stations = abroad ? null : region.id === 'bc-new-england' ? attempt('coop', 'Snow depth reports', 'Weather Service observers, collected by Iowa State University', 'https://mesonet.agron.iastate.edu/COOP/', () => observers(resorts, nowWall)) : attempt('snotel', 'SNOTEL snow stations', 'US Department of Agriculture', 'https://www.nrcs.usda.gov/', async () => {
    const all = await common.stations(), used = new Map();
    for (const r of resorts) {
      const near = region.touring ? around(r, all) : [nearest(r, all)].filter(Boolean);
      for (const s of near) used.set(s.stationTriplet, s);
      if (near.length) r.station = near[0].stationTriplet;
      if (region.touring) r.stations = near.map(s => ({ id: s.stationTriplet, miles: Math.round(miles(r, s)) }));
    }
    if (!used.size) throw new Error('no stations here');
    const day = d => new Date(nowWall - d * 24 * HOUR).toISOString().slice(0, 10), out = {};
    const data = await get(`${AWDB}data?stationTriplets=${encodeURIComponent([...used.keys()].join())}&elements=SNWD,WTEQ&duration=DAILY&beginDate=${day(8)}&endDate=${day(0)}&centralTendencyType=MEDIAN`);
    for (const s of data) {
      const m = used.get(s.stationTriplet);
      const el = c => s.data.find(d => d.stationElement.elementCode === c)?.values.filter(v => v.value != null) || [];
      const depth = el('SNWD'), w = el('WTEQ').at(-1);
      out[s.stationTriplet] = { name: m.name, elevation: m.elevation, depth: depth.map(v => [v.date, v.value]), water: w?.value ?? null, normal: w?.median ? Math.round(w.value / w.median * 100) : null };
    }
    if (region.touring) await latest(out, used, now).catch(e => log(`${region.id}, hourly stations: ${e.message}`));
    return out;
  });

  const [, , a, d, v, s] = await Promise.all([models, nws, alerts, discussions, avalanche, stations]);
  if (!Object.keys(raw).length) throw new Error('No forecast model could be reached');
  resorts.forEach((r, i) => {
    const all = Object.entries(raw).map(([id, x]) => [id, x[i]]).filter(([, x]) => x);
    r.models = Object.fromEntries(all.map(([id, x]) => [id, x.snow]));
    r.average = {};
    for (const e of ['base', 'mid', 'summit']) r.average[e] = blend(Object.fromEntries(all.map(([id, x]) => [id, x.snow[e]])), weights).map(x => round(x, 2));
    const mean = (f, n) => average(all.map(([, x]) => f(x))).map(x => round(x, n));
    // even and steady count every model the same. The lift warnings and chances were set on them.
    const lows = blend(Object.fromEntries(all.map(([id, x]) => [id, x.lo])), air, lowWeight);
    r.wx = { liquid: blend(Object.fromEntries(all.map(([id, x]) => [id, x.liquid])), weights).map(x => round(x, 2)), lo: lows.map(x => round(x, 0)), hi: highs(Object.fromEntries(all.map(([id, x]) => [id, x.hi])), air, lows).map(x => round(x, 0)), wind: mean(x => x.wind, 0), gust: blend(Object.fromEntries(all.map(([id, x]) => [id, x.gust])), air, gustWeight).map(x => round(x, 0)), even: mean(x => x.gust, 0), steady: mean(x => x.steady, 1), level: mean(x => x.level, 0).map(x => x == null ? null : Math.round(x / 100) * 100) };
    r.wx.lo = r.wx.lo.map((x, b) => x == null || r.wx.hi[b] == null ? x : Math.min(x, r.wx.hi[b])); // weighed differently, so on a flat day they could cross
  });
  const hours = { made: new Date(now).toISOString(), start: new Date(start).toISOString().slice(0, 10), hours: HOURS,
    areas: Object.fromEntries(resorts.map((r, i) => [r.id, byHour(Object.keys(raw).map(id => [id, hourly[id][i].h, raw[id][i]]), r, start, nowWall, weights, region.scale, drops[r.id], air, region.thaw)])) };
  for (const id in official) if (official[id]) hours.areas[id].nws = official[id];
  // The forecast for tomorrow at each place's station, kept so that it can be set beside what was measured there.
  const evening = {}, known = s && region.id !== 'bc-new-england' ? await common.stations() : [];
  resorts.forEach((r, i) => {
    const st = r.station && known.find(x => x.stationTriplet === r.station);
    if (!st) return;
    const first = nextStationDay(now, st.dataTimeZone);
    evening[r.id] = { station: r.station, from: new Date(first).toISOString(), ...nextDay(Object.keys(raw).map(id => [id, hourly[id][i].h, hourly[id][i].offset]), r.mid, st.elevation, first, weights, region.scale, air) };
  });
  if (track) {
    const seen = new Set(), ids = Object.keys(raw);
    // hour = when the station is read, if not at midnight. A day is named after the date it begins on.
    const follow = (i, station, elevation, zone, hour, fresh) => {
      const first = nextStationDay(now, zone - hour % 24), by = ids.map(id => stationDays(hourly[id][i].h, hourly[id][i].offset, resorts[i].mid, elevation, first, fresh));
      const mix = (d, k) => { let v = 0, w = 0; ids.forEach((id, n) => { const x = by[n][d]; if (x) { const q = weight(id, d + 1, weights); v += q * x[k]; w += q; } }); return w ? round(v / w, 2) : null; };
      track.push({ station, area: resorts[i].id, region: region.id, day: new Date(first + zone * HOUR).toISOString().slice(0, 10), models: Object.fromEntries(ids.map((id, n) => [id, by[n]])), app: Array.from({ length: LEADS }, (_, d) => mix(d, 0) == null ? null : [0, 1, ...fresh ? [2] : []].map(k => mix(d, k))) });
    };
    if (west) resorts.forEach((r, i) => {
      if (!r.station || seen.has(r.station)) return; // areas that share a station: the first one speaks for it
      seen.add(r.station);
      const st = known.find(x => x.stationTriplet === r.station);
      if (st) follow(i, r.station, st.elevation, st.dataTimeZone ?? -8, 0, false);
    });
    for (const g of GAUGES) if (g.region === region.id) { const i = resorts.findIndex(r => r.id === g.area); if (i >= 0) follow(i, g.id, g.elevation, g.zone, g.hour, true); }
  }
  const order = [...MODELS.map(m => m.id), 'nws', 'alerts', 'afd', 'snotel', 'coop', 'avalanche'];
  sources.sort((x, y) => order.indexOf(x.id) - order.indexOf(y.id));
  return { region: region.id, weighted: west, leans: !west && !!weights, air: AIR[air], scale: region.scale, thaw: region.thaw || undefined, abroad, touring: region.touring, every: region.every, name: region.name, tz, made: new Date(now).toISOString(), start: new Date(start).toISOString().slice(0, 10), models: MODELS.filter(m => raw[m.id]).map(({ id, name }) => ({ id, name })), sources, resorts, alerts: a, alertsAt: a ? new Date().toISOString() : undefined, discussions: d, avalanche: v, stations: s || {}, hours, evening };
}

// Is it time to fetch this region again? The West is fetched on every refresh, about 3 hours apart. Elsewhere it is due
// once a new slot has begun since the last forecast. Slots start at 3am local time, `every` hours apart, so even a
// refresh that runs a few hours late is there before the lifts open. A region that lacks a newly added ski area,
// or was made with another scale or snow rule, is always due. `every` is shorter for an extra refresh (SOONER in own.mjs).
export const lacks = (region, old) => !old?.resorts || (old.scale ?? 1) !== region.scale || !!old.thaw !== region.thaw || region.resorts.some(r => !old.resorts.some(x => x.id === r.id));
export function due(region, old, now = Date.now(), every = region.every) {
  const slot = ms => Math.floor((wall(ms, region.tz) - 3 * HOUR) / (every * HOUR));
  return every <= 3 || lacks(region, old) || slot(now) > slot(Date.parse(old.made));
}

// Small index for the Regions screen. snow = average inches at mid-mountain over the next 5 days, days = the first 8
// days one by one from start, so the page can move on at midnight. lat and lon put a ski area on the map. also = other words for the region.
export const summary = (region, data) => ({
  id: region.id, name: region.name, area: region.area, touring: region.touring || undefined, also: ALSO[region.id] ?? [], start: data?.start, tz: region.tz,
  resorts: region.resorts.map(r => {
    const d = data?.resorts.find(x => x.id === r.id);
    const half = d && (d.average?.mid ?? average(Object.values(d.models).map(m => m.mid)));
    const days = half && Array.from({ length: 8 }, (_, i) => half[i * 2] == null && half[i * 2 + 1] == null ? null : round((half[i * 2] || 0) + (half[i * 2 + 1] || 0), 2));
    return { id: r.id, name: r.name, ...region.touring ? {} : { lat: r.lat, lon: r.lon }, snow: days && round(days.slice(0, 5).reduce((a, b) => a + (b || 0), 0), 1), days };
  }),
});

export { REGIONS };
