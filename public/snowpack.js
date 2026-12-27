// The snowpack drawing on a touring spot's page: how deep the snow is at a station, when it arrived, and the avalanche
// problems the center itself lists. Plain functions, shared by the page and the tests. Depths are in inches.
// It draws only what was measured or reported. Nothing here works out a weak layer, how deep one is or how strong it is.
(() => {
const DAY = 864e5, STALE = 3; // days after which a depth is too old to draw
const SEASON = 'https://wcc.sc.egov.usda.gov/awdbRestApi/services/v1/data?';
// The address that gives a station's depth at the end of each day since October 1. Only SNOTEL stations have it.
const address = (ids, today) => { const y = +today.slice(0, 4) - (today.slice(5) < '10-01'); return SEASON + new URLSearchParams({ stationTriplets: ids.join(), elements: 'SNWD', duration: 'DAILY', beginDate: `${y}-10-01`, endDate: today }); };
const daily = answer => (answer.data?.find(d => d.stationElement.elementCode === 'SNWD')?.values ?? []).filter(v => v.value != null).map(v => [v.date.slice(0, 10), v.value]);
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

// The scale beside the drawing, in the units shown: at most five round steps.
function scale(depth) {
  const step = [5, 10, 20, 50, 100, 200].find(s => depth / s <= 4) ?? 500, top = Math.max(step, Math.ceil(depth / step) * step);
  return { top, marks: Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step) };
}
globalThis.Snowpack = { address, daily, pack, after, nearest, kind, sketch, scale };
})();
