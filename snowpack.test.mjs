import test from 'node:test';
import assert from 'node:assert/strict';
import './public/snowpack.js';
const P = globalThis.Snowpack, list = (...v) => v.map((x, i) => [`2026-12-${String(i + 1).padStart(2, '0')}`, x]);

test('the pack starts at the last bare day, and a newer reading replaces the same day', () => {
  const p = P.pack(list(4, 0, 0, 6, 10), '2026-12-06', { date: '2026-12-05', depth: 12 });
  assert.deepEqual(p.days.map(x => x[1]), [0, 6, 12]); assert.equal(p.bare, true); assert.equal(p.depth, 12); assert.equal(p.date, '2026-12-05');
  assert.equal(P.pack(list(4, 5, 6), '2026-12-03').bare, false, 'a short list does not claim to hold the whole snowpack');
  assert.equal(P.pack(list(4, 0, 6), '2026-12-03', null, false).days.length, 3, 'a zero in a daily report is not bare ground');
});
test('an old, missing or future depth draws nothing', () => {
  assert.equal(P.pack(list(4, 5), '2026-12-06'), null); assert.equal(P.pack([], '2026-12-06'), null); assert.equal(P.pack(undefined, '2026-12-06'), null);
  assert.equal(P.pack(list(4, 5, 9), '2026-12-02').depth, 5);
});
test('one bad echo is dropped, and a storm is not', () => {
  assert.deepEqual(P.pack(list(20, 60, 21, 22), '2026-12-04').days.map(x => x[1]), [20, 21, 22]);
  assert.deepEqual(P.pack(list(20, 2, 21, 22), '2026-12-04').days.map(x => x[1]), [20, 21, 22]);
  assert.deepEqual(P.pack(list(20, 45, 44, 60), '2026-12-04').days.map(x => x[1]), [20, 45, 44, 60]);
});
test('newer snow is counted from the lowest depth since the day, so it is never overstated', () => {
  const p = P.pack(list(0, 30, 24, 20, 40, 36), '2026-12-06');
  assert.deepEqual(P.after(p, '2026-12-02'), { newer: 16, older: 20 }); assert.deepEqual(P.after(p, '2026-12-05'), { newer: 0, older: 36 });
  assert.deepEqual(P.after(p, '2026-12-01'), { newer: 36, older: 0 }); assert.equal(P.nearest(p, '2026-12-20'), '2026-12-06'); assert.equal(P.nearest(p, '2026-11-01'), '2026-12-01');
});
test('only persistent problems count as a buried weak layer, and an unknown name gets no sketch', () => {
  assert.equal(P.kind('Persistent Slab').buried, true); assert.equal(P.kind('Deep Persistent Slab').buried, true); assert.equal(P.kind('Storm Slab').buried, false); assert.equal(P.kind('Something new'), null);
  for (const n of ['Persistent Slab', 'Deep Persistent Slab', 'Storm Slab', 'Wind Slab', 'Wet Slab', 'Wet Loose', 'Dry Loose', 'Cornice Fall', 'Glide Avalanches']) assert.match(P.sketch(P.kind(n).art), /^<svg.*<\/svg>$/);
});
test('the season is asked from October 1, also after New Year', () => {
  assert.match(P.address(['1:CA:SNTL'], '2027-02-03'), /beginDate=2026-10-01&endDate=2027-02-03/); assert.match(P.address(['1:CA:SNTL'], '2026-10-01'), /beginDate=2026-10-01/);
  assert.deepEqual(P.daily(P.days({ data: [{ stationElement: { elementCode: 'SNWD' }, values: [{ date: '2026-12-01', value: 0 }, { date: '2026-12-02' }] }] })), [['2026-12-01', 0]]); assert.deepEqual(P.daily(P.days({})), []);
});
test('the scale has a few round steps and always holds the snow', () => { for (const d of [0, 1, 7, 53, 140, 400]) { const s = P.scale(d); assert.ok(s.top >= d && s.marks.length <= 6, String(d)); } });

// 40 days: a storm, then a dry spell with the given weather, then a storm that buries it.
const winter = (spell, top = 18) => { let fall = 0, water = 0, depth = 0; return Array.from({ length: 40 }, (_, i) => {
  const dry = { max: 30, min: 22, avg: 26, ...spell }, snow = i >= 1 && i <= 5 || i >= 36; if (snow) { fall += .8; water += .8; depth += i < 36 ? 8 : top / 4; } else if (i > 5) depth = Math.max(26, depth - 1);
  return { date: new Date(Date.UTC(2026, 10, 1 + i)).toISOString().slice(0, 10), depth, water, fall, ...snow || !i ? { max: 28, min: 18, avg: 23 } : dry }; }); };
const END = '2026-12-10';
test('an estimate dates the buried surface, and its depth is never less than the station proves', () => {
  const e = P.estimate(winter({}), END); assert.equal(e.buried.length, 1); assert.equal(e.buried[0].date, '2026-12-06'); assert.deepEqual(e.buried[0].signs, []); assert.equal(e.buried[0].least, 18); assert.ok(e.buried[0].down >= 18 && e.buried[0].down < e.depth);
});
test('the signs follow the weather before the storm', () => {
  assert.deepEqual(P.estimate(winter({ max: 50, min: 27, avg: 34 }), END).buried[0].signs, ['thaw']);
  assert.deepEqual(P.estimate(winter({ max: 15, min: 5, avg: 10 }), END).buried[0].signs, ['cold']); assert.deepEqual(P.estimate(winter({ max: 38, min: 10, avg: 26 }), END).buried[0].signs, ['swing']);
  const wet = winter({}); wet.forEach((r, i) => { if (i >= 35) r.fall += .5; }); Object.assign(wet[35], { max: 40, min: 33, avg: 37 }); assert.ok(P.estimate(wet, END).buried[0].signs.includes('rain'));
});
test('no estimate from readings that are old, broken, short or start on snow', () => {
  const w = winter({}); assert.equal(P.estimate(undefined, END), null); assert.equal(P.estimate(w, '2026-12-20'), null); assert.equal(P.estimate(w.slice(5), END), null); assert.equal(P.estimate(w.slice(0, 5), '2026-11-05'), null);
  assert.equal(P.estimate(w.filter((_, i) => i < 10 || i > 15), END), null); assert.equal(P.estimate(w.map(r => ({ ...r, water: r.water * 20 })), END), null); assert.equal(P.estimate(w.map(({ avg, ...r }) => r), END), null);
});
test('the layers always add up to the measured depth', () => { const w = winter({}), L = P.stack(w); assert.ok(Math.abs(L.reduce((x, l) => x + l.thick, 0) - w.at(-1).depth) < .01); assert.ok(L.every(l => l.thick >= 0)); });
