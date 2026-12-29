// The parts of the page for saved snowpack reports and routes: the save box on a report or route, and the list of everything saved.
import * as S from './saved.mjs';
import { E } from './view.mjs';
export const when = t => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...new Date(t).getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' } });
const day = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
export const link = e => e.kind === 'route' ? `route.html#saved/${e.id}` : `./#saved/${e.id}`;
// Where the saved ones are, in words. Only 'account' may promise other devices.
export const held = () => S.state === 'account' ? 'Saved to your account and on this device. It opens without signal too.' : S.state === 'device' ? 'Saved on this device only. <a href="../account.html">Sign in</a> to have it on your others.' : S.state === 'waiting' ? 'Saved on this device. It goes to your account when there is a connection.' : 'Saved on this device only, for now. Your account can’t hold reports yet.';
// Signing in from here comes back here.
document.addEventListener('click', e => { if (e.target.closest?.('a[href="../account.html"]')) try { sessionStorage.setItem('next', 'pit/' + location.pathname.split('/').pop().replace('index.html', '') + (/^#saved\/[a-z0-9]+$/.test(location.hash) ? location.hash : '')); } catch {} });
// The nearest place we forecast makes a better first name than two numbers.
export async function near(lat, lon) {
  try {
    const read = async f => (await fetch(`../data/${f}.json`)).json(), [G, T] = await Promise.all([read('regions'), read('spots').then(d => d.spots, () => ({}))]); let best, far = 12;
    // Touring spots keep their points in spots.json
    for (const r of G.flatMap(g => g.resorts.map(r => ({ name: r.name, lat: r.lat ?? T[r.id]?.lat, lon: r.lon ?? T[r.id]?.lon })))) if (r.lat != null) { const d = Math.hypot((r.lat - lat) * 111.2, (r.lon - lon) * 111.2 * Math.cos(lat * Math.PI / 180)); if (d < far) far = d, best = r; }
    return best ? `Near ${best.name}` : null;
  } catch { return null; }
}
// Draws the save box in box. it: { id [when it is a saved one], kind, lat, lon, data: () => what to save }. After the first save, later calls update that one.
export function saver(box, it) {
  const e = it.id && S.find(it.id), first = `${it.lat.toFixed(3)}, ${it.lon.toFixed(3)}, ${day(Date.now())}`;
  box.className = 'save'; box.innerHTML = `<input aria-label="Name" maxlength="80" value="${E(e ? e.name : first)}"><button>${e ? 'Rename' : 'Save'}</button><p class="s" role="status">${e ? `Made ${when(e.data.made ?? e.at)}, from the weather up to then. ${it.kind === 'report' ? `The model’s part does not change. <a href="./#${it.lat.toFixed(4)},${it.lon.toFixed(4)}">Build it with today’s weather</a>` : 'It does not change.'}` : ''}</p>`;
  const [name, go, say] = box.children; let typed = false; name.oninput = () => { typed = true; };
  if (!e) near(it.lat, it.lon).then(n => { if (n && !typed) name.value = `${n}, ${day(Date.now())}`; });
  go.onclick = async () => {
    try {
      if (it.id) S.change(it.id, { name: name.value }); else { it.id = S.save(it.kind, name.value, it.data()); it.saved?.(it.id); }
      typed = true; go.textContent = 'Rename'; say.innerHTML = 'Saved on this device.'; await S.sync(); say.innerHTML = held();
    } catch (x) { say.textContent = x.message; }
  };
}
// The list of everything saved. Deleting takes two taps, because it reaches the person's other devices.
export function shelf(box) {
  let sure = null;
  const draw = () => {
    const L = S.list(); box.className = 'shelf'; box.innerHTML = L.length ? `<h2>Saved</h2><ul>${L.map(e => `<li><a href="${link(e)}"><b>${E(e.name)}</b><small>${e.kind === 'route' ? 'Route' : 'Report'}, made ${when(e.data.made ?? e.at)}</small></a><button data-id="${E(e.id)}">${sure === e.id ? 'Tap again to delete' : 'Delete'}</button></li>`).join('')}</ul><p class="s">${S.state === 'account' ? 'These are in your account and on this device.' : S.state === 'device' ? 'These are on this device only. <a href="../account.html">Sign in</a> to have them on your others.' : S.state === 'waiting' ? 'Changes go to your account when there is a connection.' : 'These are on this device only, for now. Your account can’t hold reports yet.'}</p>` : '';
  };
  box.onclick = e => { const b = e.target.closest('[data-id]'); if (!b) return; if (sure === b.dataset.id) { sure = null; S.remove(b.dataset.id); } else { sure = b.dataset.id; draw(); box.querySelector(`[data-id="${sure}"]`)?.focus(); } };
  document.addEventListener('snowpack-saved', draw); addEventListener('storage', draw); draw(); S.sync();
}
