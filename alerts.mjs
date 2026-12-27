// Storm alerts: after each refresh, tells people when a favorite is due the snow total they chose.
// Runs in GitHub Actions with FIREBASE_KEY (a service account's JSON key) in the environment. Without it, it does nothing.
// Choices and phones are in each person's saved options (public/alerts.js). What was already sent is in alertState/{uid},
// and the signing keys are in server/push. firestore.rules lets no app read either one.
// This repository's logs are public: print counts only, never a person's id, places or push address.
import { createSign } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import { average, REGIONS } from './engine.mjs';
import { allowed, newKeys, send } from './push.mjs';
const SITE = 'https://owenstef.github.io/snow-forecast/', DAYS = 5, HOUR = 3600e3, ELEV = ['base', 'mid', 'summit'];
const plus = (d, n) => new Date(Date.parse(d + 'T12:00Z') + n * 24 * HOUR).toISOString().slice(0, 10);
const name = (d, o = { weekday: 'long' }) => new Date(d + 'T12:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', ...o });
const hour = (now, tz) => { try { return +new Date(now).toLocaleString('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }); } catch { return 12; } };

// The next five days at every place, as the page shows them. A forecast day runs 6am to 6am.
export function upcoming(regions, now = Date.now()) {
  const out = {};
  for (const d of regions) {
    if (!d || now - Date.parse(d.made) > 30 * HOUR) continue;
    const today = new Date(now - 6 * HOUR).toLocaleDateString('en-CA', { timeZone: d.tz });
    const skip = Math.max(0, Math.round((Date.parse(today) - Date.parse(d.start)) / (24 * HOUR)));
    for (const r of d.resorts) {
      const days = {};
      for (const e of ELEV) {
        const b = r.average?.[e] ?? average(Object.values(r.models).map(m => m[e]));
        days[e] = Array.from({ length: DAYS }, (_, i) => skip + i).map(i => ({ date: plus(d.start, i), snow: (b[i * 2] || 0) + (b[i * 2 + 1] || 0) }));
      }
      out[r.id] = { name: r.name, days };
    }
  }
  return out;
}

// Which favorites to tell a person about. told[id] is the last day an earlier alert covered: snow up to then never
// counts again, so one storm gives one alert however often its forecast changes, and the next storm gives its own.
export function hits(options, told, places) {
  const limit = +options?.alerts?.limit, fav = options?.prefs?.fav, e = ELEV.includes(options?.prefs?.elev) ? options.prefs.elev : 'mid';
  if (!(limit > 0) || !Array.isArray(fav)) return [];
  return [...new Set(fav)].filter(id => Object.hasOwn(places, id)).flatMap(id => {
    const days = places[id].days[e].filter(d => !(told[id] >= d.date)), snow = days.reduce((a, d) => a + d.snow, 0);
    if (snow < limit) return [];
    const wet = days.filter(d => d.snow >= 1), first = (wet[0] ?? days[0]).date, last = (wet.at(-1) ?? days.at(-1)).date;
    return [{ id, name: places[id].name, snow, first, last, until: plus(last, 1) }]; // a day's slack for a storm that slows down
  }).sort((a, b) => b.snow - a.snow);
}

export function message(list) {
  const amount = h => Math.round(h.snow) + '″', [a] = list, show = list.slice(0, 4).map(h => `${h.name} ${amount(h)}`);
  const words = list.length > 4 ? `${show.join(', ')} and ${list.length - 4} more` : show.length > 1 ? `${show.slice(0, -1).join(', ')} and ${show.at(-1)}` : show[0];
  const one = list.length === 1;
  // This shape lets an iPhone show the alert by itself (Declarative Web Push). Other browsers use public/sw.js.
  return { web_push: 8030, notification: {
    title: one ? `${amount(a)} of snow forecast at ${a.name}` : `Snow forecast at ${list.length} favorites`,
    body: one ? `${a.first === a.last ? name(a.first) : `${name(a.first)} to ${name(a.last)}`}. Tap for the full forecast.` : `${words}, over the next ${DAYS} days.`,
    navigate: SITE + '#' + (one ? a.id : 'favorites') } };
}

// This person's phones that can be called now. Between 9pm and 7am where the phone is, the alert waits for a later refresh.
export const phones = (options, gone, now = Date.now()) => Object.entries(options?.alerts?.devices ?? {})
  .filter(([id, d]) => d && allowed(d.endpoint) && !gone.includes(d.endpoint.slice(-24)) && hour(now, d.tz) >= 7 && hour(now, d.tz) < 21).slice(0, 10).map(x => x[1]);

export async function run({ db, places, post = send, now = Date.now(), log = console.log }) {
  let keys = await db.get('server/push');
  if (!keys) await db.create('server', 'push', keys = newKeys());
  const users = await db.list('users'), states = await db.list('alertState');
  let sent = 0, on = 0, failed = 0;
  for (const [uid, u] of Object.entries(users)) {
    let options;
    try { options = JSON.parse(u.options); } catch { continue; }
    try {
      const was = JSON.parse(states[uid]?.state ?? '{}'), told = was.told ?? {}, gone = was.gone ?? [], to = phones(options, gone, now);
      if (!to.length) continue;
      on++;
      const list = hits(options, told, places);
      if (!list.length) continue;
      const keep = Object.fromEntries(Object.entries(told).filter(([, d]) => d >= plus(new Date(now).toISOString().slice(0, 10), -2)));
      const save = (told, gone) => db.set(`alertState/${uid}`, { state: JSON.stringify({ told, gone: gone.slice(-20) }) });
      // Saved before sending, so a crash in between can lose an alert but never repeat one.
      await save({ ...keep, ...Object.fromEntries(list.map(h => [h.id, h.until])) }, gone);
      const got = await Promise.all(to.map(d => post(d, message(list), { publicKey: keys.publicKey, privateKey: keys.privateKey }, SITE).catch(() => 0)));
      const dead = to.filter((_, i) => got[i] === 404 || got[i] === 410).map(d => d.endpoint.slice(-24)), ok = got.filter(s => s >= 200 && s < 300).length;
      sent += ok;
      failed += got.length - ok - dead.length;
      if (!ok) await save(keep, [...gone, ...dead]); // nothing arrived, so try again next time
      else if (dead.length) await save({ ...keep, ...Object.fromEntries(list.map(h => [h.id, h.until])) }, [...gone, ...dead]);
    } catch { failed++; }
  }
  for (const uid of Object.keys(states)) if (!users[uid]) await db.remove(`alertState/${uid}`); // deleted accounts
  log(`Storm alerts: ${on} people reachable now, ${sent} notifications sent, ${failed} failed`);
  return keys.publicKey;
}

// The few Firestore calls this needs. Every value is a string.
export async function firestore(account, get = fetch) {
  const b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000);
  const claim = `${b({ alg: 'RS256', typ: 'JWT' })}.${b({ iss: account.client_email, scope: 'https://www.googleapis.com/auth/datastore', aud: 'https://oauth2.googleapis.com/token', iat: t, exp: t + 3600 })}`;
  const jwt = `${claim}.${createSign('RSA-SHA256').update(claim).sign(account.private_key, 'base64url')}`;
  const ask = async (what, url, init) => {
    const r = await get(url, { signal: AbortSignal.timeout(30e3), ...init });
    if (r.status === 404 && what === 'read') return null;
    if (!r.ok) throw Error(`Firestore ${what} failed with ${r.status}`);
    return r.json();
  };
  const { access_token } = await ask('sign-in', 'https://oauth2.googleapis.com/token', { method: 'POST', body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: jwt }) });
  const root = `https://firestore.googleapis.com/v1/projects/${account.project_id}/databases/(default)/documents/`, headers = { Authorization: `Bearer ${access_token}`, 'Content-Type': 'application/json' };
  const open = d => Object.fromEntries(Object.entries(d.fields ?? {}).map(([k, v]) => [k, v.stringValue])), pack = o => JSON.stringify({ fields: Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { stringValue: v }])) });
  return {
    get: path => ask('read', root + path, { headers }).then(d => d && open(d)),
    set: (path, o) => ask('write', root + path, { method: 'PATCH', headers, body: pack(o) }),
    create: (where, id, o) => ask('create', `${root}${where}?documentId=${id}`, { method: 'POST', headers, body: pack(o) }), // fails if it exists
    remove: path => ask('delete', root + path, { method: 'DELETE', headers }),
    async list(where) {
      const out = {};
      for (let page = ''; page != null;) {
        const j = await ask('list', `${root}${where}?pageSize=300&pageToken=${encodeURIComponent(page)}`, { headers });
        for (const d of j.documents ?? []) out[d.name.split('/').at(-1)] = open(d);
        page = j.nextPageToken || null;
      }
      return out;
    },
  };
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  if (!process.env.FIREBASE_KEY) console.log('Storm alerts are not set up: there is no FIREBASE_KEY secret');
  else {
    let account;
    try { account = JSON.parse(process.env.FIREBASE_KEY); } catch { throw Error('FIREBASE_KEY is not the JSON key file'); } // the parser's own message would quote it
    const dir = new URL('./public/data/', import.meta.url), read = id => readFile(new URL(id + '.json', dir), 'utf8').then(JSON.parse).catch(() => null);
    const key = await run({ db: await firestore(account), places: upcoming(await Promise.all(REGIONS.map(g => read(g.id)))) });
    await writeFile(new URL('alerts.json', dir), JSON.stringify({ key })); // the page offers alerts once this file exists
  }
}
