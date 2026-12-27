// Finds storms in the hourly forecast and says when they start, peak and stop. Plain functions, shared by the page and the tests.
// file = data/hours-REGION.json. Hour i runs from i to i + 1 hours after 6am on file.start, in the region's own time.
(() => {
const HOUR = 36e5, DAY = 864e5;
const SNOWING = 0.03; // inches in an hour, on average, at the chosen height
const AGREE = 50;     // percent of the models that must have snow in that hour
const GAP = 6;        // a break this long or shorter does not end a storm
const LEAST = 1;      // inches, for a run of snow to be called a storm
const EXACT = 36;     // hours ahead that a clock time means something. Past that the models give 3 to 6 hour steps (NBM, the heaviest, 6)
const HEAVY = 0.7;    // hours with at least this share of the biggest hour are the peak

const first = file => Date.parse(file.start + 'T06:00Z');
// The hour it is now at the ski area. Can be below 0 or past the end.
function current(file, tz, now = Date.now()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit' }).formatToParts(now).map(x => [x.type, x.value]));
  return Math.round((Date.UTC(p.year, p.month - 1, p.day, p.hour) - first(file)) / HOUR);
}
const time = (file, i) => new Date(first(file) + i * HOUR);
const clock = (file, i) => { const h = time(file, i).getUTCHours(); return h === 0 ? 'midnight' : h === 12 ? 'noon' : `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`; };
const weekday = (file, i, o = 'long') => time(file, i).toLocaleDateString('en-US', { timeZone: 'UTC', weekday: o });
// The hour i in words: "Mon 4 PM" when it is near, "Mon afternoon" when it is far. end = i closes a period, so 6 AM still belongs to the night.
const PARTS = [['early', 'overnight'], ['morning', 'in the morning'], ['afternoon', 'in the afternoon'], ['evening', 'in the evening']];
const near = (i, now) => i - now <= EXACT;
const quarter = (file, i, end) => PARTS[time(file, end ? i - 1 : i).getUTCHours() / 6 | 0];
function say(file, i, now, end = false) {
  if (near(i, now)) return `${weekday(file, i, 'short')} ${clock(file, i)}`;
  const d = weekday(file, end ? i - 1 : i, 'short'), q = quarter(file, i, end)[0];
  return q === 'early' ? `early ${d}` : `${d} ${q}`;
}
// The same within a day that is already named: "around 4 PM" or "in the afternoon".
const sayIn = (file, i, now, end = false) => near(i, now) ? `around ${clock(file, i)}` : quarter(file, i, end)[1];
// The fastest snowfall in a stretch: per hour when near, over 3 hours when far.
function pace(snow, s, now) {
  if (near(s.heavy[1], now)) return { inches: s.rate, hours: 1 };
  let most = 0;
  for (let i = s.from; i < s.to; i++) most = Math.max(most, sum(snow, i, Math.min(i + 3, s.to)));
  return { inches: most, hours: 3 };
}
// The hours of one ski day, 6am to 6am, as [from, to). Null when the file does not reach that date.
function dayHours(file, date) {
  const from = Math.round((Date.parse(date + 'T06:00Z') - first(file)) / HOUR);
  return from < 0 || from + 24 > file.hours ? null : [from, from + 24];
}
const sum = (a, from, to) => a.slice(from, to).reduce((x, y) => x + (y || 0), 0);

// One stretch of snow: when it starts, stops (the end of the last snowy hour) and falls hardest.
function describe(snow, from, to, now) {
  let top = from;
  for (let i = from; i < to; i++) if ((snow[i] || 0) > (snow[top] || 0)) top = i;
  let a = top, b = top + 1;
  while (a > from && snow[a - 1] >= snow[top] * HEAVY) a--;
  while (b < to && snow[b] >= snow[top] * HEAVY) b++;
  return { from, to, total: sum(snow, from, to), top, rate: snow[top], heavy: [a, b], now: from <= now };
}
const snowy = (area, elev, i) => area.snow[elev][i] >= SNOWING && area.agree[i] >= AGREE;
// Every storm still to come or under way, in order.
function storms(area, elev, now, end = area.agree.length) {
  const runs = [], snow = area.snow[elev];
  for (let i = Math.max(0, now); i < end; i++) {
    if (!snowy(area, elev, i)) continue;
    const last = runs.at(-1);
    if (last && i - last[1] <= GAP) last[1] = i + 1; else runs.push([i, i + 1]);
  }
  return runs.map(([a, b]) => describe(snow, a, b, now)).filter(s => s.total >= LEAST);
}
// Snow within one day: the first and last snowy hours, whatever they add up to. Null when there are none.
function within(area, elev, from, to, now) {
  const a = Math.max(from, now), hit = [];
  for (let i = a; i < to; i++) if (snowy(area, elev, i)) hit.push(i);
  if (!hit.length) return null;
  return { ...describe(area.snow[elev], hit[0], hit.at(-1) + 1, now), before: hit[0] === from && from > now && snowy(area, elev, from - 1), after: hit.at(-1) === to - 1 && to < area.agree.length && snowy(area, elev, to) };
}
// The biggest fall in snow level, once it is at least 1,000 ft: from what height, to what, and the hour by which most of it is done.
// Then when the snow level gets down to the bottom of the ski area, if it starts above it.
function levels(area, from, to, base) {
  const lv = area.level, out = { drop: null, base: null };
  let high = from;
  for (let i = from; i < to; i++) {
    if (lv[i] == null) continue;
    if (lv[high] == null || lv[i] > lv[high]) high = i;
    const fall = lv[high] - lv[i];
    if (fall >= 1000 && fall > (out.drop ? out.drop.high - out.drop.low : 0)) out.drop = { high: lv[high], low: lv[i], start: high, end: i };
  }
  const d = out.drop;
  if (d) for (let i = d.start; i <= d.end; i++) if (lv[i] != null && lv[i] <= d.low + (d.high - d.low) * 0.2) { d.by = i; break; }
  if (lv[from] > base) for (let i = from + 1; i < to; i++) if (lv[i] != null && lv[i] <= base && lv.slice(i, Math.min(to, i + 3)).every(v => v == null || v <= base)) { out.base = i; break; }
  return out;
}
// Rain or snow, hour by hour, at one height. shift = degrees F between there and mid-mountain, where area.temp is.
// The same rule as the snow totals (snowShare in engine.mjs): all snow at 0.5 C, all rain at 2.5 C.
const share = f => Math.min(1, Math.max(0, (2.5 - (f - 32) / 1.8) / 2));
const WET = 0.01; // inches of water in an hour
function kind(area, i, shift) {
  if (area.temp[i] == null || area.water[i] == null) return null;
  if (area.water[i] < WET) return 'dry';
  const s = share(area.temp[i] + shift);
  return s >= 0.75 ? 'snow' : s > 0.25 ? 'mix' : 'rain';
}
// What to show: a day and a half by the hour from just before the next rain or snow, or two days in steps of 3 hours when
// that reaches past the hours a clock time means something. Null when nothing falls.
function wetSpell(area, now, end = area.temp.length) {
  const a = Math.max(0, now);
  let i = a;
  while (i < end && !(area.water[i] >= WET)) i++;
  if (i >= end) return null;
  let from = i - a <= 6 ? a : i - 3;
  if (from + EXACT - now <= EXACT + 6) return { from, to: Math.min(end, from + EXACT), step: 1 };
  from = Math.max(a, Math.floor(from / 3) * 3);
  return { from, to: from + Math.floor((Math.min(end, from + 48) - from) / 3) * 3, step: 3 };
}
// One word for a step of several hours: the one that brings the most water.
function kinds(area, from, to, step, shift) {
  return Array.from({ length: Math.ceil((to - from) / step) }, (_, k) => {
    const sum = {}; let any = null;
    for (let i = from + k * step; i < Math.min(to, from + (k + 1) * step); i++) { const x = kind(area, i, shift); any ??= x; if (x && x !== 'dry') sum[x] = (sum[x] || 0) + area.water[i]; }
    return Object.entries(sum).sort((a, b) => b[1] - a[1])[0]?.[0] ?? any;
  });
}
globalThis.Hours = { share, kind, kinds, wetSpell, EXACT, near, say, sayIn, pace, current, time, clock, weekday, dayHours, storms, within, levels, sum };
})();
