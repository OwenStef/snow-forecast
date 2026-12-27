import test from 'node:test'; import assert from 'node:assert/strict';
import './public/passes.js';
import { REGIONS } from './places.mjs';
test('every ski area on a pass is in the list of places, once, and is not a touring spot', () => {
  const known = new Set(REGIONS.filter(g => !g.touring).flatMap(g => g.resorts.map(r => r.id)));
  for (const { name, ids } of Object.values(globalThis.Passes.list)) {
    assert.deepEqual(ids.filter(id => !known.has(id)), [], name);
    assert.equal(new Set(ids).size, ids.length, name);
  }
});
