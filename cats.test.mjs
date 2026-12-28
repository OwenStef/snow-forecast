import test from 'node:test'; import assert from 'node:assert/strict';
import './public/cats.js'; import './public/extras.js';
import { REGIONS } from './places.mjs';
const { LIST, GROUPS, KINDS, season, of, find, until } = globalThis.Cats, { norm } = globalThis.Extras, by = name => LIST.find(o => o.name === name);

test('every cat and heli skiing company has a type, a town, a safe link and a place we forecast', () => {
  const known = new Set(REGIONS.flatMap(g => g.resorts.map(r => r.id)));
  for (const o of LIST) {
    assert.ok(o.name && o.town && KINDS[o.kind], o.name); assert.match(o.url, /^https:\/\/\S+$/, o.name); assert.equal(new URL(o.url).href.length >= o.url.length, true, o.name);
    assert.match(o.now, /^(yes|\?|((from|until) )?[A-Z][a-z]{2} \d+( to [A-Z][a-z]{2} \d+)?(, \w+ to \w+)?)$/, o.name);
    if (o.near) assert.ok(known.has(o.near), `${o.name}: no place called ${o.near}`);
  }
  assert.equal(new Set(LIST.map(o => o.name)).size, LIST.length);
});
test('British Columbia comes first, with Island Lake Lodge and Chatter Creek', () => {
  assert.equal(GROUPS.findIndex(g => !g.bc), GROUPS.filter(g => g.bc).length); assert.ok(LIST.filter(o => o.bc).length > LIST.length / 2);
  assert.deepEqual(['Island Lake Lodge', 'Chatter Creek'].map(n => [by(n).bc, season(by(n), '2026-12-28')]), [[true, 'This winter: Dec 11 to Apr 5'], [true, 'This winter: Dec 15 to Apr 2']]);
});
test('a season that is not confirmed never reads as closed, and old dates go after the winter', () => {
  assert.equal(season({ now: '?', usual: '' }, '2027-01-01'), 'This winter not confirmed');
  assert.equal(season({ now: 'yes', usual: 'December to May' }, '2027-01-01'), 'Running this winter. Usually December to May');
  assert.equal(season(by('Chatter Creek'), until), 'See its site for dates'); assert.equal(season(by('CMH Galena'), until), 'Usually December to May');
});
test('the filter and the search find companies by type, name, town and province', () => {
  assert.ok(of('cat').some(o => o.kind === 'both') && of('heli').some(o => o.kind === 'both') && !of('cat').some(o => o.kind === 'heli'));
  assert.deepEqual(find('chatter creek', norm).map(o => o.name), ['Chatter Creek']); assert.deepEqual(find('Fernie', norm).map(o => o.name), ['Island Lake Lodge', 'Fernie Wilderness Adventures']);
  assert.equal(find('bc', norm).length, LIST.filter(o => o.bc).length); assert.deepEqual(find('', norm), []);
});
