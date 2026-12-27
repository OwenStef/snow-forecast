// Best ski day, forecast changes and storm odds. Plain functions, shared by the page and the tests.
(() => {
const ELEVS = ['base', 'mid', 'summit'], DAY = 864e5, HOUR = 36e5;
const plus = (date, n) => new Date(Date.parse(date + 'T12:00Z') + n * DAY).toISOString().slice(0, 10);
const gap = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / DAY);

// Drops the days that are over, by the region's own calendar, so that day 0 is always today: for a forecast that is
// days old, and for the hours between midnight and the next refresh. Every resort needs its blend first.
function advance(d, now = Date.now()) {
  const today = new Date(now).toLocaleDateString('en-CA', { timeZone: d.tz }), off = gap(d.start, today);
  if (!(off > 0)) return false;
  const cut = o => { for (const k in o) if (Array.isArray(o[k])) o[k] = o[k].slice(off * 2); };
  for (const r of d.resorts) { cut(r.blend); cut(r.wx); Object.values(r.models).forEach(cut); if (r.nws) r.nws.snow = r.nws.snow.slice(off * 2); }
  d.start = today;
  return true;
}

// Names as people type them: no accents, capitals or periods, a hyphen is a space, and Mount is Mt.
const norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/&/g, ' and ').replace(/[-‐–]/g, ' ')
  .replace(/[^\p{L}\p{N} ]/gu, '').replace(/\bmount\b/g, 'mt').replace(/\bsaint\b/g, 'st').replace(/\bsainte\b/g, 'ste').replace(/ +/g, ' ').trim();
// How many letters differ between two words
function slips(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 9;
  let row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) row = row.reduce((out, up, j) => [...out, j ? Math.min(up + 1, out[j - 1] + 1, row[j - 1] + (a[i - 1] !== b[j - 1])) : i], []);
  return row[b.length];
}
// Towns, passes and other names near a place, for the search.
const CLOSE = {
  'donner summit': ['sugar-bowl', 'boreal', 'donner-ski-ranch', 'soda-springs', 'donner-pass', 'castle-peak'], 'tahoe city': ['palisades-tahoe', 'alpine-meadows', 'homewood', 'jakes-peak'], 'olympic valley': ['palisades-tahoe'],
  'echo summit': ['sierra-at-tahoe', 'echo-peak', 'waterhouse-peak'], 'incline village': ['diamond-peak', 'mt-rose', 'tamarack-peak'], stateline: ['heavenly'], 'mammoth lakes': ['mammoth-mountain', 'mammoth-lakes-basin'], 'mt shasta': ['mt-shasta-ski-park', 'mount-shasta-avalanche-gulch'],
  'snoqualmie pass': ['snoqualmie', 'alpental', 'commonwealth-basin', 'alpental-valley'], leavenworth: ['stevens-pass', 'skyline-lake'], wenatchee: ['mission-ridge'], bellingham: ['mt-baker', 'artist-point'], 'government camp': ['timberline', 'mt-hood-skibowl', 'mt-hood-meadows', 'mount-hood-south-side'],
  'mt hood': ['timberline', 'mt-hood-meadows', 'mt-hood-skibowl', 'mount-hood-south-side', 'tilly-jane'], 'crater lake': ['crater-lake-rim'],
  'west yellowstone': ['lionhead', 'bacon-rind', 'big-sky'], 'island park': ['lionhead'], ketchum: ['sun-valley', 'galena-summit'], mccall: ['brundage', 'tamarack', 'lick-creek-summit'], sandpoint: ['schweitzer', 'roman-nose'], kellogg: ['silver-mountain'], stanley: ['banner-summit', 'redfish-lake'], 'idaho city': ['mores-creek-summit'],
  driggs: ['grand-targhee', 'teton-canyon'], victor: ['teton-pass', 'grand-targhee'], jackson: ['jackson-hole', 'snow-king', 'teton-pass'], kalispell: ['whitefish', 'blacktail-mountain', 'jewel-basin'], missoula: ['montana-snowbowl', 'discovery', 'lolo-pass'],
  'cottonwood canyon': ['alta', 'snowbird', 'brighton', 'solitude'], 'little cottonwood': ['alta', 'snowbird', 'white-pine-canyon', 'grizzly-gulch'], 'big cottonwood': ['brighton', 'solitude', 'butler-fork', 'days-fork'], ogden: ['snowbasin', 'powder-mountain', 'nordic-valley', 'ben-lomond'], logan: ['beaver-mountain', 'tony-grove', 'franklin-basin'], provo: ['sundance', 'timpanogos'],
  frisco: ['copper-mountain', 'keystone', 'breckenridge'], silverthorne: ['keystone', 'copper-mountain', 'breckenridge', 'arapahoe-basin'], dillon: ['keystone', 'arapahoe-basin', 'breckenridge'], 'glenwood springs': ['sunlight'], durango: ['purgatory'], 'pagosa springs': ['wolf-creek', 'wolf-creek-pass-co'], gunnison: ['crested-butte', 'monarch'], salida: ['monarch'], 'grand junction': ['powderhorn'], leadville: ['ski-cooper', 'copper-mountain'],
  hakuba: ['happo-one', 'hakuba-goryu-and', 'tsugaike-kogen', 'hakuba-cortina'],
};
// The ski areas a search finds. Another name of a region finds the region, and words count from their start first.
const NICK = { squaw: 'palisades', 'squaw valley': 'palisades', whistler: 'whistler blackcomb', abasin: 'arapahoe basin', 'a basin': 'arapahoe basin' };
function search(regions, text) {
  const q = NICK[norm(text)] ?? norm(text);
  if (!q) return [];
  if (/^(us|usa|united states|america)$/.test(q)) return regions.filter(g => !['Canada', 'Japan', 'Europe'].includes(g.area)).flatMap(g => g.resorts.map(r => ({ ...r, g })));
  const known = g => [g.name, g.area, ...g.also ?? []].map(norm), all = regions.flatMap(g => g.resorts.map(r => ({ ...r, g })));
  const exact = regions.filter(g => known(g).includes(q)), starts = r => norm(r.name).startsWith(q);
  const named = all.filter(r => (' ' + norm(r.name)).includes(' ' + q)).sort((a, b) => starts(b) - starts(a));
  const place = all.filter(r => exact.includes(r.g) || known(r.g).some(n => n.length > 2 && q.length > 2 && (' ' + n).includes(' ' + q)));
  const beside = q.length < 4 ? [] : Object.entries(CLOSE).filter(([n]) => n === q || n.startsWith(q) || q.startsWith(n + ' ')).flatMap(x => x[1]).flatMap(id => all.filter(r => r.id === id));
  const hits = [...new Set([...beside.filter(r => q in CLOSE), ...named, ...beside, ...place])];
  if (hits.length) return hits;
  // Every word on its own, in the name or the place: "Vail CO", "Heavenly ski resort"
  const words = q.split(' ').filter(w => !['ski', 'resort', 'area', 'mountain', 'mtn', 'usa', 'us', 'the'].includes(w));
  const at = (text, w) => (' ' + text).includes(' ' + w), wordy = words.length ? all.filter(r => words.some(w => at(norm(r.name), w)) && words.every(w => at(norm(r.name), w) || known(r.g).some(n => (' ' + n + ' ').includes(' ' + w + ' ')))) : [];
  if (wordy.length) return wordy;
  const inside = q.length > 3 ? all.filter(r => norm(r.name).includes(q)) : [];
  if (inside.length || q.length < 4) return inside;
  // A slip of the finger or two: the closest word of a name
  const limit = q.length < 7 ? 1 : 2, close = all.map(r => ({ r, d: Math.min(...[norm(r.name), ...norm(r.name).split(' ')].map(n => slips(q, n))) })).filter(x => x.d <= limit);
  const best = Math.min(...close.map(x => x.d));
  return close.filter(x => x.d === best).map(x => x.r);
}

// Ranks the next 6 days (not today: last night is already over). Fresh snow counts most: the night before in
// full, the day itself half, the previous day a quarter. Wind, rain and warmth count against a day.
// blend = 12-hour snow at the chosen height, wx = the area's weather, feet = that height, mid = mid-mountain, base = the bottom,
// where rain is worth a word (`below`) but does not change the order. all = the day's own snow, 6am to 6am, as its page shows it.
function skiDays(blend, wx, feet, mid, base) {
  const shift = (mid - feet) * 0.3048 * 0.0065 * 1.8, out = [];
  for (let i = 1; i <= 6; i++) {
    const night = blend[i * 2 - 1], day = blend[i * 2], gust = wx.gust[i * 2], hi = wx.hi[i * 2];
    if (night == null || day == null || hi == null) continue;
    const temp = Math.round(hi + shift), fresh = night + day / 2 + (blend[i * 2 - 2] || 0) / 4;
    const rain = [i * 2 - 1, i * 2].some(b => wx.level[b] > feet + 500 && wx.liquid[b] >= 0.1);
    let score = (1 + fresh) * (1 - 0.7 * Math.min(1, Math.max(0, ((gust || 0) - 30) / 30))) * (1 - 0.03 * i);
    if (rain) score *= 0.3;
    if (temp > 40) score *= 0.7; else if (temp < 5) score *= 0.85;
    const after = blend[i * 2 + 1], below = !rain && base != null && [i * 2 - 1, i * 2].some(b => wx.level[b] > base + 500 && wx.liquid[b] >= 0.1);
    out.push({ i, score, night, day, all: day + (after || 0), fresh, gust, temp, rain, below });
  }
  return out.sort((a, b) => b.score - a.score);
}
const windWord = (g, u) => g == null ? '' : g < 25 ? 'light wind' : g < 40 ? 'breezy' : g < 55 ? `windy, gusts ${u.wind(g)}` : `very windy, gusts ${u.wind(g)}, lifts may close`;
const US = { snow: v => (v < 1 ? v.toFixed(1) : String(Math.round(v))) + '″', wind: g => g + ' mph', temp: t => t + '°F' };
const reason = (d, u = US) => [d.night >= 0.5 ? `${u.snow(d.night)} the night before${d.all >= 0.5 ? `, ${u.snow(d.all)} more that day and night` : ''}` : d.all >= 0.5 ? `${u.snow(d.all)} that day and night` : 'little or no new snow',
  windWord(d.gust, u), d.rain ? 'rain possible' : `high ${u.temp(d.temp)}`, d.below ? 'rain at the base' : ''].filter(Boolean).join(', ');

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
  const moves = days.filter(d => big(d.was, d.now)).sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was)), day = moves[0];
  const hours = Math.round((Date.parse(data.made) - Date.parse(p.made)) / HOUR);
  return { before, now, moved: big(before, now) ? Math.sign(now - before) : 0, day, moves, since: hours >= 18 && hours <= 30 ? 'since yesterday' : `in the last ${hours} hours` };
}

// Chance of at least each amount over days from..to. The ensemble runs give the spread; they are scaled so that
// their middle matches the app's own total, because their 25 km grid smooths out the mountains.
// odds.areas[id][elev] = one list per run of daily snow in tenths of an inch, from odds.start.
function chances(odds, start, id, elev, from, to, total, limits = [1, 6, 12]) {
  const runs = odds?.areas?.[id]?.[elev];
  if (!runs || total == null) return null;
  const off = gap(odds.start, start);
  if (off < 0 || off > 2) return null;
  const sums = runs.map(m => m.slice(from + off, to + off)).filter(m => m.length === to - from && m.every(v => v != null)).map(m => m.reduce((a, v) => a + v, 0) / 10);
  if (sums.length < 20) return null;
  const mean = sums.reduce((a, v) => a + v, 0) / sums.length, k = mean > 0.05 ? Math.min(2.5, Math.max(0.5, total / mean)) : 1;
  return limits.map(t => Math.round(sums.filter(v => v * k >= t).length / sums.length * 100));
}
const percent = p => p == null ? '–' : p < 5 ? 'under 5%' : p > 95 ? 'over 95%' : Math.round(p / 5) * 5 + '%';

globalThis.Extras = { ELEVS, plus, gap, advance, norm, search, skiDays, reason, snapshot, keepPast, earlier, change, chances, percent, CLOSE };
})();
