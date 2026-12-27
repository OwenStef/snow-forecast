// The snowpack drawing on a touring spot's page: how deep the snow is at a station, when it arrived, and the avalanche
// problems the center itself lists. Plain functions, shared by the page and the tests. Depths are in inches.
// What was measured or reported and what is only estimated are kept apart, here and on the page. Nothing here judges stability.
(() => {
const DAY = 864e5, STALE = 3; // days after which a depth is too old to draw
const SEASON = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?';
// The address that gives a station's depth, water, precipitation and temperature for each day since October 1. Only SNOTEL stations have it.
const address = (ids, today) => { const y = +today.slice(0, 4) - (today.slice(5) < '10-01'); return SEASON + new URLSearchParams({ stationTriplets: ids.join(), elements: 'SNWD,WTEQ,PREC,TMAX,TMIN,TAVG', duration: 'DAILY', beginDate: `${y}-10-01`, endDate: today }); };
const daily = list => list.filter(r => r.depth != null).map(r => [r.date, r.depth]);
// The snow on the ground now: [[date, depth]], oldest first, from the last day the ground was bare. now = a newer reading, { date, depth }.
// Null when there is no recent reading. `bare` says whether the list reaches back to bare ground, so that it holds the whole snowpack.
// sensor = false for people's daily reports, where a zero can also mean that nobody looked: they never say the ground was bare.
function pack(list, today, now, sensor = true) {
  let v = (list ?? []).filter(x => x[1] >= 0 && x[0] <= today);
  if (now?.depth >= 0) v = [...v.filter(x => x[0] < now.date), [now.date, now.depth]];
  // One reading a foot or more away from the days on both sides, in the same direction, is a bad echo.
  v = v.filter(([, d], i) => { const a = v[i - 1]?.[1], b = v[i + 1]?.[1]; return a == null || b == null || !(Math.min(d - a, d - b) >= 12 || Math.max(d - a, d - b) <= -12); });
  if (!v.length || Date.parse(today) - Date.parse(v.at(-1)[0]) > STALE * DAY) return null;
  const bare = sensor ? v.findLastIndex(x => x[1] === 0) : -1;
  return { days: v.slice(Math.max(0, bare)), bare: bare >= 0, depth: v.at(-1)[1], date: v.at(-1)[0] };
}
// How much of today's snow must have come after a day. Snow that was there then only settles or melts, so it can be no deeper now
// than the lowest depth since. What is above that is newer: `newer` is the least it can be, `older` the most.
function after(p, date) {
  const low = Math.min(...p.days.filter(x => x[0] >= date).map(x => x[1]));
  return Number.isFinite(low) ? { newer: p.depth - low, older: low } : null;
}
// The day in the list that is on a date, or the last one before it.
const nearest = (p, date) => p.days[Math.max(0, p.days.findLastIndex(x => x[0] <= date))][0];

// What each problem on a center's list is, in general. The names are the North American standard ones; another name gets no sketch.
const KINDS = {
  'Persistent Slab': ['A weak layer buried under a slab of snow. It can stay weak for weeks.', 'mid', true],
  'Deep Persistent Slab': ['A weak layer deep in the snow or near the ground, under a thick slab.', 'deep', true],
  'Storm Slab': ['A slab of new snow that can break within the new snow or where it meets the old.', 'storm'],
  'Wind Slab': ['Snow the wind has packed into a slab, usually near the surface.', 'wind'],
  'Wet Slab': ['A slab over a layer that water has weakened.', 'wet'],
  'Wet Loose': ['Wet, loose snow that starts at one point and spreads as it slides.', 'loose'],
  'Dry Loose': ['Dry, loose snow that starts at one point and spreads as it slides.', 'loose'],
  'Cornice Fall': ['An overhanging edge of wind-built snow that can break off a ridge.', 'cornice'],
  'Glide Avalanches': ['The whole snowpack sliding on the ground.', 'glide'],
};
const kind = name => KINDS[name] ? { text: KINDS[name][0], art: KINDS[name][1], buried: !!KINDS[name][2] } : null;
// A slope from the side, 64 by 48. The red line is where that kind of problem usually fails. It is the same for every place.
const slope = (top, bottom, fill) => `<path d="M0 ${top}L64 ${top + 18}V${bottom + 18}L0 ${bottom}z" fill="var(${fill})"/>`, line = y => `<path d="M0 ${y}L64 ${y + 18}" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="5 3" fill="none"/>`;
const GROUND = '<path d="M0 30L64 48H0z" fill="var(--soft)"/>', BASE = slope(6, 30, '--h1');
const ART = {
  mid: BASE + slope(6, 17, '--h3') + line(17), deep: BASE + slope(6, 25, '--h3') + line(25), storm: BASE + slope(6, 13, '--h3') + line(13),
  wind: BASE + '<path d="M8 8.3C20 4 40 9 54 21.2L54 24L8 11z" fill="var(--h3)"/><path d="M8 11L54 24" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="5 3"/>',
  wet: BASE + slope(6, 19, '--h3') + line(19) + [14, 30, 46].map(x => `<circle cx="${x}" cy="${x * .28 + 12}" r="1.8" fill="var(--bg)"/>`).join(''),
  loose: BASE + '<path d="M18 11L60 19V26z" fill="var(--h3)" stroke="var(--hot)" stroke-width="1.5"/>',
  cornice: '<path d="M0 30L30 34L64 48H0z" fill="var(--soft)"/><path d="M0 10C14 8 30 8 42 14C40 20 34 20 30 18V34L0 30z" fill="var(--h1)"/><path d="M27 8V20" stroke="var(--hot)" stroke-width="2.5" stroke-dasharray="5 3"/>',
  glide: BASE + line(30),
};
const sketch = art => `<svg viewBox="0 0 64 48" aria-hidden="true">${art === 'cornice' ? ART.cornice : ART[art].replace(BASE, BASE + GROUND)}</svg>`;

// The estimate. Everything below is worked out from one station's daily depth, water, precipitation and temperature. It says what the
// weather can form and about where that would lie now. It never says that a layer is there, how weak it is, or whether a slope is safe.
const CODES = { SNWD: 'depth', WTEQ: 'water', PREC: 'fall', TMAX: 'max', TMIN: 'min', TAVG: 'avg' };
// One station's answer as days: [{ date, depth, water, fall, max, min, avg }], oldest first.
function days(answer) {
  const out = {};
  for (const d of answer.data ?? []) { const k = CODES[d.stationElement.elementCode]; if (k) for (const v of d.values) if (v.value != null) (out[v.date.slice(0, 10)] ??= { date: v.date.slice(0, 10) })[k] = v.value; }
  return Object.values(out).sort((a, b) => a.date < b.date ? -1 : 1);
}
const COLD = 10, SWING = 25, THAW = 40, WET = 0.1, ICE = 50; // °C per meter, °F, °F, inches of water, percent of ice at which snow stops settling
// How thick each day's snow is now. New snow gets the density usual for its temperature; every day the layers are fitted to the
// measured depth, and lighter snow settles more. Returns [{ date, water, thick }] from the ground up, one for each day that added water.
function stack(rows) {
  const L = [], total = () => L.reduce((x, l) => x + l.thick, 0);
  // Settles the layers to a height, more those with more air in them.
  const fit = height => {
    const cut = total() - height, room = L.map(l => Math.max(0, l.thick - l.water / (ICE / 100))), all = room.reduce((x, y) => x + y, 0);
    if (cut <= 0) return;
    if (all > 0) L.forEach((l, i) => { l.thick -= Math.min(room[i], cut * room[i] / all); });
    const k = height / total(); if (k < 1) L.forEach(l => { l.thick *= k; });
  };
  rows.forEach((r, i) => {
    if (!i) return;
    const gain = Math.max(0, r.water - rows[i - 1].water), rise = r.depth - total(), density = Math.min(18, Math.max(6, 8 + ((r.avg ?? 25) - 20) * 0.3)) / 100;
    if (gain < 0.05 && rise < 2) return fit(r.depth);
    fit(r.depth - Math.min(r.depth, Math.max(rise, gain / density)));
    L.push({ date: r.date, water: Math.max(gain, 0.01), thick: r.depth - total() });
  });
  return L;
}
// The old surfaces that storms have buried since the ground was bare, newest first, with the weather that shaped each one, and the snow
// between them. list = days() of one station. Null when the station lacks what this needs.
function estimate(list, today) {
  let v = (list ?? []).filter(r => r.date <= today && r.depth != null && r.water != null && r.fall != null);
  v = v.slice(Math.max(0, v.findLastIndex(r => r.depth === 0)));
  const last = v.at(-1);
  if (v.length < 8 || v[0].depth !== 0 || last.depth < 8 || Date.parse(today) - Date.parse(last.date) > STALE * DAY) return null;
  if (v.some((r, i) => i && Date.parse(r.date) - Date.parse(v[i - 1].date) > 2 * DAY) || v.filter(r => r.max == null || r.min == null || r.avg == null).length > v.length * 0.1) return null;
  if (last.water <= 0 || last.water > 0.6 * last.depth) return null;
  const L = stack(v), wet = i => i > 0 && v[i].fall - v[i - 1].fall >= WET, mild = r => r.avg != null && r.avg >= 35, above = date => L.filter(l => l.date > date).reduce((x, l) => x + l.thick, 0);
  const cold = r => r.avg != null && r.depth >= 2 && (32 - r.avg) / 1.8 / (r.depth * 0.0254) >= COLD, rain = i => wet(i) && mild(v[i]) && v[i].depth <= v[i - 1].depth + 1;
  const found = [];
  for (let i = 1; i < v.length - 1; i++) {
    // The last dry or rainy day before snow that is still there.
    if (v[i].depth < 2 || wet(i) && !rain(i) || !(wet(i + 1) && !rain(i + 1))) continue;
    let a = i; while (a > 1 && (!wet(a - 1) || rain(a - 1)) && v[a - 1].depth >= 2) a--;
    const spell = v.slice(a, i + 1), wetDays = spell.filter((_, k) => rain(a + k)).length;
    if (spell.length < 3 && !wetDays) continue;
    const n = f => spell.filter(f).length, thaw = n(r => r.max >= THAW && r.min < 32), signs = [];
    if (wetDays) signs.push('rain'); if (thaw >= 2) signs.push('thaw');
    if (n(cold) >= 3) signs.push('cold'); if (n(r => r.max - r.min >= SWING && r.min < 28) >= 3) signs.push('swing');
    const newer = last.depth - Math.min(...v.slice(i).map(r => r.depth));
    found.push({ date: v[i].date, from: spell[0].date, signs, down: Math.round(Math.max(newer, above(v[i].date))), least: newer, high: Math.max(...spell.map(r => r.max ?? -99)), low: Math.min(...spell.map(r => r.min ?? 99)) });
  }
  // Surfaces with less than 3 inches between them are one, dated by the newer.
  const buried = found.reverse().filter((x, i, all) => x.down >= 3 && x.down < last.depth - 1 && (!i || x.down - all[i - 1].down >= 3));
  return { date: last.date, depth: last.depth, buried, base: v.filter(cold).length };
}

// The scale beside the drawing, in the units shown: at most five round steps.
function scale(depth) {
  const step = [5, 10, 20, 50, 100, 200].find(s => depth / s <= 4) ?? 500, top = Math.max(step, Math.ceil(depth / step) * step);
  return { top, marks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
globalThis.Snowpack = { address, daily, days, estimate, stack, pack, after, nearest, kind, sketch, scale };
})();
