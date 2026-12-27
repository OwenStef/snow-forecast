import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, verify } from 'node:crypto';
import { hits, message, phones, run, upcoming } from './alerts.mjs';
import { allowed, encrypt, newKeys, signature } from './push.mjs';

const NOW = Date.parse('2026-12-28T20:00Z'); // noon in California, on a Monday
const region = (snow, made = NOW) => ({ made: new Date(made).toISOString(), tz: 'America/Los_Angeles', start: '2026-12-28',
  resorts: Object.entries(snow).map(([id, days]) => { const b = Array(30).fill(0); days.forEach((v, i) => { b[i * 2] = v / 2; b[i * 2 + 1] = v / 2; }); return { id, name: id.toUpperCase(), average: { base: b.map(() => 0), mid: b, summit: b } }; }) });
const phone = (over = {}) => ({ endpoint: 'https://web.push.apple.com/' + 'x'.repeat(30), p256dh: 'k', auth: 'a', tz: 'America/Los_Angeles', ...over });
const opts = (over = {}) => ({ prefs: { fav: ['kirkwood'], elev: 'mid' }, alerts: { limit: 12, devices: { a: phone() } }, ...over });

test('encryption matches the example in RFC 8291', () => {
  const raw = s => Buffer.from(s, 'base64url');
  const out = encrypt('When I grow up, I want to be a watermelon', { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' }, raw('DGv6ra1nlYgDCS1FRnbzlw'), raw('yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw'));
  assert.equal(out.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});
test('the signature names the push service and verifies', () => {
  const k = newKeys(), [, jwt] = signature('https://web.push.apple.com/abc', k, 'https://example.com/').match(/t=([^,]+)/), [h, p, s] = jwt.split('.');
  const pub = Buffer.from(k.publicKey, 'base64url'), key = createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
  assert.ok(verify('sha256', Buffer.from(`${h}.${p}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
  assert.equal(JSON.parse(Buffer.from(p, 'base64url')).aud, 'https://web.push.apple.com');
});
test('only real push services are called', () => {
  assert.ok(allowed('https://fcm.googleapis.com/fcm/send/x'));
  for (const u of ['http://web.push.apple.com/x', 'https://evil.com/x', 'https://web.push.apple.com.evil.com/', 'https://a@web.push.apple.com/', 'https://localhost/', 7, null]) assert.ok(!allowed(u), String(u));
});
test('a storm alerts once, and the next storm alerts again', () => {
  const at = snow => upcoming([region({ kirkwood: snow })], NOW), first = hits(opts(), {}, at([0, 8, 7, 0, 0]));
  assert.equal(first.length, 1);
  assert.equal(first[0].until, '2026-12-31');
  const told = { kirkwood: first[0].until };
  assert.equal(hits(opts(), told, at([0, 15, 15, 5, 0])).length, 0, 'grew, and ran a day late');
  assert.equal(hits(opts(), told, at([0, 8, 7, 0, 13])).length, 1);
  assert.equal(hits(opts(), {}, at([0, 5, 6, 0, 0])).length, 0);
});
test('days that passed and old forecasts do not count', () => {
  assert.equal(upcoming([region({ kirkwood: [20, 0, 1] })], NOW + 24 * 36e5).kirkwood.days.mid[0].snow, 0);
  assert.deepEqual(upcoming([region({ kirkwood: [20] }, NOW - 31 * 36e5), null], NOW), {});
});
test('damaged options are ignored', () => {
  const places = upcoming([region({ kirkwood: [20] })], NOW);
  for (const o of [null, {}, { alerts: { limit: 'x' } }, { prefs: { fav: 'kirkwood' }, alerts: { limit: 1 } }, { prefs: { fav: ['__proto__', null, 'constructor'] }, alerts: { limit: 1 } }]) assert.deepEqual(hits(o, {}, places), []);
  assert.deepEqual(phones({ alerts: { devices: { a: null, b: { endpoint: 'https://evil.com' }, c: 5 } } }, [], NOW), []);
});
test('alerts wait for the morning', () => {
  assert.equal(phones(opts(), [], NOW).length, 1);
  assert.equal(phones(opts(), [], NOW + 12 * 36e5).length, 0);
});
test('messages read well', () => {
  const p = upcoming([region({ kirkwood: [0, 8, 7], northstar: [0, 0, 14] })], NOW), n = f => message(hits(opts({ prefs: { fav: f } }), {}, p)).notification;
  assert.equal(n(['kirkwood']).title, '15″ of snow forecast at KIRKWOOD');
  assert.equal(n(['kirkwood']).body, 'Tuesday to Wednesday. Tap for the full forecast.');
  assert.ok(n(['kirkwood']).navigate.endsWith('/#kirkwood'));
  assert.equal(n(['northstar', 'kirkwood']).body, 'KIRKWOOD 15″ and NORTHSTAR 14″, over the next 5 days.');
});
test('a whole run sends once, forgets dead phones and deleted accounts, and logs no one', async () => {
  const docs = { users: { u1: { options: JSON.stringify(opts()) }, u2: { options: '{bad' }, u3: { options: JSON.stringify(opts({ alerts: { limit: 12, devices: { z: phone({ endpoint: 'https://web.push.apple.com/' + 'd'.repeat(30) }) } } })) } }, alertState: { ghost: { state: '{}' } }, server: {} };
  const db = { get: async p => { const [a, b] = p.split('/'); return docs[a][b] ?? null; }, set: async (p, o) => { const [a, b] = p.split('/'); docs[a][b] = o; }, create: async (a, b, o) => { assert.ok(!docs[a][b]); docs[a][b] = o; }, remove: async p => { const [a, b] = p.split('/'); delete docs[a][b]; }, list: async a => ({ ...docs[a] }) };
  const places = upcoming([region({ kirkwood: [0, 20] })], NOW), calls = [], logs = [];
  const post = async d => { calls.push(d.endpoint); return d.endpoint.includes('ddd') ? 410 : 201; }, go = () => run({ db, places, post, now: NOW, log: m => logs.push(m) });
  const key = await go();
  assert.equal(calls.length, 2);
  assert.equal(await go(), key, 'the signing key stays the same');
  assert.equal(calls.length, 2, 'nothing is sent twice, and the dead phone is not tried again');
  assert.ok(!docs.alertState.ghost);
  assert.ok(!logs.join().match(/u1|kirkwood|apple/));
});
test('when nothing gets through, the next run tries again', async () => {
  const state = {}, db = { get: async () => newKeys(), set: async (p, o) => { state[p] = o; }, list: async a => a === 'users' ? { u1: { options: JSON.stringify(opts()) } } : state['alertState/u1'] ? { u1: state['alertState/u1'] } : {}, remove: async () => {} };
  let n = 0; const go = s => run({ db, places: upcoming([region({ kirkwood: [20] })], NOW), post: async () => { n++; return s; }, now: NOW, log() {} });
  await go(503); await go(201); await go(201);
  assert.equal(n, 2);
});
