// The map of a region on its forecast page: real mountains, water, roads and towns, with the forecast on every ski area.
// RegionMap.open(box, { id, places, views, start, open }) draws it. places have id, name, short, lat and lon.
// Each view has a key, a name, show(place, hour) = { text, cls } or null, and may have hours, level(place, hour), when(hour) and note(hour).
// The ground comes from research/ski-maps/scripts/ground.py, and costs no forecast calls.
(() => {
  const E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`), X = lon => (lon + 180) / 360, Y = lat => .5 - Math.log(Math.tan(Math.PI / 4 + lat * Math.PI / 360)) / 2 / Math.PI;
  const kept = {}, load = id => kept[id] ??= fetch(`ground/${id}.json?v=2`).then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { delete kept[id]; throw e; });
  const CSS = `.rmap{max-width:820px}.rmap .rm{position:relative;overflow:hidden;border-radius:20px;background:light-dark(#dfe6ec,#1a2a3c);isolation:isolate}
.rm>img,.rm>canvas,.rm>svg{position:absolute;left:0;top:0;transform-origin:0 0;max-width:none;pointer-events:none}.rm .tint{position:absolute;inset:0;background:light-dark(rgb(238 244 250/.5),rgb(20 40 66/.5));pointer-events:none}@media(prefers-color-scheme:dark){.rm>img{filter:brightness(.5) saturate(1.1)}}
.rm .wa{fill:light-dark(#5a9ed8,#123a66)}.rm .ro{fill:none;stroke-linejoin:round;stroke-linecap:round}.rm .ro.c{stroke:light-dark(#5d6f78,#0b1624)}.rm .ro.i{stroke:light-dark(#fff6dc,#b9a578)}.rm .bo{fill:none;stroke:light-dark(#50657d,#9fb3c8);stroke-dasharray:7 5}
.rm .tn{position:absolute;transform:translate(-50%,-50%);font:500 12px/1 Barlow,system-ui,sans-serif;white-space:nowrap;color:light-dark(#33485f,#c3d3e3);text-shadow:0 0 3px light-dark(#fff,#0a1524),0 0 3px light-dark(#fff,#0a1524),0 0 4px light-dark(#fff,#0a1524);pointer-events:none}.rm .tn.t0{font-style:italic;color:light-dark(#1d4f80,#9cc8f0)}.rm .tn.t1{font-weight:700;font-size:13px}
.rm button{position:absolute;transform:translate(-50%,-50%);display:flex;align-items:center;gap:5px;border-radius:13px;padding:0 8px;height:26px;min-height:0;font-size:12.5px;line-height:1;font-weight:500;white-space:nowrap;box-shadow:0 1px 5px rgb(10 30 60/.45)}.rm button b{font-size:17px}.rm button:after{content:'';position:absolute;inset:-7px 0}.rm .h0,.rm .no{background:var(--bg);color:var(--ink)}
.rm .wet{background:light-dark(#2f7f63,#6fc3a2);color:light-dark(#fff,#0a1a2e)}
.rmb{margin-top:10px}.rmb [aria-expanded=true]{background:light-dark(#1a66c2,#7cbcf7);color:light-dark(#fff,#0a1524)}.rmv{display:flex;gap:6px;margin-top:10px}.rmv[hidden],.rm .tint[hidden]{display:none}.rmap .rmc{font-size:10.5px;opacity:.75}.rmv button{flex:1;min-height:44px;padding:0 4px;border-radius:12px;background:var(--fill);font-weight:600;font-size:15px;white-space:nowrap}.rmv [aria-pressed=true]{background:light-dark(#1a66c2,#7cbcf7);color:light-dark(#fff,#0a1524)}
.rmh{display:flex;align-items:center;gap:12px;margin-top:10px}.rmh b{flex:none;min-width:96px}.rmh input{flex:1;min-width:0;height:34px;accent-color:light-dark(#1a66c2,#7cbcf7)}.rmap .s{margin-top:8px}`;
  // The part of the world to show in W by H points: every ski area, with room around it. ground.py does the same sum.
  function view(P, W) {
    const xs = P.map(p => X(p.lon)), ys = P.map(p => Y(p.lat)), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), least = .3 / 360, sx = Math.max(least, x1 - x0) * 1.24, sy = Math.max(least, y1 - y0) * 1.2;
    const H = Math.min(640, Math.max(Math.min(W, 420), W < 560 ? 26 * P.length : 0, Math.min(640, W * sy / sx))), k = Math.min(W / sx, H / sy);
    return { H, k, x: (x0 + x1) / 2 - W / 2 / k, y: (y0 + y1) / 2 - H / 2 / k };
  }
  // Labels start on their ski area and are pushed apart until none overlap.
  function spread(P, W, H) {
    for (let t = 0; t < 600; t++) {
      if (t < 200) for (const p of P) { p.b += (p.y - p.b) * .01; p.a += (p.x - p.a) * .01; }
      for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
        const p = P[i], q = P[j], dx = q.a - p.a, dy = q.b - p.b, ox = (p.w + q.w) / 2 + 4 - Math.abs(dx), oy = (p.h + q.h) / 2 + 4 - Math.abs(dy); if (ox <= 0 || oy <= 0) continue;
        if (oy < ox) { const s = (dy < 0 ? -1 : 1) * oy / 2; p.b -= s; q.b += s; } else { const s = (dx < 0 ? -1 : 1) * ox / 2; p.a -= s; q.a += s; }
      }
      for (const p of P) { p.a = Math.min(W - p.w / 2 - 5, Math.max(p.w / 2 + 5, p.a)); p.b = Math.min(H - p.h / 2 - 5, Math.max(p.h / 2 + 5, p.b)); }
    }
  }
  // Where names would push the labels far from their ski areas, every label is just its number, and then a name goes in wherever there is room.
  function settle(P, W, H) {
    spread(P, W, H); if (P.reduce((n, p) => n + Math.hypot(p.a - p.x, p.b - p.y), 0) / P.length < 45) return;
    for (const p of P) { p.full = p.w; p.w = 56; p.a = p.x; p.b = p.y; p.bare = true; } spread(P, W, H);
    for (const p of [...P].sort((a, b) => a.full - b.full)) for (const side of [1, -1]) {
      const a = p.a + side * (p.full - p.w) / 2; if (a - p.full / 2 < 5 || a + p.full / 2 > W - 5 || P.some(q => q !== p && Math.abs(q.a - a) < (q.w + p.full) / 2 + 4 && Math.abs(q.b - p.b) < (q.h + p.h) / 2 + 3)) continue;
      p.a = a; p.w = p.full; p.bare = false; break;
    }
  }
  // Heights of the ground on a small grid that covers the view, read once
  async function heights(id, g, v, W) {
    const im = new Image; im.src = `ground/${id}-h.webp?v=2`; await im.decode(); const w = Math.round(W), h = Math.round(v.H), c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d', { willReadFrequently: true }), s = v.s;
    x.drawImage(im, v.left, v.top, g.w * s, g.h * s); const d = x.getImageData(0, 0, w, h).data, out = new Float32Array(w * h); for (let i = 0; i < out.length; i++) out[i] = (g.low + d[i * 4] / 255 * (g.high - g.low)) * 3.28084; return { w, h, ft: out };
  }
  // Ground where rain would fall gets the color of rain. Between ski areas the line is worked out from the nearest ones.
  function wet(c, H, P, level) {
    const L = P.map(p => [p.x, p.y, level(p)]).filter(p => p[2] != null); c.width = H.w; c.height = H.h; if (!L.length) return; const x = c.getContext('2d'), im = x.createImageData(H.w, H.h), S = 16, cols = Math.ceil(H.w / S) + 1, line = [];
    for (let j = 0; j <= Math.ceil(H.h / S); j++) for (let i = 0; i < cols; i++) { let a = 0, b = 0; for (const [px, py, v] of L) { const w = 1 / ((px - i * S) ** 2 + (py - j * S) ** 2 + 400); a += w * v; b += w; } line.push(a / b); }
    for (let y = 0; y < H.h; y++) for (let i = 0; i < H.w; i++) {
      const u = i / S, v = y / S, a = u | 0, b = v | 0, f = u - a, g = v - b, q = b * cols + a, at = (line[q] * (1 - f) + line[q + 1] * f) * (1 - g) + (line[q + cols] * (1 - f) + line[q + cols + 1] * f) * g, k = (y * H.w + i) * 4;
      im.data[k] = 47; im.data[k + 1] = 146; im.data[k + 2] = 110; im.data[k + 3] = 150 * Math.max(0, Math.min(1, (at - H.ft[y * H.w + i]) / 500 + .5)); // 250 feet to each side of the line both fall
    }
    x.putImageData(im, 0, 0);
  }
  async function open(box, o) {
    if (!document.getElementById('rmcss')) { const s = document.createElement('style'); s.id = 'rmcss'; s.textContent = CSS; document.head.append(s); }
    const g = await load(o.id); if (!box.isConnected) return; let on = o.views.find(v => v.key === o.start) ?? o.views[0], hour, drawn = 0, H = null, seen = 0, more = false;
    box.classList.add('rmap');
    box.innerHTML = `<div class="rm"></div>${o.views.length > 1 ? `<div class="rmb"><button class="pill" data-rlay>Layers</button></div><div class="rmv" role="group" aria-label="What the map shows">${o.views.map(v => `<button data-rm="${v.key}">${v.name}</button>`).join('')}</div>` : ''}<div class="rmh" hidden><b aria-live="polite"></b><input type="range" min="0" aria-label="Hour"></div><p class="s rmn"></p><p class="s rmc"> <a href="https://mapterhorn.com/attribution">Mapterhorn</a>, <a href="https://openfreemap.org">OpenFreeMap</a> <a href="https://www.openmaptiles.org/">© OpenMapTiles</a>, <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>, <a href="https://esa-worldcover.org">© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium</a></p>`;
    const rm = box.querySelector('.rm'), bar = box.querySelector('.rmh'), slide = bar.querySelector('input'), note = box.querySelector('.rmn'); let P, v, W;
    const lay = () => {
      W = rm.clientWidth; if (!W || W === drawn) return; drawn = W; H = null; const small = W < 560; v = view(o.places, W); v.s = v.k * (g.box[2] - g.box[0]) / g.w; v.left = (g.box[0] - v.x) * v.k; v.top = (g.box[1] - v.y) * v.k; rm.style.height = v.H + 'px';
      P = o.places.map(p => { const x = (X(p.lon) - v.x) * v.k, y = (Y(p.lat) - v.y) * v.k, label = small && p.short || p.name; return { ...p, label, x, y, a: x, b: y - 20, w: label.length * 6.3 + 50, h: 26 }; }); settle(P, W, v.H);
      const t = `translate(${v.left}px,${v.top}px) scale(${v.s})`, u = 1 / v.s, road = (n, i) => ['c', 'i'].map((k, j) => `<path class="ro ${k}" d="${g.roads[i]}" stroke-width="${(n + (j ? 0 : 1.2)) * u}" opacity="${(j ? .95 : .45) * (v.k / 360 < 70 ? .5 : 1)}"/>`).join('');
      // Towns that would sit under a label or on another name are left out
      const put = P.map(p => [p.a, p.b, p.w + 4, p.h + 4]).concat(P.map(p => [p.x, p.y, 16, 16])), names = g.towns.filter(t => t[3] < 3 || g.towns.length < 90 && (v.k / 360) > 300).map(([n, x, y, r]) => ({ n, r, x: x * v.s + v.left, y: y * v.s + v.top - (r ? 8 : 0), w: n.length * 6.6 + 6 })).filter(q => { const ok = q.x > q.w / 2 && q.x < W - q.w / 2 && q.y > 8 && q.y < v.H - 8 && !put.some(p => Math.abs(p[0] - q.x) < (p[2] + q.w) / 2 && Math.abs(p[1] - q.y) < (p[3] + 14) / 2); if (ok) put.push([q.x, q.y, q.w, 14]); return ok; }).slice(0, small ? 12 : 40);
      rm.innerHTML = `<img alt="" src="ground/${o.id}.webp?v=2" width="${g.w}" height="${g.h}" style="transform:${t}"><div class="tint"></div><canvas></canvas>
<svg width="${g.w}" height="${g.h}" style="transform:${t}" aria-hidden="true"><path class="wa" d="${g.water}"/>${road(.8, 2)}${road(1.2, 1)}${road(2, 0)}<path class="bo" d="${g.borders[1]}" stroke-width="${1.2 * u}" style="stroke-dasharray:${6 * u} ${4 * u}"/><path class="bo" d="${g.borders[0]}" stroke-width="${2 * u}" style="stroke-dasharray:${8 * u} ${5 * u}"/></svg>
<svg width="${W}" height="${v.H}" aria-hidden="true">${P.map(p => `<path d="M${p.x} ${p.y}L${p.a} ${p.b}" stroke="light-dark(#0c2036,#fff)" style="stroke:light-dark(#0c2036,#fff)" stroke-width="1.5" stroke-opacity=".7"/><circle cx="${p.x}" cy="${p.y}" r="4.5" style="fill:light-dark(#0c2036,#fff);stroke:light-dark(#fff,#0c2036)" stroke-width="1.5"/>`).join('')}</svg>
${names.map(q => `<span class="tn t${q.r}" style="left:${q.x.toFixed(1)}px;top:${q.y.toFixed(1)}px">${E(q.n)}</span>`).join('')}${P.map(p => `<button data-go="${E(p.id)}" style="left:${p.a.toFixed(1)}px;top:${p.b.toFixed(1)}px"></button>`).join('')}`;
    };
    const paint = async () => {
      const mine = ++seen, knob = box.querySelector('[data-rlay]'); if (on !== o.views[0]) more = true; if (knob) { knob.setAttribute('aria-expanded', more); box.querySelector('.rmv').hidden = !more; } box.querySelectorAll('[data-rm]').forEach(b => b.setAttribute('aria-pressed', b.dataset.rm === on.key)); await on.ready?.(); if (mine !== seen || !box.isConnected) return;
      const hours = on.hours?.() ?? []; bar.hidden = !hours.length; if (hours.length) { if (!hours.includes(hour)) hour = on.first?.() ?? hours[0]; slide.max = hours.length - 1; slide.value = Math.max(0, hours.indexOf(hour)); bar.querySelector('b').textContent = on.when(hour); slide.setAttribute('aria-valuetext', on.when(hour)); }
      lay(); if (!P) return; note.innerHTML = on.note?.(hour) ?? '';
      rm.querySelectorAll('button').forEach((b, i) => { const x = on.show(P[i], hour); b.className = x?.cls ?? 'no'; b.innerHTML = `<b class="n">${x?.text ?? '–'}</b>${P[i].bare ? '' : E(P[i].label)}`; b.setAttribute('aria-label', `${P[i].name}, ${x?.text ?? 'no number'}`); });
      const c = rm.querySelector('canvas'); c.hidden = rm.querySelector('.tint').hidden = !on.level;
      if (on.level) try { H ??= await heights(o.id, g, v, W); if (mine === seen) wet(c, H, P, p => on.level(p, hour)); } catch { if (mine === seen) note.textContent = 'The heights of the ground could not be loaded, so only the numbers show.'; }
    };
    box.querySelector('.rmv')?.addEventListener('click', e => { const b = e.target.closest('[data-rm]'); if (!b) return; on = o.views.find(x => x.key === b.dataset.rm); o.picked?.(on.key); paint(); });
    box.querySelector('[data-rlay]')?.addEventListener('click', () => { more = !more; if (!more && on !== o.views[0]) { on = o.views[0]; o.picked?.(on.key); } paint(); }); // closing the layers goes back to the first view
    slide.oninput = () => { hour = on.hours()[+slide.value]; paint(); };
    new ResizeObserver(() => { if (rm.clientWidth !== drawn) paint(); }).observe(rm); await paint();
  }
  window.RegionMap = { open, view, spread, settle };
})();
