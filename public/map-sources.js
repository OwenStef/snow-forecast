// Where the map's pictures come from outside the US, and the tools that fetch and recolor them. Loaded with maps.js.
// Everything here is asked for by the reader's own browser, so each service has to allow other sites to read it.
window.StormSources = (() => {
  const RAD = 6378137, HOUR = 36e5, rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const once = (u, as, opt) => fetch(u, opt).then(r => { if (!r.ok) throw Error(r.status); return r[as](); });
  // A request that stalls for 4 seconds or fails is asked again, up to 3 times in all. The first answer wins, and 15 seconds after the last ask it counts as failed.
  const get = (u, as = 'json', opt) => new Promise((ok, no) => {
    let asked = 0, failed = 0, t;
    const ask = () => { clearTimeout(t); t = ++asked < 3 ? setTimeout(ask, 4000) : setTimeout(() => no(Error('too slow')), 15000); once(u, as, opt).then(x => { clearTimeout(t); ok(x); }, e => { if (++failed === 3 || e.message === '404') { clearTimeout(t); no(e); } else if (asked === failed) ask(); }); };
    ask();
  });

  // A picture a service draws for exactly what is on the screen, redrawn in our colors. `at` reads what is under a point.
  const nearest = (table, memo = {}) => (r, g, b) => memo[`${r},${g},${b}`] ??= table[`${r},${g},${b}`] ?? (() => { let best, far = 300; for (const k in table) { const [x, y, z] = k.split(','), d = (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2; if (d < far) far = d, best = table[k]; } return best ?? null; })();
  const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d', { willReadFrequently: true })]; };
  const finish = (c, x, im, seen) => { x.putImageData(im, 0, 0); c.at = (u, v) => seen[(v * c.height | 0) * c.width + (u * c.width | 0)]; return c; };
  function recolor(c, x, find, paint) {
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, seen = new Array(c.width * c.height);
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i + 3] < 128 ? null : find(d[i], d[i + 1], d[i + 2]);
      if (v == null) { d[i + 3] = 0; continue; }
      [d[i], d[i + 1], d[i + 2]] = paint(v); d[i + 3] = 255; seen[i / 4] = v; c.any = true;
    }
    return finish(c, x, im, seen);
  }
  async function picture(url, find, paint) {
    const bits = await createImageBitmap(await get(url, 'blob')), [c, x] = canvas(bits.width, bits.height); x.drawImage(bits, 0, 0);
    return recolor(c, x, find, paint);
  }

  // --- Environment Canada's map service, which also holds models for all of North America and for the world
  const GEO = 'https://geo.weather.gc.ca/geomet?service=WMS&version=1.3.0', iso = t => new Date(t).toISOString().slice(0, 19) + 'Z';
  const geo = (layer, v, find, paint, { time, style = '' } = {}) => picture(`${GEO}&layers=${layer}&styles=${style}&request=GetMap&crs=EPSG:3857&bbox=${v.box}&width=${v.w}&height=${v.h}&format=image/png&transparent=true${time ? '&time=' + iso(time) : ''}`, find, paint);
  const about = layer => get(`${GEO}&layer=${layer}&request=GetCapabilities`, 'text').then(xml => ({ last: Date.parse(xml.match(/<Dimension name="time"[^>]*default="([^"]+)"/)[1]), run: Date.parse(xml.match(/<Dimension name="reference_time"[^>]*default="([^"]+)"/)?.[1]) }));
  // What falls in one hour: a kind and an amount, heaviest first
  const FALLS = {};
  [['snow', '000033 002266 005598 0077cb 00edfe'], ['mix', '770077 cb00cb fe00fe fe66fe fea9fe'], ['ice', '770000 cb0000 fe0000 fe6666 fea9a9'], ['mix', 'ed6600 ed8700 eda900 edcb00 edfe00'], ['rain', '002200 004400 007700 009800 00dc00']]
    .forEach(([kind, list]) => list.split(' ').forEach((h, i) => { FALLS[rgb('#' + h).join()] = kind + [2, 2, 1, 0, 0][i]; }));
  // Snow depth in 20 steps, from 95 cm and up down to 1 cm. The number is the step of our own scale it falls in.
  const DEEP = Object.fromEntries('7f0000 de0000 fe1f00 fe3f00 fe7f00 fe9e00 fede00 fefe00 befe3f 9efe5f 5ffe9e 3ffebe 00fefe 00defe 009efe 007ffe 003ffe 001ffe 0000de 00008e'.split(' ')
    .map((h, i) => { const cm = 95 - i * 5; return [rgb('#' + h).join(), cm >= 95 ? 5 : cm >= 50 ? 4 : cm >= 25 ? 3 : cm >= 10 ? 2 : cm >= 5 ? 1 : 0]; }));
  // The chance of a big storm: 70% and up, 40% and up, 10% and up
  const ODDS = Object.fromEntries('7f0000 cd0000 fd3f00 fdde00 7ffd7f 00dcfd 003ffd 0000cd 00007f'.split(' ').map((h, i) => [rgb('#' + h).join(), i < 3 ? 2 : i < 6 ? 1 : 0]));
  const falls = nearest(FALLS), deep = nearest(DEEP), odds = nearest(ODDS);

  // --- Japan's weather agency: small square tiles, put together to fill the view
  const JMA = 'https://www.jma.go.jp/bosai/jmatile/data', stamp = s => Date.UTC(+s.slice(0, 4), s.slice(4, 6) - 1, +s.slice(6, 8), +s.slice(8, 10), +s.slice(10, 12));
  const JRAIN = { '242,242,255': 'any0', '160,210,255': 'any1', '33,140,255': 'any2', '0,65,255': 'any2', '250,245,0': 'any2', '255,153,0': 'any2', '255,40,0': 'any2', '180,0,104': 'any2' };
  // 1, 5, 20, 50, 100, 150 and 200 cm. Checked against 330 measured depths on December 27, 2026.
  const JDEEP = { '160,210,255': 0, '33,140,255': 2, '0,65,255': 3, '250,245,0': 4, '255,153,0': 5, '255,40,0': 6, '180,0,104': 7 };
  async function tiled(v, url, find, paint) {
    const [x0, y0, x1, y1] = v.box.split(',').map(Number), round = 2 * Math.PI * RAD, [c, x] = canvas(v.w, v.h), px = (x1 - x0) / v.w;
    const z = Math.max(4, Math.min(8, Math.floor(Math.log2(round / 256 / px)))), size = round / 2 ** z, clip = (n, lo, hi) => Math.max(Math.floor(lo * 2 ** z), Math.min(Math.floor(hi * 2 ** z), n));
    const col = a => clip(Math.floor((a + round / 2) / size), .828, .917), row = a => clip(Math.floor((round / 2 - a) / size), .347, .446), jobs = []; // Japan only
    for (let i = col(x0); i <= col(x1); i++) for (let j = row(y1); j <= row(y0); j++) jobs.push([i, j]);
    x.imageSmoothingEnabled = false;
    await Promise.all(jobs.map(async ([i, j]) => {
      const b = await get(`${url}/${z}/${i}/${j}.png`, 'blob').catch(e => { if (e.message !== '404') throw e; }); if (!b) return; // nothing falls in that square
      const left = Math.round((i * size - round / 2 - x0) / px), top = Math.round((y1 - round / 2 + j * size) / px), right = Math.round(((i + 1) * size - round / 2 - x0) / px), low = Math.round((y1 - round / 2 + (j + 1) * size) / px);
      x.drawImage(await createImageBitmap(b), left, top, right - left, low - top);
    }));
    return recolor(c, x, find, paint);
  }
  const jrain = nearest(JRAIN), jdeep = nearest(JDEEP);
  const japan = {
    // Measured rain and snow, every 15 minutes for 3 hours. The agency's own forecast pictures are left alone.
    past: () => get(`${JMA}/nowc/targetTimes_N1.json`).then(l => l.filter((_, i) => i % 3 === 0).slice(0, 13).reverse().map(f => ({ t: stamp(f.validtime), get: (v, paint) => tiled(v, `${JMA}/nowc/${f.basetime}/none/${f.validtime}/surf/hrpns`, jrain, paint) }))),
    depth: async (v, paint) => { const f = (await get(`${JMA}/snow/targetTimes.json`)).find(f => f.basetime === f.validtime && f.elements.includes('snowd')); const c = await tiled(v, `${JMA}/snow/${f.basetime}/none/${f.validtime}/surf/snowd`, jdeep, paint); c.t = stamp(f.validtime); return c; },
  };

  // --- Europe's shared radar (EUMETNET OPERA): one file for the continent, of which only the needed squares are read
  const OPERA = 'https://s3.r1.cloud.eumetsat.int/openradar-24h/', E2 = .00669437999014, EC = Math.sqrt(E2);
  // The browser's own cache makes pieces of one file wait for each other, so it is left out and the pieces are kept here.
  const parts = new Map, part = (url, from, to) => {
    const id = `${url} ${from}`; if (!parts.has(id)) { const p = get(url, 'arrayBuffer', { headers: { Range: `bytes=${from}-${to}` }, cache: 'no-store' }); parts.set(id, p); p.catch(() => parts.delete(id)); if (parts.size > 90) parts.delete(parts.keys().next().value); }
    return parts.get(id);
  };
  // The file starts with a list of its sizes: the full picture at 2 km, then halves of it
  function sizes(buf) {
    const d = new DataView(buf), out = []; if (d.getUint16(0) !== 0x4949) throw Error('not the expected file');
    for (let o = d.getUint32(4, true); o; ) {
      const n = d.getUint16(o, true), tag = {};
      for (let i = 0; i < n; i++) { const p = o + 2 + i * 12, type = d.getUint16(p + 2, true), many = d.getUint32(p + 4, true), wide = { 3: 2, 4: 4 }[type]; if (wide) { const from = wide * many > 4 ? d.getUint32(p + 8, true) : p + 8; tag[d.getUint16(p, true)] = Array.from({ length: many }, (_, k) => wide === 2 ? d.getUint16(from + k * 2, true) : d.getUint32(from + k * 4, true)); } }
      out.push({ w: tag[256][0], h: tag[257][0], tile: tag[322][0], bands: tag[277][0], at: tag[324], len: tag[325], plain: tag[259][0] === 8 && (tag[317]?.[0] ?? 1) === 1 && tag[258][0] === 32 }); o = d.getUint32(o + 2 + n * 12, true);
    }
    if (!out[0].plain) throw Error('not the expected file'); return out;
  }
  const open = async (buf, bands) => new Float32Array(await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('deflate'))).arrayBuffer());
  // Latitude and longitude to meters on the file's own grid: Lambert azimuthal equal-area around 55 N, 10 E
  const Q = s => (1 - E2) * (s / (1 - E2 * s * s) - Math.log((1 - EC * s) / (1 + EC * s)) / (2 * EC)), QP = Q(1), RQ = RAD * Math.sqrt(QP / 2), S1 = Math.sin(55 * Math.PI / 180), B1 = Math.asin(Q(S1) / QP), DD = RAD * Math.cos(55 * Math.PI / 180) / Math.sqrt(1 - E2 * S1 * S1) / (RQ * Math.cos(B1));
  function grid(lat, lon) {
    const b = Math.asin(Q(Math.sin(lat * Math.PI / 180)) / QP), l = (lon - 10) * Math.PI / 180, k = RQ * Math.sqrt(2 / (1 + Math.sin(B1) * Math.sin(b) + Math.cos(B1) * Math.cos(b) * Math.cos(l)));
    return [1950000 + k * DD * Math.cos(b) * Math.sin(l), 2100000 - k / DD * (Math.cos(B1) * Math.sin(b) - Math.sin(B1) * Math.cos(b) * Math.cos(l))]; // east, and south from the top
  }
  async function opera(key, v, paint) {
    const url = OPERA + key.replace(/@/g, '%40'), all = sizes(await part(url, 0, 16383)), [x0, y0, x1, y1] = v.box.split(',').map(Number);
    const k = Math.min(1, 700 / v.w), W = Math.round(v.w * k), H = Math.round(v.h * k), px = (x1 - x0) / W, mid = Math.atan(Math.sinh((y0 + y1) / 2 / RAD));
    const lv = Math.max(0, Math.min(all.length - 1, Math.floor(Math.log2(px * Math.cos(mid) / 2000) + .4))), s = all[lv], across = Math.ceil(s.w / s.tile), spot = new Int32Array(W * H).fill(-1), need = new Map;
    for (let j = 0; j < H; j++) {
      const lat = Math.atan(Math.sinh((y1 - (j + .5) * px) / RAD)) * 180 / Math.PI;
      for (let i = 0; i < W; i++) { const [e, n] = grid(lat, (x0 + (i + .5) * px) / RAD * 180 / Math.PI), a = e / 3.8e6 * s.w | 0, b = n / 4.4e6 * s.h | 0; // the grid is 3,800 by 4,400 km
        if (e < 0 || n < 0 || a >= s.w || b >= s.h) continue; spot[j * W + i] = b * s.w + a; need.set((b / s.tile | 0) * across + (a / s.tile | 0)); }
    }
    await Promise.all([...need.keys()].map(async t => { if (s.len[t]) need.set(t, await open(await part(url, s.at[t], s.at[t] + s.len[t] - 1))); }));
    const [c, x] = canvas(W, H), im = x.createImageData(W, H), seen = new Array(W * H); let inside = false;
    for (let i = 0; i < spot.length; i++) {
      if (spot[i] < 0) continue; const a = spot[i] % s.w, b = spot[i] / s.w | 0, d = need.get((b / s.tile | 0) * across + (a / s.tile | 0)); if (!d) continue;
      const mm = d[((b % s.tile) * s.tile + a % s.tile) * s.bands]; if (!(mm >= 0)) continue; // no radar reaches here
      inside = true; seen[i] = ''; if (mm < .1) continue;
      const kind = 'any' + (mm < 1 ? 0 : mm < 5 ? 1 : 2); [im.data[i * 4], im.data[i * 4 + 1], im.data[i * 4 + 2]] = paint(kind); im.data[i * 4 + 3] = 255; seen[i] = kind; c.any = true;
    }
    c.blind = !inside; return finish(c, x, im, seen);
  }
  const europe = {
    // One picture every 15 minutes, up about 15 minutes later
    past: async () => {
      const now = Date.now(), hours = [3, 2, 1, 0].map(h => new Date(now - h * HOUR).toISOString()), lists = await Promise.all(hours.map(h => get(`${OPERA}?list-type=2&prefix=${h.slice(0, 10).replace(/-/g, '/')}/OPERA/COMP/OPERA%40${h.slice(0, 13).replace(/-/g, '')}`, 'text')));
      const keys = lists.flatMap(x => [...x.matchAll(/<Key>([^<]*@RATE\.tiff)<\/Key>/g)].map(k => k[1])).sort(); if (!keys.length) throw Error('no radar files');
      return keys.map(key => { const [, d, h] = key.match(/OPERA@(\d{8})T(\d{4})@/); return { t: stamp(d + h), get: (v, paint) => opera(key, v, paint) }; });
    },
  };

  // --- Precipitation in the next hours, from Canada's models: 10 km for North America, 15 km for the world
  const next = (layer, hours) => about(layer).then(({ run }) => Array.from({ length: 84 }, (_, i) => run + (i + 1) * HOUR).filter(t => t > Date.now() - 30 * 6e4).slice(0, hours).map(t => ({ t, ahead: true, get: (v, paint) => geo(layer, v, falls, paint, { time: t }) })));
  return { RAD, HOUR, rgb, get, nearest, picture, geo, about, falls, deep, odds, japan, europe, next, grid, sizes };
})();
