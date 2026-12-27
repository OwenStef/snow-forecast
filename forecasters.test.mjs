import test from 'node:test';
import assert from 'node:assert/strict';
import { REGIONS } from './engine.mjs';
import './public/forecasters.js';
const { LIST, near } = globalThis.Forecasters, ids = new Set(REGIONS.flatMap(g => g.resorts.map(r => r.id)));

test('every forecaster covers places the site has, each once, at a safe address', () => {
  for (const f of LIST) {
    assert.match(f.url, /^https:\/\//, f.name); assert.ok(f.about && !/\.$/.test(f.about + (f.paid || '')), `${f.name}: the page adds the full stops`);
    assert.equal(new Set(f.places).size, f.places.length, `${f.name} lists a place twice`);
    for (const id of f.places) assert.ok(ids.has(id), `${f.name}: no place called ${id}`);
  }
  assert.equal(new Set(LIST.map(f => f.url)).size, LIST.length);
});
test('a place gets only the people who cover it, and nobody where nobody does', () => {
  assert.deepEqual(near('jackson-hole').map(f => f.name), ['MountainWeather']);
  assert.deepEqual(near('mt-rose').map(f => f.name), ['Tahoe Mountain Weather'], 'Weather West writes about California, and Mt. Rose is in Nevada');
  assert.deepEqual(near('taos-ski-valley'), []);
});
