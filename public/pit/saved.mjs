// Saved snowpack reports and routes. Each one is kept on this device, so it opens without signal, and goes to the person's account when they are signed in.
// An entry: { id, kind: 'report' or 'route', name, at [ms, last change], data, uid [whose account it is in], sent [the at that account has] }.
// The newest change wins. An entry that was in the account and no longer is was deleted on another device.
const KEY = 'storm-saved-', GONE = 'storm-saved.gone', FULL = 'This device has no room left for the site. Delete a saved report or route, then try again.';
const A = () => globalThis.SnowAccount, who = () => A()?.session()?.uid ?? null;
const read = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
// Four decimals keep a point to 11 m and a layer to far less than a millimeter, and a report to about 25 KB.
const pack = v => JSON.stringify(v, (k, x) => typeof x === 'number' ? Math.round(x * 1e4) / 1e4 : x);
const write = e => { try { localStorage.setItem(KEY + e.id, pack(e)); } catch { throw new Error(FULL); } };
const every = () => Array.from({ length: localStorage.length }, (_, i) => localStorage.key(i)).filter(k => k.startsWith(KEY)).map(read).filter(e => e?.id && e.data);
const told = () => globalThis.document?.dispatchEvent(new Event('snowpack-saved'));
// What someone else's account left on this device stays out of sight, and out of this person's account.
const mine = e => !e.uid || !who() || e.uid === who();

export const list = () => every().filter(mine).sort((a, b) => b.at - a.at);
export const find = id => { const e = /^[a-z0-9]+$/.test(id) ? read(KEY + id) : null; return e && mine(e) ? e : null; };
export function save(kind, name, data) {
  const id = Array.from(crypto.getRandomValues(new Uint8Array(16)), b => (b % 36).toString(36)).join(''), e = { id, kind, name: tidy(name), at: Date.now(), data };
  write(e); told(); sync(); return id;
}
const tidy = n => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 80) || 'Untitled';
export function change(id, { name, data }) {
  const e = find(id); if (!e) return;
  write({ ...e, name: name == null ? e.name : tidy(name), data: data ?? e.data, at: Math.max(Date.now(), e.at + 1) }); told(); sync();
}
export function remove(id) {
  const e = find(id); if (!e) return;
  if (e.uid) localStorage.setItem(GONE, JSON.stringify({ ...read(GONE), [id]: e.uid }));
  localStorage.removeItem(KEY + id); told(); sync();
}

// 'device': not signed in. 'account': everything is in the account. 'waiting': no answer yet, so it tries again later.
// 'closed': the account can't hold these until firestore.rules is published.
export let state = 'device';
let busy = null, again = false;
export function sync() {
  if (busy) { again = true; return busy; }
  return busy = (async () => {
    do { again = false; await once(); } while (again);
  })().finally(() => { busy = null; told(); });
}
async function once() {
  const uid = who(); if (!uid) { state = 'device'; return; }
  const cloud = A().cloud, still = () => who() === uid;
  try {
    const there = new Map();
    for (let page = ''; ;) {
      const j = await cloud('GET', `/saved?pageSize=300&mask.fieldPaths=at${page && '&pageToken=' + encodeURIComponent(page)}`);
      for (const d of j.documents ?? []) there.set(d.name.split('/').pop(), Number(d.fields?.at?.integerValue ?? 0));
      if (!(page = j.nextPageToken)) break;
    }
    for (const [id, whose] of Object.entries(read(GONE) ?? {})) if (whose === uid) {
      if (there.has(id)) await cloud('DELETE', '/saved/' + id);
      there.delete(id); const g = read(GONE) ?? {}; delete g[id]; localStorage.setItem(GONE, JSON.stringify(g));
    }
    for (const e of every()) if (still() && (!e.uid || e.uid === uid)) {
      const at = there.get(e.id); there.delete(e.id);
      if (at == null ? e.sent === e.at : at > e.at) { if (at == null) localStorage.removeItem(KEY + e.id); else await take(e.id); }
      else {
        if (at !== e.at) await cloud('PATCH', '/saved/' + e.id, { fields: { at: { integerValue: String(e.at) }, data: { stringValue: pack({ kind: e.kind, name: e.name, data: e.data }) } } });
        // It may have been changed or deleted here while that was on its way.
        const now = read(KEY + e.id); if (now && (now.uid !== uid || now.sent !== e.at)) write({ ...now, uid, sent: e.at });
      }
    }
    for (const id of there.keys()) if (still()) await take(id);
    state = 'account';
  } catch (e) { state = e.status === 403 ? 'closed' : who() ? 'waiting' : 'device'; }
  async function take(id) {
    const f = (await cloud('GET', '/saved/' + id)).fields, at = Number(f.at.integerValue); let d; try { d = JSON.parse(f.data.stringValue); } catch { return; }
    const now = read(KEY + id); if (still() && !read(GONE)?.[id] && !(now?.at > at) && d?.data) write({ id, kind: d.kind === 'route' ? 'route' : 'report', name: tidy(d.name), at, data: d.data, uid, sent: at });
  }
}
