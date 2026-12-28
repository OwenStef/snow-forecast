import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { heights, walk, split, climb, length, apart, Z } from './public/pit/path.mjs';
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

// A made-up mountain: a ridge running north to south, so that its west side faces west and its east side faces east, 20 degrees each.
const top = -105.88, ridge = lon => 3500 - Math.abs(lon - top) * 111200 * Math.cos(39.68 * Math.PI / 180) * Math.tan(20 * Math.PI / 180);
const lonAt = x => x / (256 * 2 ** Z) * 360 - 180, tile = (x, y) => { const d = new Uint8ClampedArray(256 * 256 * 4); for (let i = 0; i < 65536; i++) { const v = ridge(lonAt(x * 256 + i % 256 + .5)) + 32768; d[i * 4] = v >> 8; d[i * 4 + 1] = v & 255; d[i * 4 + 2] = v % 1 * 256; } return d; };
test('a line over a ridge is split where the ground turns, with the climb and the drop', async () => {
  const line = [[39.68, top - .012], [39.68, top + .012]], P = await walk(line, heights(tile)), { bands, parts } = split(P), { up, down } = climb(P);
  assert.ok(Math.abs(length(line) - 2.054) < .01); assert.deepEqual([...new Set(parts.map(p => p.side))], ['W', 'E']); assert.equal(bands.length, 2); assert.ok(up > 350 && up < 380 && down > 350 && down < 380, `${up} ${down}`);
  assert.equal(parts[0].from, 0); assert.equal(parts.at(-1).to, P.length - 1); parts.slice(1).forEach((p, i) => assert.equal(p.from, parts[i].to + 1));
});
test('level ground is called flat, and a very tall route still has only four bands', async () => {
  const flat = split(await walk([[39.68, top], [39.69, top]], async () => 3000)); assert.deepEqual(flat.parts.map(p => p.side), ['flat']); assert.equal(flat.bands.length, 1);
  const tall = split(await walk([[39.68, top], [39.71, top]], async lat => 1500 + (lat - 39.68) * 80000)); assert.equal(tall.bands.length, 4); assert.ok(tall.parts.every(p => p.side === 'S')); assert.ok(apart([39.68, top], [39.71, top]) > 3);
});
