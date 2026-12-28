import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import './public/extras.js';
import './public/methods.js';
import { REGIONS } from './engine.mjs';
import { AIR } from './places.mjs';
const { LIST, HOLD_TESTS, draw } = globalThis.Methods, X = globalThis.Extras;
const u = { temp: f => f + '°F', mph: v => v + ' mph', inch: v => v + '″', warmer: '3.6°F', add: '1.6°F', climb: '1,000 ft' };

test('every link to a brief has one, and every brief can be reached', async () => {
  const page = (await Promise.all(['index.html', 'maps.js'].map(f => readFile(new URL('public/' + f, import.meta.url), 'utf8')))).join('');
  const used = new Set([...page.matchAll(/method\('(\w+)'|data-how="(\w+)"|TIMING\('(\w+)'\)/g)].map(m => m[1] ?? m[2] ?? m[3]));
  assert.deepEqual([...used].sort(), Object.keys(LIST).sort());
});
test('every brief reads well in every region, and without one', () => {
  for (const g of [null, ...REGIONS]) {
    const d = g && { region: g.id, touring: g.touring, abroad: g.abroad, scale: g.scale, thaw: g.thaw, weighted: g.west, air: AIR[g.air], leans: !g.west && !!g.weights, models: Array(11) };
    for (const r of g ? [undefined, g.resorts[0]] : [undefined]) for (const k in LIST) {
      const html = draw(k, { d, r, u, holds: X.HOLDS, chance: !!r && !!X.CHANCE[r.id] }, s => s);
      assert.doesNotMatch(html, /undefined|null|NaN|<li><\/li>|\[object/, `${k} in ${g?.id}`);
      assert.ok(html.replace(/<[^>]+>/g, ' ').split(/\s+/).length < 240, `${k} is too long for a brief`);
    }
  }
});
test('the brief says what applies where you are', () => {
  const total = o => draw('total', { d: { models: Array(9), scale: 1, ...o }, u }, s => s);
  assert.match(total({ region: 'utah', weighted: true }), /NBM most, then UK Met/); assert.doesNotMatch(total({ region: 'utah', weighted: true }), /Alaska/);
  assert.match(total({ region: 'alaska', leans: true, scale: .7 }), /cut to 70%/); assert.match(total({ region: 'canada-bc', leans: true }), /then HRRR/); assert.match(total({ region: 'france', abroad: true }), /same here.*not been checked/s);
  const weather = (region, air) => draw('weather', { d: { region, models: [], air }, u }, s => s);
  assert.match(weather('vermont', AIR.northeast), /Highs count NBM most through day 5.*Lows count NBM/s); assert.doesNotMatch(weather('vermont', AIR.northeast), /For gusts/);
  assert.doesNotMatch(weather('alaska', AIR.alaska), /NBM/); assert.match(weather('hokkaido', undefined), /Every model counts the same/);
  const line = o => draw('line', { d: o, u }, s => s);
  assert.match(line({ region: 'tahoe' }), /humidity/); assert.doesNotMatch(line({ region: 'canada-bc' }), /humidity|Weather Service/);
});
test('a ski area with a lift hold chance says how that was tested', () => {
  for (const id in X.CHANCE) assert.ok(HOLD_TESTS[id], id);
  const holds = (id, chance) => draw('holds', { d: {}, r: { id, name: 'Here' }, u, holds: X.HOLDS, chance }, s => s);
  assert.match(holds('palisades-tahoe', true), /35 of 47/); assert.match(holds('sugarloaf', true), /22 of 32/); assert.match(holds('sunday-river', true), /6 of 10/); assert.match(holds('big-sky', true), /10 of 15/); assert.match(holds('whistler-blackcomb', true), /do not say why/); assert.match(holds('kirkwood'), /31 mph or more at Here/); assert.match(holds('alta'), /not tested a number/);
});
