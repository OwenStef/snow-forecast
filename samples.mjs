// Made-up forecasts for the tests, so that no test needs the network or today's weather.
import { HOURS, REGIONS, summary } from './engine.mjs';
export const day = (n, tz = 'America/Los_Angeles', now = Date.now()) => new Date(Date.parse(new Date(now).toLocaleDateString('en-CA', { timeZone: tz }) + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
const list = f => Array.from({ length: 30 }, (_, i) => f(i));
// Ski area number n of a region gets n + 1 inches a day at mid-mountain. `first` is the day it starts, counted from today.
export function region(id, { first = 0, snow = n => n + 1, made, stations = {}, near = {}, station = null } = {}) {
  const g = REGIONS.find(x => x.id === id), at = k => n => list(() => snow(n) / 2 * k);
  const heights = n => ({ base: at(.5)(n), mid: at(1)(n), summit: at(2)(n) });
  return { region: id, weighted: false, every: 3, touring: g.touring, abroad: g.abroad, name: g.name, tz: g.tz, made: made ?? new Date(Date.now() + first * 864e5 - 36e5).toISOString(), start: day(first, g.tz),
    models: [{ id: 'a', name: 'Model A' }, { id: 'b', name: 'Model B' }], sources: [{ id: 'a', name: 'Model A', by: 'Test', url: 'https://example.com/', ok: true }], alerts: [], discussions: [], avalanche: [], stations, past: [],
    resorts: g.resorts.map((r, n) => ({ ...r, stations: near[r.id], station, nws: null, average: heights(n), models: { a: heights(n), b: heights(n) },
      wx: { liquid: list(() => .1), lo: list(() => 20), hi: list(() => 30), wind: list(() => 10), gust: list(() => 20), level: list(() => 3000) } })) };
}
// The same ski areas hour by hour. Snow falls from hour `from` to hour `to`, counted from 6am today, at half an inch an hour.
export function hours(id, { from = 30, to = 50 } = {}) {
  const g = REGIONS.find(x => x.id === id), by = f => Array.from({ length: HOURS }, (_, i) => f(i)), wet = v => by(i => i >= from && i < to ? v : 0);
  return { made: new Date().toISOString(), start: day(0, g.tz), hours: HOURS, areas: Object.fromEntries(g.resorts.map(r => [r.id, { snow: { base: wet(.3), mid: wet(.5), summit: wet(.7) }, water: wet(.05), temp: by(() => 25), level: by(i => i < 40 ? 7000 : 4000), gust: by(() => 20), agree: wet(100) }])) };
}
// One station that gains half an inch of snow an hour for 8 days, and forecasts of an inch an hour saved for the last 3.
export function measured(id, now = Date.now()) {
  const from = now - now % 36e5 - 203 * 36e5, by = (n, f) => Array.from({ length: n }, (_, i) => f(i)), late = v => by(234, i => i > 130 ? v : null);
  return { made: new Date(now).toISOString(), from: new Date(from).toISOString(), hours: 204, places: { [id]: { station: 's', miles: 3, near: [{ id: 's', miles: 3 }], snow: late(1), water: late(.1), gust: late(30) } },
    stations: { s: { name: 'Test Creek', elevation: 8000, zone: -8, depth: by(204, i => 20 + i / 2), water: by(204, i => i / 20), temp: by(204, i => 20 + i % 5), wind: by(204, () => 12), gust: by(204, i => 20 + i % 7), dir: by(204, () => 225) } } };
}
// Both winters at one station: this one gains a quarter inch of water a day, the last one a fifth, and normal is in between.
export function season(id, { normal = true, days = 88 } = {}) {
  const by = (n, f) => Array.from({ length: n }, (_, i) => Math.round(f(i) * 10) / 10);
  return { made: new Date(Date.UTC(2026, 9, 1 + days)).toISOString(), winter: 2026, places: { [id]: { station: 's', miles: 3 } }, stations: { s: { name: 'Test <Creek>', elevation: 8000, now: by(days, i => i / 4), last: by(273, i => i / 5), normal: normal ? by(273, i => i / 4.5) : null } } };
}
export const index = (options = {}) => REGIONS.map(g => summary(g, region(g.id, options)));
export const area = (id, name) => REGIONS.find(g => g.id === id).resorts.find(r => r.name === name);
// Caltrans' chain control file. rows = [road, mile, name, code, { date, time, words, on }], and made = when the state wrote it, or null.
export function chains(rows, { now = Date.now(), made = now - 2 * 6e4 } = {}) {
  const wall = t => new Date(t).toLocaleString('sv-SE', { timeZone: 'America/Los_Angeles' }).split(' '), none = ['Not Reported', 'Not Reported'];
  const WORDS = { 'R-0': 'No chain controls are in effect at this time.', 'R-2': 'Chains or traction devices are required on all vehicles except four wheel / all wheel drive vehicles with snow-tread tires on all four wheels.', 'R-3': 'Chains or traction devices are required on all vehicles, no exceptions.', RC: 'Closed to traffic.' };
  return { data: rows.map(([route, milepost, locationName, status, o = {}], i) => {
    const [recordDate, recordTime] = made == null ? none : wall(made), [day, hour] = wall(now - 36e5);
    return { cc: { index: String(i), recordTimestamp: { recordDate, recordTime }, location: { district: '3', locationName, nearbyPlace: 'Truckee', longitude: '-120.18', latitude: '39.32', elevation: '6000', direction: 'East', route, milepost: String(milepost) }, inService: o.on ?? 'true',
      statusData: { statusTimestamp: { statusDate: o.date ?? day, statusTime: o.time ?? hour }, status, statusDescription: o.words ?? WORDS[status] ?? 'Something else.' } } };
  }) };
}
// A 512 pixel tile of heights in meters, as the plainest lossless WebP there is: 8 bits for every color. height(x, y) is asked for each pixel.
export function heightTile(height) {
  const out = Buffer.alloc(8e5); let at = 0, hold = 0, have = 0; const put = (v, n) => { hold |= v << have; have += n; while (have >= 8) { out[at++] = hold & 255; hold >>>= 8; have -= 8; } }, turned = Array.from({ length: 256 }, (_, v) => { let r = 0; for (let i = 0; i < 8; i++) r |= (v >> i & 1) << 7 - i; return r; });
  put(0x2f, 8); put(511, 14); put(511, 14); put(0, 4); put(0, 3); // the size, then no transforms, no color cache and one set of codes
  for (const more of [24, 0, 0]) { put(0, 1); put(8, 4); for (let i = 0; i < 12; i++) put(i === 2 || i === 11 ? 1 : 0, 3); put(0, 1); for (let i = 0; i < 256; i++) put(1, 1); for (let i = 0; i < more; i++) put(0, 1); } // 256 codes of 8 bits each
  put(1, 1); put(0, 1); put(1, 1); put(255, 8); put(1, 1); put(0, 1); put(0, 1); put(0, 1); // every pixel opaque, and no copies
  for (let y = 0; y < 512; y++) for (let x = 0; x < 512; x++) { const v = Math.round((height(x, y) + 32768) * 256); put(turned[v >> 8 & 255], 8); put(turned[v >> 16 & 255], 8); put(turned[v & 255], 8); }
  put(0, 7); const size = Buffer.alloc(8); if (at & 1) at++; size.writeUInt32LE(at + 12); size.writeUInt32LE(at, 4); return Buffer.concat([Buffer.from('RIFF'), size.subarray(0, 4), Buffer.from('WEBPVP8L'), size.subarray(4), out.subarray(0, at)]);
}
