// The morning check for a touring spot: sun times, and what the stations and the forecast said about last night.
// Plain functions, shared by the page and the tests. Nothing here judges whether a day is safe.
(() => {
const HOUR = 36e5, DAY = 864e5, rad = d => d * Math.PI / 180;
// First light, sunrise, sunset and last light on a date, in ms, to within a couple of minutes for a flat horizon.
// First and last light are when the sun is 6 degrees below it. Null for one that does not happen.
function sun(date, lat, lon) {
  const n = Math.round((Date.parse(date + 'T12:00Z') - Date.UTC(2000, 0, 1, 12)) / DAY) - lon / 360;
  const M = rad((357.5291 + 0.98560028 * n) % 360), C = 1.9148 * Math.sin(M) + 0.02 * Math.sin(2 * M) + 0.0003 * Math.sin(3 * M);
  const L = M + rad(C + 180 + 102.9372), noon = n + 0.0053 * Math.sin(M) - 0.0069 * Math.sin(2 * L), tilt = Math.asin(Math.sin(L) * Math.sin(rad(23.44)));
  const at = (h, side) => { const c = (Math.sin(rad(h)) - Math.sin(rad(lat)) * Math.sin(tilt)) / (Math.cos(rad(lat)) * Math.cos(tilt)); return Math.abs(c) > 1 ? null : Date.UTC(2000, 0, 1, 12) + (noon + side * Math.acos(c) / 2 / Math.PI) * DAY; };
  return { light: at(-6, -1), rise: at(-0.833, -1), set: at(-0.833, 1), dark: at(-6, 1) };
}
const hourAt = (ms, tz) => +new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', hour: '2-digit' }).format(ms);
// Last night, 6 PM to 6 AM, or until now while it lasts. It stays last night until midnight, when the next one is half over.
function night(tz, now = Date.now()) {
  const hour = now - now % HOUR, since = (hourAt(now, tz) + 6) % 24, from = hour - (since < 6 ? since + 24 : since) * HOUR;
  return { from, to: Math.min(from + 12 * HOUR, hour) };
}
const POINTS = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'];
const compass = d => POINTS[Math.round(d / 45) % 8];
const good = v => v.filter(x => x != null);
// The direction most of the wind came from, counting strong hours more. Null when it swung all over.
function heading(dir, wind) {
  let x = 0, y = 0, w = 0;
  dir.forEach((d, i) => { const s = wind[i]; if (d != null && s > 0) { x += s * Math.sin(rad(d)); y += s * Math.cos(rad(d)); w += s; } });
  return w && Math.hypot(x, y) / w >= 0.5 ? (Math.atan2(x, y) * 180 / Math.PI + 360) % 360 : null;
}
// What each station near a spot measured last night, and the forecast made that evening. file = data/fell-REGION.json, see fell.js.
function lastNight(file, id, tz, now = Date.now()) {
  const p = file?.places[id];
  if (!p) return null;
  const F = globalThis.Fell, { from, to } = night(tz, now), zero = Date.parse(file.from), a = Math.round((from - zero) / HOUR), b = Math.round((to - zero) / HOUR);
  const stations = p.near.map(({ id, miles }) => {
    const s = file.stations[id], cut = k => (s?.[k] ?? []).slice(a, b + 1), temp = cut('temp');
    let end = -1;
    for (let i = a; i <= b; i++) if (s?.temp?.[i] != null || s?.depth?.[i] != null) end = i;
    if (a < 0 || end < a + Math.min(6, b - a)) return null; // less than half the night is not last night
    const snow = s.depth ? F.rise(s.depth, a, end) : null, wind = good(cut('wind')), gust = good(cut('gust'));
    // Last night alone can hide a storm that ended at sunset, so the last day and three days come with it.
    const before = h => s.depth && end >= h ? F.rise(s.depth, end - h, end) : null, blew = good((s.gust ?? []).slice(Math.max(0, end - 23), end + 1));
    return { name: s.name, elevation: s.elevation, miles, at: zero + end * HOUR, snow, day: before(24), three: before(72), depth: s.depth?.[F.last(s.depth.slice(0, end + 1))] ?? null, gusts: blew.length ? Math.max(...blew) : null, low: good(temp).length ? Math.min(...good(temp)) : null,
      wind: wind.length ? wind.reduce((x, y) => x + y) / wind.length : null, gust: gust.length ? Math.max(...gust) : null, dir: heading(cut('dir'), cut('wind')) };
  }).filter(Boolean);
  const gusts = good((p.gust ?? []).slice(Math.max(0, a), b)), snow = b > a ? F.planned(p.snow, a, b) : null;
  return { from, to, stations, plan: snow == null ? null : { snow, gust: gusts.length ? Math.max(...gusts) : null, elevation: file.stations[p.station]?.elevation } };
}
globalThis.Morning = { sun, night, hourAt, compass, heading, lastNight };
})();
