// Colors on a map for the way each slope faces, worked out in the browser from the same heights as terrain.mjs.
// It never shows steepness: these heights read steep ground too gentle, and a pale slope would look like a safe one.
import { picture, decode, quarter, SIZE, WAY } from './terrain.mjs';
// Around the compass: cool colors for the shady side, warm ones for the sunny side. No red or green, which people read as danger and go.
export const SIDES = [['N', 'North', '#2f5fc4'], ['NE', 'Northeast', '#3f9fd8'], ['E', 'East', '#7fd0d6'], ['SE', 'Southeast', '#f0dc82'], ['S', 'South', '#f5b32e'], ['SW', 'Southwest', '#e07b28'], ['W', 'West', '#a8577e'], ['NW', 'Northwest', '#6a4bb0']];
export const FLAT = 5, NEAR = 9;
const RGB = SIDES.map(([, , c]) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
// The side each pixel faces, 0 to 7, or 255 where it is close to flat. at(x, y) gives a height, also up to k pixels outside the tile; m is a pixel in meters.
export function facing(at, m, size = SIZE) {
  const k = Math.max(1, Math.round(WAY / 2 / m)), n = size + 2 * k, H = new Float32Array(n * n), o = new Uint8Array(size * size), flat = Math.tan(FLAT * Math.PI / 180) * 2 * k * m * (2 * k + 1);
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) H[y * n + x] = at(x - k, y - k);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let e = 0, s = 0; for (let j = 0; j <= 2 * k; j++) { e += H[(y + j) * n + x + 2 * k] - H[(y + j) * n + x]; s += H[(y + 2 * k) * n + x + j] - H[y * n + x + j]; }
    o[y * size + x] = Math.hypot(e, s) < flat ? 255 : Math.round(Math.atan2(-e, s) / Math.PI * 4 + 8) % 8;
  }
  return o;
}
// Leaflet's layer over the heights: paint(at, m, SIZE) gives the picture of one 512 pixel tile, and at(x, y) and m are as in facing().
// With edges, the eight tiles around it load too, for a paint that looks past the edge. All are kept so that they load once.
const kept = new Map();
const read = async (z, x, y) => { const d = await picture(z, x, y); if (d) return decode(d); if (z < 1) throw new Error('No map'); return quarter(await load(z - 1, x >> 1, y >> 1), x & 1, y & 1); };
export const load = (z, x, y) => { const n = 2 ** z, k = [z, x = (x % n + n) % n, y].join('/'); let p = kept.get(k); if (p) kept.delete(k); else { p = read(z, x, y); p.catch(() => kept.delete(k)); } kept.set(k, p); if (kept.size > 48) kept.delete(kept.keys().next().value); return p; };
export function grounds(L, options, paint, edges = false) {
  return new (L.GridLayer.extend({
    createTile({ x, y, z }, done) {
      const c = document.createElement('canvas'); c.width = c.height = SIZE; const Z = z - 1, lat = Math.atan(Math.sinh(Math.PI * (1 - 2 * (y + .5) / 2 ** Z))), m = 40075016 * Math.cos(lat) / SIZE / 2 ** Z;
      Promise.all([-1, 0, 1].flatMap(j => [-1, 0, 1].map(i => !edges && (i || j) ? null : load(Z, x + i, y + j).catch(e => { if (i || j) return null; throw e; })))).then(T => {
        const at = (a, b) => { const i = a < 0 ? 0 : a < SIZE ? 1 : 2, j = b < 0 ? 0 : b < SIZE ? 1 : 2, t = T[j * 3 + i]; return t ? t[(b - (j - 1) * SIZE) * SIZE + a - (i - 1) * SIZE] : T[4][Math.min(SIZE - 1, Math.max(0, b)) * SIZE + Math.min(SIZE - 1, Math.max(0, a))]; };
        c.getContext('2d').putImageData(paint(at, m, SIZE), 0, 0); done(null, c);
      }, e => done(e, c)); return c;
    },
  }))({ tileSize: SIZE, minZoom: NEAR, maxNativeZoom: 14, ...options });
}
export const aspects = (L, options) => grounds(L, { opacity: .5, ...options }, (at, m) => {
  const o = facing(at, m), p = new ImageData(SIZE, SIZE); for (let i = 0; i < o.length; i++) if (o[i] < 8) { const q = RGB[o[i]]; p.data[i * 4] = q[0]; p.data[i * 4 + 1] = q[1]; p.data[i * 4 + 2] = q[2]; p.data[i * 4 + 3] = 255; } return p;
}, true);
// For the maps where people pick a slope: a button on the map that turns the colors on and off, and what they mean right below it.
const KEPT = 'storm-aspect';
export function toggle(L, map) {
  let on = true; try { on = localStorage.getItem(KEPT) !== 'off'; } catch {}
  map.createPane('aspect').style.zIndex = 250; map.getPane('aspect').style.pointerEvents = 'none';
  const tiles = aspects(L, { pane: 'aspect', attribution: '<a href="https://mapterhorn.com/attribution">Mapterhorn</a>' }), key = document.createElement('div'), C = L.control({ position: 'topright' }); let b, lost = false;
  key.className = 'facing'; key.setAttribute('role', 'status'); map.getContainer().after(key);
  const say = () => {
    b.setAttribute('aria-pressed', on); key.hidden = !on;
    key.innerHTML = lost ? '<p>Some of the aspect colors did not load. Move the map to try again.</p>' : map.getZoom() < NEAR ? '<p>Zoom in to see which way each slope faces, in color.</p>' : `<div>${SIDES.map(([k, n, c]) => `<span title="${n}"><i style="background:${c}"></i>${k}</span>`).join('')}</div><p>The colors show only which way a slope faces, not how steep or safe it is.</p>`;
  };
  C.onAdd = () => { b = document.createElement('button'); b.type = 'button'; b.className = 'aspects'; b.textContent = 'Aspect colors'; L.DomEvent.disableClickPropagation(b); b.onclick = () => { on = !on; try { localStorage.setItem(KEPT, on ? 'on' : 'off'); } catch {} on ? tiles.addTo(map) : tiles.remove(); say(); }; return b; };
  C.addTo(map); if (on) tiles.addTo(map); tiles.on('loading', () => { lost = false; }); tiles.on('tileerror', () => { lost = true; say(); }); map.on('zoomend moveend', say); say();
}
