import { test } from 'node:test'; import assert from 'node:assert/strict';
import { dayShare, modelShare, snowShare } from './public/pit/phase.mjs';
const day = v => Array(24).fill(v);
test('cold storms are snow, warm storms are rain, and it is always from 0 to 1', () => {
  assert.equal(snowShare(-8, 1, 0), 1); assert.equal(snowShare(6, 0, 0), 0);
  for (const t of [-40, -3, 0, 3, 30]) for (const s of [-.1, 0, .5, 1, 1.2]) for (const a of [-2000, 0, 2000]) { const x = snowShare(t, s, a); assert.ok(x >= 0 && x <= 1, `${t} ${s} ${a} ${x}`); }
});
test('it turns to snow with cold, height and the weather model’s own snow', () => {
  assert.ok(snowShare(0, .5, 0) > snowShare(2, .5, 0)); assert.ok(snowShare(1, .5, 500) > snowShare(1, .5, 0)); assert.ok(snowShare(0, .8, 0) > snowShare(0, .3, 0));
  assert.ok(snowShare(-1, 0, 0) < .2, 'a warm layer aloft can rain on freezing ground');
});
test('a day is judged by its wet hours, at the height of the point', () => {
  const ta = day(5).fill(-4, 0, 6), p = day(0).fill(3, 0, 6), snow = day(0).fill(3, 0, 6);
  assert.equal(dayShare(ta, p, snow, 0), 1); assert.ok(dayShare(day(1), day(1), day(.5), 800) > dayShare(day(1), day(1), day(.5), 0));
  assert.ok(Number.isFinite(dayShare(day(1), day(0), day(0), 0)));
});
test('snow that only the gauges saw on a cold day is snow, and a wet model still decides on its own', () => {
  assert.equal(dayShare(day(-8), day(0), day(0), 0), 1); assert.ok(dayShare(day(6), day(0), day(0), 0) < .05);
  assert.equal(modelShare(0, 0, -5), 1); assert.equal(modelShare(0, 0, 3), 0); assert.ok(modelShare(20, 0, -1) < .02 && modelShare(20, 20, 3) > .98);
});
