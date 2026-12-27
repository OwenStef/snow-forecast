// Web Push with nothing but Node: message encryption (RFC 8291, RFC 8188) and the sender's signature (RFC 8292).
import { createCipheriv, createECDH, createPrivateKey, hkdfSync, randomBytes, sign } from 'node:crypto';
const b64 = b => Buffer.from(b).toString('base64url'), raw = s => Buffer.from(s, 'base64url');
const hkdf = (salt, key, info, n) => Buffer.from(hkdfSync('sha256', key, salt, info, n));

export function newKeys() {
  const e = createECDH('prime256v1');
  e.generateKeys();
  return { publicKey: b64(e.getPublicKey()), privateKey: b64(e.getPrivateKey()) };
}

// salt and mine (the one-time private key) are only passed in by the test, which checks the RFC's own example.
export function encrypt(text, sub, salt = randomBytes(16), mine) {
  const e = createECDH('prime256v1');
  if (mine) e.setPrivateKey(mine); else e.generateKeys();
  const theirs = raw(sub.p256dh), pub = e.getPublicKey();
  const ikm = hkdf(raw(sub.auth), e.computeSecret(theirs), Buffer.concat([Buffer.from('WebPush: info\0'), theirs, pub]), 32);
  const c = createCipheriv('aes-128-gcm', hkdf(salt, ikm, 'Content-Encoding: aes128gcm\0', 16), hkdf(salt, ikm, 'Content-Encoding: nonce\0', 12));
  const head = Buffer.alloc(21);
  salt.copy(head); head.writeUInt32BE(4096, 16); head[20] = pub.length;
  return Buffer.concat([head, pub, c.update(Buffer.concat([Buffer.from(text), Buffer.of(2)])), c.final(), c.getAuthTag()]);
}

export function signature(endpoint, keys, site, now = Date.now()) {
  const p = raw(keys.publicKey), part = o => b64(JSON.stringify(o));
  const key = createPrivateKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: b64(p.subarray(1, 33)), y: b64(p.subarray(33)), d: keys.privateKey } });
  const body = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud: new URL(endpoint).origin, exp: Math.floor(now / 1000) + 12 * 3600, sub: site })}`;
  return `vapid t=${body}.${b64(sign('sha256', Buffer.from(body), { key, dsaEncoding: 'ieee-p1363' }))}, k=${keys.publicKey}`;
}

// The address comes from a person's own account, so only the browsers' real push services are ever called.
const SERVICES = /^(web\.push\.apple\.com|[\w-]+\.push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|[\w-]+\.notify\.windows\.com)$/;
export function allowed(endpoint) {
  try { const u = new URL(endpoint); return u.protocol === 'https:' && !u.port && !u.username && SERVICES.test(u.hostname); } catch { return false; }
}

// Resolves to the push service's status: 201 is sent, 404 and 410 mean the phone no longer wants alerts.
export async function send(sub, message, keys, site, get = fetch) {
  const r = await get(sub.endpoint, {
    method: 'POST', redirect: 'error', signal: AbortSignal.timeout(20e3), body: encrypt(JSON.stringify(message), sub),
    headers: { TTL: '43200', Urgency: 'normal', 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', Authorization: signature(sub.endpoint, keys, site) },
  });
  return r.status;
}
