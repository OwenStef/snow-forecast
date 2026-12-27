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
  if (near(i, now)) return `${weekday(file, end ? i - 1 : i, 'short')} ${clock(file, i)}`; // a storm that stops at midnight stops on the day before
  const d = weekday(file, end ? i - 1 : i, 'short'), q = quarter(file, i, end)[0];
  return q === 'early' ? `early ${d}` : `${d} ${q}`;
}
// The same within a day that is already named: "around 4 PM" or "in the afternoon".
const sayIn = (file, i, now, end = false) => near(i, now) ? `around ${clock(file, i)}` : quarter(file, i, end)[1];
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
// Where the snow level turns while rain or snow falls: [{ level, by }], the start first. by = the hour when most of the way there
// is done. Only moves of 1,000 ft or more count, and bigger ones when there would be more than three. Empty when it stays about level.
function turns(area, from, to, least = 1000) {
  const lv = area.level, at = falling(area, from, to), out = [];
  let hi = at[0], lo = at[0], way = 0;
  for (const i of at) {
    if (way <= 0 && lv[i] < lv[lo]) lo = i;
    if (way >= 0 && lv[i] > lv[hi]) hi = i;
    if (way >= 0 && lv[hi] - lv[i] >= least) { out.push(hi); way = -1; lo = i; }
    else if (way <= 0 && lv[i] - lv[lo] >= least) { out.push(lo); way = 1; hi = i; }
  }
  if (!out.length) return [];
  out.push(way > 0 ? hi : lo);
  if (out.length > 4) return turns(area, from, to, least + 500);
  return out.map((i, k) => { const was = out[k - 1]; return { level: lv[i], by: k ? at.find(j => j > was && Math.abs(lv[j] - lv[i]) <= Math.abs(lv[was] - lv[i]) * 0.2) : i }; });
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
// The hours with rain or snow in a stretch, or all of them when none has any.
function falling(area, from, to) {
  const all = Array.from({ length: Math.max(0, to - from) }, (_, k) => from + k).filter(i => area.level[i] != null), wet = all.filter(i => !area.water || area.water[i] >= WET);
  return wet.length ? wet : all;
}
// The hours a storm covers in every part of the page. It starts and stops with the snow, as storms() found it, or with rain
// at the base that comes right before or after. shift = degrees F between the base and mid-mountain. step = hours to a block.
function event(area, s, now, shift) {
  const rain = i => { const k = kind(area, i, shift); return k === 'rain' || k === 'mix'; };
  let { from, to } = s;
  for (let i = from - 1; i >= Math.max(0, now) && from - i <= GAP; i--) if (rain(i)) from = i;
  for (let i = to; i < area.temp.length && i - to < GAP; i++) if (rain(i)) to = i + 1;
  // An hour or two is within the error of the times, so the storm keeps the ones it was given.
  if (s.from - from <= 2) from = s.from;
  if (to - s.to <= 2) to = s.to;
  return { from, to, step: to - now <= EXACT + 6 ? 1 : to - from <= 72 ? 3 : 6 };
}
// The amounts in blocks of `step` hours, as the chart draws them.
const blocks = (snow, from, to, step) => Array.from({ length: Math.ceil((to - from) / step) }, (_, k) => sum(snow, from + k * step, Math.min(to, from + (k + 1) * step)));
// What to show when no storm is coming: a day and a half by the hour from just before the next rain or snow, or two days in steps of 3 hours when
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
globalThis.Hours = { share, kind, kinds, wetSpell, event, falling, turns, blocks, EXACT, near, say, sayIn, current, time, clock, weekday, dayHours, storms, within, sum };
})();
