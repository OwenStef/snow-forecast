// Best ski day, forecast changes and storm odds. Plain functions, shared by the page and the tests.
(() => {
const ELEVS = ['base', 'mid', 'summit'], DAY = 864e5, HOUR = 36e5;
const plus = (date, n) => new Date(Date.parse(date + 'T12:00Z') + n * DAY).toISOString().slice(0, 10);
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Ranks the next 6 days (not today: last night is already over). Fresh snow counts most: the night before in
// full, the day itself half, the previous day a quarter. Wind, rain and warmth count against a day.
// blend = 12-hour snow at the chosen height, wx = the area's weather, feet = that height, mid = mid-mountain.
function skiDays(blend, wx, feet, mid) {
  const shift = (mid - feet) * 0.3048 * 0.0065 * 1.8, out = [];
  for (let i = 1; i <= 6; i++) {
    const night = blend[i * 2 - 1], day = blend[i * 2], gust = wx.gust[i * 2], hi = wx.hi[i * 2];
    if (night == null || day == null || hi == null) continue;
    const temp = Math.round(hi + shift), fresh = night + day / 2 + (blend[i * 2 - 2] || 0) / 4;
    const rain = [i * 2 - 1, i * 2].some(b => wx.level[b] > feet + 500 && wx.liquid[b] >= 0.1);
    let score = (1 + fresh) * (1 - 0.7 * Math.min(1, Math.max(0, ((gust || 0) - 30) / 30))) * (1 - 0.03 * i);
    if (rain) score *= 0.3;
    if (temp > 40) score *= 0.7; else if (temp < 5) score *= 0.85;
    out.push({ i, score, night, day, fresh, gust, temp, rain });
  }
  return out.sort((a, b) => b.score - a.score);
}
const windWord = g => g == null ? '' : g < 25 ? 'light wind' : g < 40 ? 'breezy' : g < 55 ? `windy, gusts ${g} mph` : `very windy, gusts ${g} mph, lifts may close`;
const amount = v => v < 1 ? v.toFixed(1) : String(Math.round(v));
const reason = d => [d.night >= 0.5 ? `${amount(d.night)}″ overnight` : d.fresh >= 1 ? `${amount(d.day)}″ during the day` : 'no new snow',
  windWord(d.gust), d.rain ? 'rain possible' : `high ${d.temp}°`].filter(Boolean).join(', ');

// Each refresh keeps what the last one said, so the page can show what changed. Kept: full-day snow for 10 days,
// one copy at least every 5 hours, for up to 40 hours.
function snapshot(data) {
  const r = {};
  for (const x of data.resorts) r[x.id] = Object.fromEntries(ELEVS.map(e => [e, Array.from({ length: 10 }, (_, i) => {
    const a = x.average?.[e]?.[i * 2], b = x.average?.[e]?.[i * 2 + 1];
    return a == null || b == null ? null : +(a + b).toFixed(1);
  })]));
  return { made: data.made, start: data.start, r };
}
function keepPast(old, made) {
  if (!old?.resorts) return [];
  const past = [...old.past ?? []], last = past.at(-1);
  if (!last || Date.parse(old.made) - Date.parse(last.made) >= 5 * HOUR) past.push(snapshot(old));
  return past.filter(p => Date.parse(made) - Date.parse(p.made) <= 40 * HOUR);
}
// The saved forecast closest to a day old, at least 5 hours older than this one.
function earlier(data) {
  const age = p => (Date.parse(data.made) - Date.parse(p.made)) / HOUR;
  return (data.past ?? []).filter(p => age(p) >= 5).sort((a, b) => Math.abs(age(a) - 24) - Math.abs(age(b) - 24))[0];
}
// Compares the same dates, never today, which shrinks as it passes.
function change(data, id, elev, blend, from, to) {
  const p = earlier(data), was = p?.r[id]?.[elev];
  if (!was) return null;
  const off = gap(p.start, data.start), days = [];
  for (let i = Math.max(1, from); i < to; i++) {
    const a = was[i + off], x = blend[i * 2], y = blend[i * 2 + 1];
    if (a != null && x != null && y != null) days.push({ i, was: a, now: x + y });
  }
  if (!days.length) return null;
  const sum = k => days.reduce((s, d) => s + d[k], 0), before = sum('was'), now = sum('now');
  const big = (a, b) => Math.abs(b - a) >= 2 && Math.abs(b - a) >= 0.25 * Math.max(a, b);
  const day = days.filter(d => big(d.was, d.now)).sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was))[0];
  const hours = Math.round((Date.parse(data.made) - Date.parse(p.made)) / HOUR);
  return { before, now, moved: big(before, now) ? Math.sign(now - before) : 0, day, since: hours >= 18 && hours <= 30 ? 'since yesterday' : `in the last ${hours} hours` };
}

// Chance of at least each amount over days from..to. The ensemble runs give the spread; they are scaled so that
// their middle matches the app's own total, because their 25 km grid smooths out the mountains.
// odds.areas[id][elev] = one list per run of daily snow in tenths of an inch, from odds.start.
function chances(odds, start, id, elev, from, to, total, limits = [1, 6, 12]) {
  const runs = odds?.areas?.[id]?.[elev];
  if (!runs) return null;
  const off = gap(odds.start, start);
  if (off < 0 || off > 2) return null;
  const sums = runs.map(m => m.slice(from + off, to + off)).filter(m => m.length === to - from && m.every(v => v != null)).map(m => m.reduce((a, v) => a + v, 0) / 10);
  if (sums.length < 20) return null;
  const mean = sums.reduce((a, v) => a + v, 0) / sums.length, k = mean > 0.05 ? Math.min(2.5, Math.max(0.5, total / mean)) : 1;
  return limits.map(t => Math.round(sums.filter(v => v * k >= t).length / sums.length * 100));
}
const percent = p => p == null ? '–' : p < 5 ? 'under 5%' : p > 95 ? 'over 95%' : Math.round(p / 5) * 5 + '%';

globalThis.Extras = { ELEVS, plus, gap, skiDays, reason, snapshot, keepPast, earlier, change, chances, percent };
})();
