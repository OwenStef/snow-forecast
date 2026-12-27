// The chain controls: what the state's file says, and that nothing ever reads as an open road.
import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from './engine.mjs';
import { chains } from './samples.mjs';
import './public/roads.js';
const R = globalThis.Roads, now = Date.parse('2026-12-27T20:20:00Z'), at = id => REGIONS.flatMap(g => g.resorts).find(r => r.id === id);
const got = (rows, o = {}) => ({ 3: { file: R.read(chains(rows, { now, ...o })), at: now, tried: now } });
const say = (id, rows, o) => R.answer(at(id), got(rows, o), now), panel = (id, rows, o) => R.panel(at(id), got(rows, o), now);
const I80 = ['I-80', 180, 'Donner Lake', 'R-0'], N267 = ['SR-267', 5, 'Northstar Rd', 'R-0'];

test('every ski area with chain controls is a real one, in California or beside it', () => {
  const ids = REGIONS.filter(g => ['tahoe', 'california'].includes(g.id)).flatMap(g => g.resorts.map(r => r.id));
  assert.deepEqual(Object.keys(R.PLACES).sort(), ids.sort());
  assert.ok(!R.covers('alta') && !R.covers('constructor')); assert.deepEqual(R.files('alta'), []);
  assert.equal(R.address(3), 'https://cwwp2.dot.ca.gov/data/d3/cc/ccStatusD03.json');
});
test('the state’s codes, words and times are shown as they are', () => {
  const rows = [I80, ['SR-267', 5, 'Northstar Rd', 'R-2', { date: '2026-12-26', time: '08:30:00' }]];
  assert.equal(say('northstar', rows), 'I-80: no controls listed (R-0). SR-267: chains, or 4WD with snow tires (R-2). Confirm with Caltrans');
  const p = panel('northstar', rows);
  assert.match(p, /R-2, chains, or 4WD with snow tires\.<\/b> The state says: “Chains or traction devices are required on all vehicles except/); assert.match(p, /since Dec 26, 8:30 AM/);
  assert.match(p, /Checked at 12:20 PM\. The state wrote its list at 12:18 PM/); assert.match(p, /href="https:\/\/roads\.dot\.ca\.gov\/\?roadnumber=267"/);
});
test('R-0 is never called open, and always comes with a word to confirm', () => {
  const rows = [I80, N267], p = panel('northstar', rows);
  assert.match(say('northstar', rows), /Confirm with Caltrans$/); assert.match(p, /R-0 does not mean a road is open or clear/);
  assert.doesNotMatch((say('northstar', rows) + p).replace('R-0 does not mean a road is open or clear', ''), /\bopen\b|\bclear\b/i);
});
test('a closure and the strictest sign at a checkpoint win', () => {
  assert.equal(say('northstar', [I80, [...I80.slice(0, 3), 'R-3'], N267]).split('.')[0], 'I-80: chains on every vehicle (R-3)');
  for (const c of ['RC', 'ROAD CLOSED', 'Road Closed']) assert.match(say('northstar', [[...I80.slice(0, 3), c], ['I-80', 170, 'Kingvale', 'R-2'], N267]), /^I-80: closed at Donner Lake/);
});
test('anything else is never counted as R-0, and notices for trucks are left out', () => {
  for (const c of ['-118.1307759', 'HT', 'ESC', 'Not Reported', '', 'R-9', undefined]) assert.match(say('northstar', [[...I80.slice(0, 3), c], ['I-80', 170, 'Kingvale', 'R-0'], N267]), /^I-80: another notice, check Caltrans/, String(c));
  assert.match(say('northstar', [[...I80, { on: 'false' }], N267]), /^I-80: another notice/);
  assert.match(say('northstar', [[...I80, { words: 'Closed to traffic.' }], N267]), /^I-80: another notice/);
  assert.match(say('northstar', [I80, [...I80.slice(0, 3), 'TS'], N267]), /^I-80: no controls listed \(R-0\)/);
  assert.match(say('northstar', [[...I80.slice(0, 3), 'TS'], N267]), /^I-80: nothing listed, check Caltrans/);
});
test('a road the state does not list has no status', () => {
  assert.match(say('northstar', [I80]), /SR-267: nothing listed, check Caltrans/); assert.match(panel('northstar', [I80]), /That does not mean there are no controls/);
  assert.match(say('northstar', [I80, ['SR-267', 50, 'Elsewhere', 'R-3']]), /SR-267: nothing listed/);
});
test('a checkpoint without a mile counts when something is posted there', () => {
  assert.match(say('northstar', [['I-80', 'Not Reported', 'Summit', 'R-3'], I80, N267]), /^I-80: chains on every vehicle \(R-3\)/);
});
test('an old file, a list nobody changes, and one that did not load show no status', () => {
  assert.match(say('northstar', [I80, N267], { made: now - 3 * 36e5 }), /^I-80: the state’s list is old/); assert.match(panel('northstar', [I80, N267], { made: now - 3 * 36e5 }), /last written Dec 27, 9:20 AM/);
  const still = [[...I80, { date: '2020-05-19' }], [...N267, { date: '2020-04-08' }]];
  assert.match(say('northstar', still), /not in this list, check QuickMap/); assert.match(panel('northstar', still), /has changed since May 19, 2020, so it is not shown\. <a href="https:\/\/quickmap\.dot\.ca\.gov\/">/); assert.doesNotMatch(panel('northstar', still), /No chain controls/);
  assert.equal(R.answer(at('northstar'), {}, now), 'Asking Caltrans'); assert.equal(R.answer(at('northstar'), { 3: { tried: now } }, now), 'Could not be loaded. Check Caltrans');
  assert.equal(R.answer(at('northstar'), got([I80, N267]), now + 31 * 6e4), 'Could not be loaded. Check Caltrans'); // our own copy got old
});
test('missing times are said, not guessed', () => {
  assert.match(panel('northstar', [[...I80, { date: 'Not Reported', time: 'Not Reported' }], N267]), /the state gives no time/);
  assert.match(panel('northstar', [I80, N267], { made: null }), /gives no time of its own/);
});
test('text from the file cannot become part of the page', () => {
  const p = panel('northstar', [['I-80', 180, '<img src=x>', 'R-2', { words: '<script>1</script>' }], N267]); assert.doesNotMatch(p, /<img|<script/);
});
test('a file that is not one is refused, and a failed try keeps the last answer until it is old', async () => {
  for (const bad of [{}, { data: [] }, { data: [{}] }]) assert.throws(() => R.read(bad));
  const real = globalThis.fetch, asked = []; let ok = true;
  globalThis.fetch = async u => { asked.push(u); return { ok, status: ok ? 200 : 500, json: async () => chains([I80, N267]) }; };
  try {
    const t = Date.now(); await R.ask('northstar'); assert.deepEqual(asked, [R.address(3)]); const file = R.GOT[3].file; assert.ok(file);
    assert.equal(await R.ask('northstar'), false); ok = false; await R.ask('northstar', t + 6 * 6e4); assert.equal(asked.length, 2); assert.equal(R.GOT[3].file, file);
  } finally { globalThis.fetch = real; delete R.GOT[3]; }
});
