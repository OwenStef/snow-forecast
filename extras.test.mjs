import test from 'node:test'; import assert from 'node:assert/strict';
import './public/extras.js';
import { ALSO, REGIONS } from './places.mjs';
import { areaRuns, squares } from './odds.mjs';
const X = globalThis.Extras, list = v => Array(30).fill(v);
const wx = () => ({ gust: list(10), hi: list(25), level: list(3000), liquid: list(0) });
test('best day has the most fresh snow, unless wind or rain spoil it', () => {
  const b = list(0), w = wx(); b[3] = 9; b[7] = 12;
  assert.equal(X.skiDays(b, w, 8000, 8000)[0].i, 4);
  w.gust[8] = 70; assert.equal(X.skiDays(b, w, 8000, 8000)[0].i, 2);
  assert.match(X.reason(X.skiDays(b, w, 8000, 8000)[0]), /^9″ the night before, light wind, high 25°F$/);
  w.level[3] = 9500; w.liquid[3] = 1; assert.ok(X.skiDays(b, w, 8000, 8000).find(d => d.i === 2).rain);
});
test('the lift warning reads the equal average, not the gust shown', () => {
  const d = { i: 2, night: 0, all: 0, temp: 25 };
  assert.match(X.reason({ ...d, gust: 27, even: 29 }, undefined, 'palisades-tahoe'), /lifts may go on hold/); assert.doesNotMatch(X.reason({ ...d, gust: 31, even: 28 }, undefined, 'palisades-tahoe'), /lifts/);
  const w = wx(); w.even = list(12); assert.equal(X.skiDays(list(1), w, 8000, 8000)[0].even, 12);
});
test('lift holds are named from each ski area\'s own gust, and only for the next 5 days', () => {
  const d = (gust, i = 2) => ({ i, night: 0, all: 0, gust, temp: 25 }), says = (id, gust, i) => X.reason(d(gust, i), undefined, id);
  assert.match(says('palisades-tahoe', 29), /breezy, gusts 29 mph, lifts may go on hold/); assert.doesNotMatch(says('palisades-tahoe', 28), /lifts/);
  assert.match(says('heavenly', 36), /lifts may go on hold/); assert.doesNotMatch(says('heavenly', 35), /lifts/);
  assert.doesNotMatch(says('palisades-tahoe', 40, 6), /lifts/); assert.match(says('palisades-tahoe', 60, 6), /lifts may close/);
  assert.doesNotMatch(says('alta', 40), /lifts/); assert.match(says('alta', 60), /lifts may close/); assert.equal(X.mayHold('kirkwood', null, 0), false);
  const ids = new Set(REGIONS.flatMap(r => r.resorts.map(x => x.id))); for (const id of ['palisades-tahoe', 'mammoth-mountain', 'heavenly', 'kirkwood', 'deer-valley']) { assert.ok(ids.has(id), id); assert.ok(X.mayHold(id, 40, 1), id); }
});
test('the chance of a lift hold rises with the wind and is vaguer further ahead', () => {
  const c = (g, i = 1) => X.holdChance('palisades-tahoe', g, i), one = (x, n) => x.lifts.flatMap(l => l[1]).find(l => l[0] === n)[1];
  assert.ok(c(8).any < 7 && Math.abs(c(25).any - 44) < 2 && c(45).any > 80 && c(200).any < 88); assert.ok(one(c(25), 'Emigrant') > 60 && one(c(25), 'Subway') < 3);
  assert.ok(c(45, 5).any < c(45, 1).any && c(5, 5).any > c(5, 1).any); assert.equal(c(30).lifts.flatMap(l => l[1]).length, 19);
  assert.equal(c(30, 6), null); assert.equal(c(null), null); assert.equal(X.holdChance('kirkwood', 40, 1), null);
  const d = { night: 3, all: 2, temp: 25, gust: 45, i: 1 }; assert.match(X.reason({ ...d, steady: 34 }, undefined, 'palisades-tahoe'), /windy, gusts 45 mph, 70% chance of lift wind holds/);
  assert.match(X.reason({ ...d, gust: 30, steady: 10 }, undefined, 'palisades-tahoe'), /, breezy, high/); assert.match(X.reason(d, undefined, 'palisades-tahoe'), /lifts may go on hold/); // older data has no steady
});
test('Sugarloaf and Sunday River have their own lifts, and a lift stops where its test did', () => {
  const at = (id, g, i) => Object.fromEntries(X.holdChance(id, g, i).lifts.flatMap(l => l[1])), ids = new Set(REGIONS.flatMap(r => r.resorts.map(x => x.id)));
  for (const id of Object.keys(X.CHANCE)) assert.ok(ids.has(id), id);
  assert.ok(Math.abs(at('sugarloaf', 25.9, 0).Skyline - 44) < 1); assert.ok(at('sugarloaf', 30, 0).Timberline > 75 && at('sugarloaf', 25.9, 0).SuperQuad < 20);
  assert.deepEqual([0, 2, 3, 4].map(i => Object.keys(at('sugarloaf', 40, i)).length), [6, 6, 5, 4]); assert.equal(X.holdChance('sugarloaf', 40, 5), null); assert.ok(!('King Pine' in at('sugarloaf', 40, 4)));
  assert.equal(Object.keys(at('sunday-river', 40, 5)).length, 6); assert.ok(X.holdChance('sunday-river', 12, 1).any < 8 && X.holdChance('sunday-river', 45, 1).any > 75);
  assert.ok(X.holdChance('big-sky', 26, 1).any > 35 && at('big-sky', 26, 1)['Lone Peak Tram'] < 20); assert.match(X.holdWord('stowe', 30, 1), /% chance of lift wind holds$/); assert.match(X.holdWord('whistler-blackcomb', 25, 1), /% chance that upper lifts stay closed$/, 'its records do not say why a lift was closed');
});
test('at Snowbird and Park City new snow raises the chance of lift holds, and nothing shows without it', () => {
  const any = (id, g, s, i = 1) => X.holdChance(id, g, i, s).any;
  for (const id of ['snowbird', 'park-city']) { assert.ok(any(id, 15, 0) < 20 && any(id, 15, 12) > 60, id); assert.equal(X.holdChance(id, 30, 1), null); assert.match(X.holdWord(id, 20, 1, 12), /% chance of lift holds$/); }
  assert.deepEqual(X.holdChance('snowbird', 20, 2, 5).lifts[0][1].map(l => l[0]), ['Baldy', 'Mineral Basin']); assert.deepEqual(X.holdChance('snowbird', 20, 3, 5).lifts[0][1].map(l => l[0]), ['Mineral Basin']);
  assert.deepEqual(X.holdChance('park-city', 20, 1, 5).lifts, [['All', []]]);
  assert.ok(any('kirkwood', 15, 0) < 15 && any('kirkwood', 25, 10) > 60); assert.equal(X.holdChance('kirkwood', 25, 1, 5).lifts[0][1].length, 5); assert.ok(X.mayHold('kirkwood', 40, 1), 'the warning still stands in when the snow is not known');
  assert.equal(any('stowe', 25, 12), any('stowe', 25, 0), 'elsewhere snow changes nothing');
});
test('a ski area’s own wind limits need the gust, and the direction where it names one', () => {
  const day = (g, d) => X.ownLimit('monarch', Array(12).fill(g), Array(12).fill(d)), ids = new Set(REGIONS.flatMap(r => r.resorts.map(x => x.id)));
  assert.equal(day(52, 250).limit.gust, 50); assert.equal(day(52, 90).limit, null, 'east wind is not in that limit'); assert.equal(day(52, null).limit, null);
  assert.equal(day(62, 90).limit.gust, 60); assert.equal(day(75, 250).limit.gust, 70); assert.equal(day(20, 250).gust, 20); assert.equal(X.ownLimit('monarch', [60, null, 60], []), null, 'too few hours'); assert.equal(X.ownLimit('alta', Array(12).fill(90), []), null);
  const g = Array(12).fill(20), d = Array(12).fill(90); g[3] = 40; d[3] = 250; assert.equal(X.ownLimit('mt-ashland', g, d).limit, null, 'the strong hour came from the west'); d[3] = 120; assert.equal(X.ownLimit('mt-ashland', g, d).limit.gust, 35);
  for (const [id, o] of Object.entries(X.OWN_LIMITS)) { assert.ok(ids.has(id), id); assert.match(o.url, /^https:/); assert.ok(!X.CHANCE[id] && !X.HOLDS[id], 'a tested number takes its place'); assert.ok(o.limits.every((l, i, a) => !i || a[i - 1].gust > l.gust)); }
});
test('the snow before each day comes from earlier copies once its hours have passed', () => {
  const mid = [0, 1, 2, 3, 0, 0, 4, 0.5, 0, 0, 0, 0, 0, 0], copy = (made, start, days) => ({ made, start, r: { a: { mid: days } } });
  const d = { made: '2026-12-26T23:00:00Z', start: '2026-12-26', resorts: [{ id: 'a', average: { mid } }] };
  assert.deepEqual(X.snowBefore(d, 'a'), [null, 1, 5, 0, 4.5, 0], 'no copies: yesterday is not known');
  d.past = [copy('2026-12-25T12:00:00Z', '2026-12-24', [1, 6, 7]), copy('2026-12-25T15:00:00Z', '2026-12-25', [5, 8, 9]), copy('2026-12-26T01:00:00Z', '2026-12-25', [2, 9, 9])];
  assert.deepEqual(X.snowBefore(d, 'a'), [6, 9, 5, 0, 4.5, 0]); d.past.shift(); assert.deepEqual(X.snowBefore(d, 'a'), [5, 9, 5, 0, 4.5, 0], 'the first copy of the day, before it shrank');
});
const region = (made, start, v) => ({ made, start, resorts: [{ id: 'a', average: { base: list(v), mid: list(v), summit: list(v) } }] });
test('earlier forecasts are kept and compared by date', () => {
  const old = region('2026-12-25T12:00:00Z', '2026-12-25', 1), now = region('2026-12-26T12:00:00Z', '2026-12-26', 3);
  now.past = X.keepPast(old, now.made);
  assert.equal(now.past.length, 1);
  const c = X.change(now, 'a', 'mid', now.resorts[0].average.mid, 0, 5);
  assert.deepEqual([c.before, c.now, c.moved, c.since], [8, 24, 1, 'since yesterday']);
  assert.equal(X.keepPast({ ...now, made: '2026-12-26T14:00:00Z' }, '2026-12-26T15:00:00Z').length, 2);
  assert.equal(X.keepPast(now, '2026-12-28T12:00:00Z').length, 0);
});
test('odds follow the spread of the runs, centered on the app total', () => {
  const runs = Array.from({ length: 40 }, (_, i) => [i < 20 ? 20 : 60]), odds = { start: '2026-12-26', areas: { a: { mid: runs } } };
  assert.deepEqual(X.chances(odds, '2026-12-26', 'a', 'mid', 0, 1, 4), [100, 50, 0]);
  assert.deepEqual(X.chances(odds, '2026-12-26', 'a', 'mid', 0, 1, 8), [100, 50, 50]);
  assert.equal(X.chances(odds, '2026-12-30', 'a', 'mid', 0, 1, 8), null);
});
test('every run becomes daily snow at each height', () => {
  const start = Date.parse('2026-12-26T06:00:00Z'), time = Array.from({ length: 48 }, (_, i) => new Date(start + i * 36e5).toISOString().slice(0, 16));
  const h = { time, precipitation: Array(48).fill(1), temperature_2m: Array(48).fill(0), precipitation_member01: Array(48).fill(0), temperature_2m_member01: Array(48).fill(0) };
  const o = areaRuns(h, { base: 7000, mid: 8000, summit: 9000 }, 8000, start, start);
  assert.equal(o.mid.length, 2); assert.ok(o.mid[0][0] > 90); assert.equal(o.mid[1][0], 0); assert.ok(o.base[0][0] < o.mid[0][0]);
  assert.equal(squares([{ lat: 39.19, lon: -120.25, mid: 8000 }, { lat: 39.17, lon: -120.24, mid: 7000 }])[0].list.length, 2);
});
test('days that are over are dropped', () => {
  const area = () => ({ id: 'a', blend: { mid: Array.from({ length: 30 }, (_, i) => i) }, wx: wx(), models: { m: { mid: list(1) } }, nws: { snow: list(2) } });
  const d = { tz: 'America/Los_Angeles', start: '2026-12-26', resorts: [area()] };
  assert.equal(X.advance(d, Date.parse('2026-12-27T07:30:00Z')), false); // 11:30pm on the 26th in Tahoe
  assert.equal(X.advance(d, Date.parse('2026-12-27T08:30:00Z')), true); // half past midnight
  assert.deepEqual([d.start, d.resorts[0].blend.mid[0], d.resorts[0].blend.mid.length, d.resorts[0].nws.snow.length], ['2026-12-27', 2, 28, 28]);
  assert.equal(X.advance(d, Date.parse('2026-12-27T08:30:00Z')), false);
});
test('search understands places, short names and accents', () => {
  const names = q => X.search(REGIONS.map(g => ({ ...g, also: ALSO[g.id] })), q).map(r => r.name), all = id => REGIONS.find(g => g.id === id).resorts.map(r => r.name);
  assert.deepEqual(names('Lake Tahoe'), all('tahoe'));
  assert.deepEqual(names('NY'), all('new-york'));
  assert.deepEqual(names('denver'), all('colorado'));
  assert.deepEqual(names('mount rose'), ['Mt. Rose']);
  assert.ok(names('Val d’Isere').length && names('québec').length);
  assert.ok(names('bird').includes('Snowbird'));
  assert.deepEqual(names('  '), []); assert.deepEqual(names('zzzz'), []);
});
test('the best day names its own snow and rain at the base', () => {
  const b = list(0), w = wx(), pick = () => X.skiDays(b, w, 9000, 8000, 6000).find(d => d.i === 5); b[11] = 6;
  assert.match(X.reason(pick()), /^6″ that day and night/, 'snow in the evening is not "no new snow"');
  b[9] = 13; w.level[9] = 7500; w.liquid[9] = .5; const d = pick(); assert.ok(d.below && !d.rain); assert.match(X.reason(d), /^13″ the night before, 6″ more that day and night, .*rain at the base$/);
});
test('towns and passes find the places near them', () => {
  const all = REGIONS.map(g => ({ ...g, also: ALSO[g.id] })), names = q => X.search(all, q).map(r => r.name);
  assert.equal(names('Donner Summit')[0], 'Sugar Bowl'); assert.ok(names('hakuba').includes('Tsugaike Kogen')); assert.deepEqual(names('Island Park'), ['Lionhead']); assert.ok(names('snoqualmie pass').includes('Alpental')); assert.ok(names('tahoe ci').includes('Homewood'));
  for (const [n, ids] of Object.entries(X.CLOSE)) { assert.equal(X.norm(n), n); for (const id of ids) assert.ok(all.some(g => g.resorts.some(r => r.id === id)), id); }
});
test('every other name finds its place, and a shared one finds all of them', () => {
  const all = REGIONS.map(g => ({ ...g, also: ALSO[g.id] })), ids = q => X.search(all, q).map(r => r.id), real = new Set(all.flatMap(g => g.resorts.map(r => r.id))), seen = new Set;
  for (const [id, list] of Object.entries(X.NAMES)) {
    assert.ok(real.has(id), id);
    for (const n of list) {
      assert.ok(!seen.has(X.norm(n)), `${n} is listed twice`); seen.add(X.norm(n));
      const found = ids(n); assert.ok(found.includes(id), n);
      if (!(X.norm(n) in X.CLOSE)) assert.equal(found[0], id, n); // CLOSE keeps its own order
    }
  }
  for (const [n, list] of Object.entries(X.SHARED)) {
    assert.ok(!seen.has(X.norm(n)), `${n} is listed twice`); seen.add(X.norm(n));
    const found = ids(n); for (const id of list) assert.ok(real.has(id) && found.includes(id), `${n}: ${id}`);
    assert.ok([...list, ...X.CLOSE[X.norm(n)] ?? []].includes(found[0]), n);
  }
  for (const [n, list] of Object.entries(X.CLOSE)) assert.deepEqual(ids(n).slice(0, list.length), list, n);
});
test('other names do not get in the way of real names and regions', () => {
  const all = REGIONS.map(g => ({ ...g, also: ALSO[g.id] })), ids = q => X.search(all, q).map(r => r.id);
  for (const g of all) for (const r of g.resorts) assert.equal(X.norm(X.search(all, r.name)[0].name), X.norm(r.name), r.name);
  assert.equal(ids('flagstaff')[0], 'taos-ski-valley'); assert.equal(ids('Mount Washington')[0], 'mount-washington');
  assert.deepEqual(ids('Girdwood'), ['alyeska']); assert.deepEqual(ids('Helena'), ['great-divide']); assert.deepEqual(ids('Sunriver'), ['mt-bachelor']); // once spelling guesses
  assert.deepEqual(ids('Jackson NH'), ['doublehead']); assert.ok(ids('Jackson WY').includes('teton-pass'));
  assert.deepEqual(ids('Girdwood Alaska'), ['alyeska']); assert.deepEqual(ids('Sunriver, OR'), ['mt-bachelor']); assert.deepEqual(ids('Medford MA'), []);
  assert.deepEqual(ids('kirkwod'), ['kirkwood']);
  const spots = all.filter(g => g.touring); // the Backcountry tab does not guess at a name that belongs to a ski area
  assert.deepEqual(X.search(spots, 'Helena'), []); assert.deepEqual(X.search(spots, 'Moab').map(r => r.id), ['la-sal-mountains']);
});
test('other names belong to regions that exist', () => {
  for (const id in ALSO) assert.ok(REGIONS.some(g => g.id === id), id);
});
