// What fell at a snow station, beside the forecast made the evening before. Plain functions, shared by the refresh, the page and the tests.
// file = data/fell-REGION.json: { made, from, hours, places, stations }. Reading i is the one taken i hours after file.from.
// Forecast hour i runs from i to i + 1. Everything is in inches, mph and degrees F.
(() => {
const HOUR = 36e5, STALE = 12; // hours after which a reading is too old to call current
const CODES = { SNWD: 'depth', PREC: 'water', TOBS: 'temp', WSPDV: 'wind', WSPDX: 'gust', WDIRV: 'dir' };
const API = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?';
const stamp = ms => new Date(ms).toISOString().slice(0, 16).replace('T', ' ');
// The address that gives the hourly readings of some stations. SNOTEL times are standard time all year, 8 or 9 hours behind UTC.
const address = (ids, from, now) => API + new URLSearchParams({ stationTriplets: ids.join(), elements: Object.keys(CODES).join(), duration: 'HOURLY', beginDate: stamp(from - 9 * HOUR), endDate: stamp(now - 8 * HOUR) });

const middle = v => { const s = v.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
// One station's answer as lists by hour. A depth far from the hours around it is a bad echo and is dropped.
function series(data, zone, from, hours) {
  const out = {};
  for (const [code, name] of Object.entries(CODES)) {
    const found = data.find(d => d.stationElement.elementCode === code)?.values;
    if (!found) continue;
    const list = Array(hours).fill(null);
    for (const v of found) { const i = (Date.parse(v.date.replace(' ', 'T') + 'Z') - zone * HOUR - from) / HOUR; if (v.value != null && Number.isInteger(i) && i >= 0 && i < hours) list[i] = v.value; }
    out[name] = name !== 'depth' ? list : list.map((v, i) => v == null || v < 0 || Math.abs(v - middle(list.slice(Math.max(0, i - 3), i + 4))) > 8 ? null : v);
  }
  return out;
}
const last = list => list ? list.findLastIndex(v => v != null) : -1;
// The depth at an hour, steadied by the hours beside it, because a single reading jumps by an inch.
const steady = (list, i) => middle(list.slice(Math.max(0, i - 1), i + 2));
// New snow between two readings: each day's rise in depth, counted back from the end. A day when the snow settled counts as none.
function rise(depth, a, b) {
  let sum = 0;
  for (let j = b; j > a; j -= 24) {
    const x = steady(depth, Math.max(a, j - 24)), y = steady(depth, j);
    if (x == null || y == null) return null;
    sum += Math.max(0, y - x);
  }
  return sum;
}
const gain = (water, a, b) => { const x = steady(water, a), y = steady(water, b); return x == null || y == null || y - x < -0.5 ? null : Math.max(0, y - x); };
// A forecast total, or null when more than a tenth of the hours were never saved.
function planned(list, a, b) {
  const v = (list ?? []).slice(a, b).filter(x => x != null);
  return a >= 0 && v.length >= (b - a) * 0.9 ? v.reduce((x, y) => x + y, 0) * (b - a) / v.length : null;
}
// The newest hour a station reported, as an index, or -1 when that is too long ago.
function newest(file, s, now = Date.now()) {
  const i = Math.max(last(s.depth), last(s.water));
  return i >= 0 && now - (Date.parse(file.from) + i * HOUR) <= STALE * HOUR ? i : -1;
}
// Measured and forecast snow and water over the last 1, 2, 3 and 7 days, up to the station's newest reading.
function compare(file, id, now = Date.now(), spans = [1, 2, 3, 7]) {
  const p = file?.places[id], s = p && file.stations[p.station], end = s ? newest(file, s, now) : -1;
  if (end < 0) return null;
  const rows = spans.map(days => { const a = end - days * 24;
    return { days, snow: a < 0 || !s.depth ? null : rise(s.depth, a, end), water: a < 0 || !s.water ? null : gain(s.water, a, end), snowPlan: planned(p.snow, a, end), waterPlan: planned(p.water, a, end) }; });
  return rows.some(r => r.snow != null || r.water != null) ? { station: s, miles: p.miles, at: Date.parse(file.from) + end * HOUR, rows } : null;
}
globalThis.Fell = { address, series, rise, gain, planned, newest, last, compare };
})();
