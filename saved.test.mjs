import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { ground, around, lie, walk, choose, longer, climb, length } from './public/pit/path.mjs'; import { Z, SIZE } from './public/pit/terrain.mjs';
const store = () => { const m = new Map(); return { get length() { return m.size; }, key: i => [...m.keys()][i], getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; };
// One account in the cloud, and devices that take turns: each has its own storage, and saved.mjs reads whichever is current.
const cloud = { docs: new Map(), fail: 0 }; let uid = 'me';
globalThis.SnowAccount = { session: () => uid && { uid }, cloud: async (method, path, body) => {
  if (cloud.fail) throw Object.assign(new Error('no'), { status: cloud.fail });
  const id = path.split('?')[0].split('/')[2], mine = `${uid}/${id}`; if (!id) return { documents: [...cloud.docs].filter(([k]) => k.startsWith(uid + '/')).map(([k, f]) => ({ name: 'x/saved/' + k.split('/')[1], fields: { at: f.at } })) };
  if (method === 'DELETE') { cloud.docs.delete(mine); return {}; } if (method === 'PATCH') { cloud.docs.set(mine, body.fields); return {}; } return { fields: cloud.docs.get(mine) }; } };
const phone = store(), laptop = store(), on = d => { globalThis.localStorage = d; }; on(phone);
const S = await import('./public/pit/saved.mjs'), names = () => S.list().map(e => e.name).sort();
const report = { v: 1, at: { lat: 39.68123456, lon: -105.88 }, sides: {} };

test('a saved report reaches the other device, and a new name and a deletion follow it', async () => {
  const id = S.save('report', '  Berthoud   north ', report); await S.sync(); assert.equal(S.state, 'account'); assert.deepEqual(names(), ['Berthoud north']); assert.equal(S.find(id).data.at.lat, 39.6812);
  on(laptop); await S.sync(); assert.deepEqual(names(), ['Berthoud north']); S.change(id, { name: 'Current Creek' }); await S.sync();
  on(phone); await S.sync(); assert.deepEqual(names(), ['Current Creek']); S.remove(id); await S.sync(); assert.equal(cloud.docs.size, 0);
  on(laptop); await S.sync(); assert.deepEqual(names(), []);
});
test('without a connection it stays on the device, and goes up later. A deletion waits too', async () => {
  on(phone); cloud.fail = 503; const id = S.save('route', 'Hidden Lake', { line: [] }); await S.sync(); assert.equal(S.state, 'waiting'); assert.deepEqual(names(), ['Hidden Lake']);
  cloud.fail = 0; await S.sync(); assert.equal(cloud.docs.size, 1); cloud.fail = 503; S.remove(id); await S.sync(); cloud.fail = 0; assert.equal(cloud.docs.size, 1); await S.sync(); assert.equal(cloud.docs.size, 0); assert.deepEqual(names(), []);
});
test('until the rules are published reports stay on the device and the page can say so', async () => { cloud.fail = 403; const id = S.save('report', 'x', report); await S.sync(); assert.equal(S.state, 'closed'); assert.deepEqual(names(), ['x']); cloud.fail = 0; S.remove(id); await S.sync(); });
test('one person’s reports never reach the next person to sign in on the same device', async () => {
  on(phone); S.save('report', 'mine', report); await S.sync(); uid = 'other'; assert.deepEqual(names(), []); await S.sync(); assert.ok(![...cloud.docs.keys()].some(k => k.startsWith('other/')));
  uid = null; const free = S.save('report', 'made signed out', report); await S.sync(); assert.equal(S.state, 'device'); assert.equal(names().length, 2); uid = 'me'; await S.sync(); assert.equal(cloud.docs.size, 2); assert.ok(S.find(free).uid);
});
test('the rules let a person reach only their own saved reports, with the fields saved.mjs sends', () => { const r = readFileSync('firestore.rules', 'utf8'), s = r.slice(r.indexOf('match /saved/')); assert.equal(s.slice(0, s.indexOf('match /widgets')).match(/request\.auth\.uid == uid/g).length, 2); assert.match(s, /hasOnly\(\['at', 'data'\]\)/); });

// A made-up mountain: a ridge running north to south, 20 degrees on its west side. The east side is 35 degrees, and flat from 700 m out.
const top = -105.88, wide = 111200 * Math.cos(39.68 * Math.PI / 180), tan = d => Math.tan(d * Math.PI / 180), ridge = lon => { const x = (lon - top) * wide; return x < 0 ? 3500 + x * tan(20) : 3500 - Math.min(x, 700) * tan(35); };
const lonAt = x => x / (SIZE * 2 ** Z) * 360 - 180, tile = (z, x) => { const d = new Uint8ClampedArray(SIZE * SIZE * 4); for (let i = 0; i < SIZE * SIZE; i++) { const v = ridge(lonAt(x * SIZE + i % SIZE + .5)) + 32768; d[i * 4] = v >> 8; d[i * 4 + 1] = v & 255; d[i * 4 + 2] = v % 1 * 256; } return d; }, east = m => top + m / wide;
const plan = async line => { const h = await ground(around(line, 1.7), tile), P = walk(line, h); return { h, P, ...choose(P, h) }; };
test('the points picked on a line over a ridge are on its steep side, one for each height, with the climb and the drop', async () => {
  const line = [[39.68, east(-700)], [39.68, east(690)]], { P, picks, steep, covered } = await plan(line), { up, down } = climb(P), near = (a, b, d) => assert.ok(Math.abs(a - b) < d, `${a} ${b}`);
  near(length(line), 1.39, .01); near(up, 255, 12); near(down, 483, 15); assert.ok(picks.length >= 2 && picks.length <= 5); const slid = picks.filter(p => !p.top); assert.ok(slid.length >= 2); for (const p of slid) { assert.equal(p.side, 'E'); assert.ok(p.cross > 0); near(p.slope, 35, 3); } assert.ok(Math.abs(slid[0].z - slid[1].z) >= 150); near(steep, .69, .08); assert.ok(covered <= steep);
});
test('a line on the flat below a steep face is told of the face above it, and one far from it is not', async () => {
  const under = await plan([[39.68, east(780)], [39.685, east(780)]]); const face = under.picks.find(p => p.under); assert.ok(face && face.side === 'E' && face.cross === 0 && face.rise > 50, JSON.stringify(under.picks)); assert.ok(face.lon < east(710)); assert.ok(under.steep > .4);
  const beyond = await plan([[39.68, east(1300)], [39.685, east(1300)]]); assert.equal(beyond.steep, 0); assert.ok(longer(beyond.P, beyond.h) > .5, 'a long slide from the same face still gets there');
  const away = await plan([[39.68, east(2200)], [39.685, east(2200)]]); assert.equal(away.steep, 0); assert.equal(longer(away.P, away.h), 0); assert.deepEqual(away.picks.map(p => [p.top, p.side]), [[true, 'flat']]);
  const behind = await plan([[39.68, east(-150)], [39.685, east(-150)]]); assert.ok(behind.picks.every(p => p.side !== 'E'), 'the far side of the ridge cannot reach it');
});
test('the ground at one point has a side only when it slopes', async () => { const h = await ground(around([[39.68, top]], 2), tile); assert.equal(lie(h, 39.68, east(300)).side, 'E'); assert.equal(lie(h, 39.68, east(-300)).side, 'W'); assert.equal(lie(h, 39.68, east(1200)).side, 'flat'); });
