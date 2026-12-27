// The map page: one map with a choice of layers. Loaded only when someone opens it, with leaflet.js and map-lines.json.
// StormMaps.open(box, { regions, starred, metric, at, home, east, view, layer, changed }) draws it, and returns close() and view().
// at is the place to open on, and view and layer are where the map was left.
// regions is data/regions.json with a lat and lon on every ski area.
(() => {
  const RAD = 6378137, HOUR = 36e5, E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
  const GEOMET = 'https://geo.weather.gc.ca/geomet?service=WMS&version=1.3.0&layers=Radar_1km_SfcPrecipType';
  const IEM = 'https://mesonet.agron.iastate.edu', NOAA = 'https://mapservices.weather.noaa.gov', USGS = 'https://basemap.nationalmap.gov/arcgis/rest/services';
  const once = (u, as) => fetch(u).then(r => { if (!r.ok) throw Error(r.status); return r[as](); });
  // A request that stalls for 4 seconds or fails is asked again, up to 3 times in all. The first answer wins.
  const get = (u, as = 'json') => new Promise((ok, no) => {
    let asked = 0, failed = 0, t;
    const ask = () => { clearTimeout(t); if (++asked < 3) t = setTimeout(ask, 4000); once(u, as).then(x => { clearTimeout(t); ok(x); }, e => { if (++failed === 3) no(e); else if (asked === failed) ask(); }); };
    ask();
  });

  // Snow, rain, mix and ice stay apart for color-blind readers, on a light and on a dark map. Each has a light, a steady and a heavy step.
  const KIND = {
    snow: ['Snow', '#79b0ee', '#2270cd', '#123f8a'], mix: ['Mix', '#cdb6ec', '#a183d8', '#6d4bab'],
    rain: ['Rain', '#90cdb2', '#3f9c7c', '#1f6149'], ice: ['Freezing rain', '#f0a79d', '#d2452f', '#8f2415'],
  };
  const FORCE = ['Light', 'Steady', 'Heavy'], rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  // The colors each service draws with, so that both can be redrawn in ours. Environment Canada's radar: a kind and a strength.
  const OBSERVED = {
    '127,224,236': 'snow0', '71,165,241': 'snow1', '0,0,225': 'snow2', '225,190,231': 'mix0', '196,107,211': 'mix1', '156,39,176': 'mix2',
    '155,254,155': 'rain0', '0,204,0': 'rain1', '0,128,0': 'rain2', '255,193,7': 'rain2', '255,205,205': 'ice0', '255,32,17': 'ice2',
  };
  // Iowa State's picture of the HRRR model: 22 steps of 2.5 dBZ for each of rain, snow, freezing rain and sleet.
  const HRRR = 'eef8ea e5f5e0 d6efd0 c7e9c0 b4e1ad a0d99b 8ace88 73c476 5ab769 40aa5d 319a50 228a44 117b38 006c2c 005723 00441b ffe81a ffd710 ffc505 ffb700 ffab00 ffa000 b4dae6 99ccdd 81c0d5 66b3cc 4ea6c4 3399bb 1b8db3 0080aa 0073a2 006699 005a91 004d88 003f7f 003377 00266e 001a66 8d003b b80b4e d81b6a e53592 df66b0 cd8bc2 ffeee6 fee6da fedecf fdd0bc fcc2aa fcb499 fca588 fc9576 fc8767 fb7858 fb694a f7593f f24734 ec382b de2b25 d11e1f c4161c b61319 a81016 940b13 7c0510 67000d f8f6fa f3f1f7 eeecf4 e6e5f1 dedded d5d5e9 cacae3 bebfdd b4b4d7 a9a7cf 9e9ac8 9390c3 8885be 7e79b8 7669af 6e58a7 66499f 5e3a98 552a90 4e1c8a 460d83 3f007d'.split(' ');
  const FORECAST = {};
  HRRR.forEach((h, i) => { const kind = ['rain', 'snow', 'ice', 'mix'][i / 22 | 0], dbz = i % 22 * 2.5, [a, b] = kind === 'snow' ? [22, 32] : [28, 40]; if (dbz >= 10) FORECAST[rgb('#' + h).join()] = kind + (dbz >= b ? 2 : dbz >= a ? 1 : 0); });
  // NOAA's snow depth, in inches
  const DEEP = [['Under 2', 'h1'], ['2 to 4', 'h1'], ['4 to 10', 'h2'], ['10 to 20', 'h3'], ['20 to 39', 'h4'], ['39 to 59', 'h5'], ['59 to 98', 'h5'], ['Over 98', 'h6'], ['Over 98', 'h6'], ['Over 98', 'h6'], ['Over 98', 'h6']];
  const DEEPCM = ['Under 5', '5 to 10', '10 to 25', '25 to 50', '50 to 100', '100 to 150', '150 to 250', 'Over 250', 'Over 250', 'Over 250', 'Over 250'];
  const DEPTH = Object.fromEntries('abc1bf 66c1c4 63a9cb 5079c8 3c3fc2 5720c3 7d01bb b404b1 a91377 992b50 8b4545'.split(' ').map((h, i) => [rgb('#' + h).join(), i]));
  const RAMP = ['#cfe3f7', '#aed3f6', '#7fb9f0', '#4c97e4', '#2270cd', '#144d9f', '#2a2a86', '#5b2a8c']; // one color for each step up to over 98 inches

  // A picture a service draws for exactly what is on the screen, redrawn in our colors.
  const nearest = (table, memo = {}) => (r, g, b) => memo[`${r},${g},${b}`] ??= table[`${r},${g},${b}`] ?? (() => { let best, far = 300; for (const k in table) { const [x, y, z] = k.split(','), d = (x - r) ** 2 + (y - g) ** 2 + (z - b) ** 2; if (d < far) far = d, best = table[k]; } return best ?? null; })();
  async function picture(url, find, paint) {
    const bits = await createImageBitmap(await get(url, 'blob')), c = document.createElement('canvas'); c.width = bits.width; c.height = bits.height;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(bits, 0, 0);
    const im = x.getImageData(0, 0, c.width, c.height), d = im.data, seen = new Array(c.width * c.height);
    for (let i = 0; i < d.length; i += 4) {
      const v = d[i + 3] < 128 ? null : find(d[i], d[i + 1], d[i + 2]);
      if (v == null) { d[i + 3] = 0; continue; }
      [d[i], d[i + 1], d[i + 2]] = paint(v); d[i + 3] = 255; seen[i / 4] = v; c.any = true;
    }
    x.putImageData(im, 0, 0); c.at = (u, v) => seen[(v * c.height | 0) * c.width + (u * c.width | 0)]; return c;
  }
  const paints = Object.fromEntries(Object.entries(KIND).flatMap(([k, [, ...c]]) => c.map((h, i) => [k + i, rgb(h)])));
  const ramp = RAMP.map(rgb), findSky = nearest(OBSERVED), findModel = nearest(FORECAST), findDepth = nearest(DEPTH);

  const RUNS = false;
  const LAYERS = [
    ['radar', 'Radar', 'Snow and rain now, the last 3 hours and the next 18'],
    ['snow', 'Forecast', 'Forecast snow at every ski area, day by day'],
    ['depth', 'Snow depth', 'How deep the snow on the ground is now'],
    ['warn', 'Warnings', 'Winter storm warnings, watches and advisories'],
    ['odds', 'Big storms', 'Chance of a big storm in the next 3 days'],
    ['sat', 'Satellite', 'What the ground and clouds looked like from space'],
    // Waits for OpenSnowMap's permission to use its map here. Set RUNS to true to show it.
    ...RUNS ? [['runs', 'Ski runs', 'Lifts and runs, when you zoom in']] : [],
  ];

  const WEST = [[32.5, -124], [49, -104.5]], EAST = [[35, -93], [48, -68]];
  function open(box, o) {
    const L = window.L, dark = () => getComputedStyle(box).colorScheme === 'dark' || (getComputedStyle(box).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
    const inch = v => o.metric ? `${Math.round(v * 2.54)} cm` : `${v >= .05 && v < 1 ? v.toFixed(1) : Math.round(v)}″`;
    box.classList.add('maps');
    box.innerHTML = `<div class="mside"><div class="mpick" role="group" aria-label="Map layer">${LAYERS.map(([id, n, say]) => `<button data-layer="${id}"><b>${n}</b><span>${say}</span></button>`).join('')}</div><div class="mcard" aria-live="polite"></div></div><div class="mmap"></div>`;
    const el = box.querySelector('.mmap'), card = box.querySelector('.mcard'), pick = box.querySelector('.mpick');
    const m = L.map(el, { minZoom: 3, maxZoom: 15, zoomControl: false, worldCopyJump: true, maxBounds: [[-5, -400], [82, 400]] });
    L.control.zoom({ position: 'topright' }).addTo(m);
    m.attributionControl.setPrefix('<a href="https://leafletjs.com">Leaflet</a>');
    // From the bottom: relief, water, the layer, borders, then the places
    [['relief', 200], ['water', 210], ['data', 300], ['lines', 350], ['spots', 600]].forEach(([n, z]) => { m.createPane(n).style.zIndex = z; });
    for (const n of ['water', 'data', 'lines']) m.getPane(n).style.pointerEvents = 'none';
    const shade = () => el.classList.toggle('dark', dark());
    shade();

    const all = o.regions.filter(g => !g.touring).flatMap(g => g.resorts.filter(r => r.lat != null).map(r => ({ ...r, g })));
    const own = new Set(o.starred || []);
    let gone = false, layer, note, credit = '';
    const cite = t => { if (credit) m.attributionControl.removeAttribution(credit); credit = t; if (t) m.attributionControl.addAttribution(t); };

    // Close up, a map with names replaces the plain relief: USGS in the US, Canada's own north of the border.
    const RELIEF = L.tileLayer(`${USGS}/USGSShadedReliefOnly/MapServer/tile/{z}/{y}/{x}`, { pane: 'relief', maxNativeZoom: 8, className: 'relief', attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS</a>' });
    const TOPO = L.tileLayer(`${USGS}/USGSTopo/MapServer/tile/{z}/{y}/{x}`, { pane: 'relief', className: 'topo', attribution: '<a href="https://www.usgs.gov/programs/national-geospatial-program/national-map">USGS The National Map</a>' });
    const CBMT = L.tileLayer('https://maps-cartes.services.geo.ca/server2_serveur2/rest/services/BaseMaps/CBMT_CBCT_GEOM_3857/MapServer/tile/{z}/{y}/{x}', { pane: 'relief', className: 'topo', attribution: '<a href="https://open.canada.ca/en/open-government-licence-canada">Natural Resources Canada</a>' });
    const area = () => { const c = m.getCenter(); let best, far = 1e9; for (const r of all) { const d = (r.lat - c.lat) ** 2 + ((r.lon - c.lng) * .7) ** 2; if (d < far) far = d, best = r; } return best?.g.area; };
    let ground, water, lines;
    const under = () => {
      const near = m.getZoom() >= 9, a = near && area(), want = near && !['Japan', 'Europe'].includes(a) && layer !== 'sat' ? a === 'Canada' ? CBMT : TOPO : RELIEF;
      if (want !== ground) { ground?.remove(); ground = want.addTo(m); }
      for (const w of [water, lines]) if (w) { if (want === RELIEF) w.addTo(m); else w.remove(); }
    };
    get('map-lines.json').then(d => {
      if (gone) return;
      const flip = p => p.map(r => r.map(([x, y]) => [y, x])), css = n => { el.style.outlineColor = `var(${n})`; const c = getComputedStyle(el).outlineColor; el.style.outlineColor = ''; return c; }; // light-dark() worked out, for a canvas
      const draw = pane => ({ pane, renderer: L.canvas({ pane, padding: .3 }), interactive: false, smoothFactor: 1 });
      const sea = draw('water'), over = draw('lines');
      // The sea is the whole world with the land cut out of it
      water = L.layerGroup([L.polygon([[[-85, -540], [-85, 540], [85, 540], [85, -540]], ...d.land.flatMap(p => flip([p[0]]))], { ...sea, stroke: false, fillColor: css('--sea'), fillOpacity: 1 }), L.polygon(d.lakes.map(flip), { ...sea, stroke: false, fillColor: css('--sea'), fillOpacity: 1 })]);
      lines = L.layerGroup([L.polyline(flip(d.states), { ...over, color: css('--edge'), weight: 1, opacity: .55 }), L.polyline(flip(d.borders), { ...over, color: css('--edge'), weight: 1.6, opacity: .8 })]);
      under();
    }).catch(() => {});

    // One picture for the whole screen and a little around it. A new view asks again and keeps the old one until then.
    let shown, view, asked = 0;
    const merc = ll => L.CRS.EPSG3857.project(ll);
    const look = () => {
      const b = m.getBounds().pad(.12), s = m.getSize(), a = merc(b.getSouthWest()), z = merc(b.getNorthEast()), k = Math.min(1, 1400 / (s.x * 1.24));
      return { b, box: [a.x, a.y, z.x, z.y].map(Math.round).join(), w: Math.round(s.x * 1.24 * k), h: Math.round(s.y * 1.24 * k), kept: new Map };
    };
    const ask = (key, make) => { const v = view; if (!v.kept.has(key)) { const p = make(v); v.kept.set(key, p); p.catch(() => v.kept.delete(key)); } return v.kept.get(key); };
    const show = (c, v = view) => { const old = shown; shown = L.svgOverlay(c, v.b, { pane: 'data', opacity: layer === 'depth' ? .8 : .85 }).addTo(m); c.classList.add('mimg'); old?.remove(); };
    // Says so on the map when a picture is slow or missing, so an empty map isn't read as no snow. In the card it
    // would change the map's height, which asks for the picture again.
    const msg = el.appendChild(document.createElement('div')); msg.className = 'mtell'; msg.setAttribute('role', 'status');
    const UNDER = { autoPanPaddingTopLeft: [6, 88] }; // popups open below this message
    let gap = '';
    const cover = ahead => {
      const a = area(), far = ['Japan', 'Europe'].includes(a);
      gap = far && ['radar', 'depth', 'odds', 'warn'].includes(layer) ? `No ${{ radar: 'radar', depth: 'snow depth', odds: 'storm chances', warn: 'warnings' }[layer]} here. ${layer === 'radar' ? 'It covers' : 'This layer covers'} ${{ radar: 'the US and Canada', depth: 'the lower 48 states and southern Canada', odds: 'the lower 48 states', warn: 'the US' }[layer]}.` : a === 'Canada' && layer === 'warn' ? 'No warnings here. This layer covers the US.' : a === 'Canada' && layer === 'radar' && ahead ? 'The next hours cover the US only.' : '';
      msg.textContent = gap;
    };
    const wait = (p, now) => {
      const on = asked, still = () => on === asked && now();
      const t = setTimeout(() => { if (still()) msg.textContent = 'Loading…'; }, 600), end = say => () => { clearTimeout(t); if (still()) msg.textContent = say; };
      p.then(() => end(gap)(), end('This picture could not be loaded. Move the map to try again.')); return p;
    };
    const wipe = () => { shown?.remove(); shown = null; };
    const sample = ll => { if (!shown) return; const b = shown.getBounds(), a = merc(b.getSouthWest()), z = merc(b.getNorthEast()), p = merc(ll), u = (p.x - a.x) / (z.x - a.x), v = (z.y - p.y) / (z.y - a.y); return u < 0 || v < 0 || u >= 1 || v >= 1 ? undefined : shown._image.at?.(u, v) ?? null; };

    // Ski areas: a dot far out, a name close in. A tap opens the place.
    const spots = L.layerGroup().addTo(m), into = r => { const deep = layer === 'depth' && now.tap?.(L.latLng(r.lat, r.lon)); return `<b>${E(r.name)}</b><br>${E(r.g.name)}${deep ? `<br>${deep}` : r.v != null ? `, ${inch(r.v)} ${r.on}` : r.snow == null ? '' : `, ${inch(r.snow)} of new snow in 5 days`}<a href="#${E(r.id)}">Open forecast ›</a>`; };
    const icon = (cls, html) => L.divIcon({ className: 'mpin ' + cls, html, iconSize: [0, 0] });
    const pin = (r, cls, html) => L.marker([r.lat, r.lon], { icon: icon(cls, html), pane: 'spots', title: r.name, alt: r.name }).bindPopup(() => into(r), { ...UNDER, offset: [0, -6] }).addTo(spots);
    const mark = () => { if (o.at && !all.some(r => r.id === o.at.id)) pin(o.at, 'own here named', `<i></i><em>${E(o.at.name)}</em>`); };
    const noRadar = () => ['Japan', 'Europe'].includes(area());
    const places = () => {
      spots.clearLayers(); mark(); const near = m.getZoom() >= 8, b = m.getBounds().pad(.1), first = r => (o.at?.id === r.id) * 2 + own.has(r.id), put = [];
      // A name that would sit on another is left out until there is room. The place you came from goes first, then stars.
      const fits = r => { const p = m.latLngToContainerPoint([r.lat, r.lon]), w = 14 + r.name.length * 7.2, ok = !put.some(q => p.x < q.x + q.w && q.x < p.x + w && Math.abs(q.y - p.y) < 15); if (ok) put.push({ x: p.x, y: p.y, w }); return ok; };
      if (o.at && !all.some(r => r.id === o.at.id)) fits(o.at);
      for (const r of all.filter(r => b.contains([r.lat, r.lon])).sort((x, y) => first(y) - first(x))) {
        const here = o.at?.id === r.id, name = (near || here) && fits(r);
        pin(r, (here || own.has(r.id) ? 'own' : '') + (here ? ' here' : '') + (near ? ' named' : ''), `<i></i>${name ? `<em>${E(r.name)}</em>` : ''}`).setZIndexOffset(first(r) * 1000);
      }
    };

    const key = rows => `<div class="mkey">${rows.map(([c, t]) => `<span><i style="background:${c}"></i>${t}</span>`).join('')}</div>`;
    const clock = t => new Date(t).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
    const dayName = (t, w = 'short') => new Date(t).toLocaleDateString('en-US', { weekday: w });
    const fail = say => { card.innerHTML = `<p>${say}</p><button class="mbtn" data-reload>Try again</button>`; };
    const offUS = '<p class="ms">This layer covers the US only.</p>';

    const RUN = {
      // --- Radar: Environment Canada's North American mosaic for what happened, NOAA's HRRR model for what is next.
      async radar(live) {
        cite('Radar, data source: <a href="https://eccc-msc.github.io/open-data/licence/readme_en/">Environment and Climate Change Canada</a>. Next hours: NOAA HRRR, by <a href="https://mesonet.agron.iastate.edu/">Iowa State IEM</a>. Colors changed');
        card.innerHTML = '<p>Loading the radar.</p>';
        let frames, at, playing = 0, alive = true, turn = 0;
        const load = async () => {
          const [xml, run] = await Promise.all([get(GEOMET.replace('layers=', 'layer=') + '&request=GetCapabilities', 'text'), get(IEM + '/data/gis/images/4326/hrrr/refp_1080.json').catch(() => null)]);
          const last = Date.parse(xml.match(/<Dimension name="time"[^>]*default="([^"]+)"/)[1]), init = run && Date.parse(run.model_init_utc);
          const past = Array.from({ length: 16 }, (_, i) => ({ t: last - (15 - i) * 12 * 6e4 }));
          const next = init ? Array.from({ length: 18 }, (_, i) => ({ t: init + (i + 1) * HOUR, ahead: i + 1 })).filter(f => f.t > Math.max(last, Date.now()) + 10 * 6e4) : [];
          frames = [...past, ...next]; frames.now = past.length - 1; frames.init = init;
        };
        const fetchFrame = f => ask(f.t + (f.ahead ? 'f' : ''), v => f.ahead
          ? picture(`${IEM}/cgi-bin/wms/hrrr/refp.cgi?service=WMS&version=1.1.1&request=GetMap&layers=refp_${String(f.ahead * 60).padStart(4, 0)}&styles=&srs=EPSG:3857&bbox=${v.box}&width=${v.w}&height=${v.h}&format=image/png&transparent=true&run=${frames.init / HOUR}`, findModel, k => paints[k])
          : picture(`${GEOMET}&styles=&request=GetMap&crs=EPSG:3857&bbox=${v.box}&width=${v.w}&height=${v.h}&format=image/png&transparent=true&time=${new Date(f.t).toISOString().slice(0, 19)}Z`, findSky, k => paints[k]));
        const label = () => {
          const f = frames[at], mins = Math.round((Date.now() - f.t) / 6e4), today = dayName(f.t) === dayName(Date.now());
          card.querySelector('.mwhen').innerHTML = `<b>${today ? '' : dayName(f.t) + ' '}${clock(f.t)}</b> <span class="${f.ahead ? 'next' : ''}">${noRadar() ? 'No radar here' : f.ahead ? 'Forecast' : at === frames.now ? `Latest, ${mins} min ago` : 'Radar'}</span>`;
          const r = card.querySelector('input'); r.value = at; cover(f.ahead); r.setAttribute('aria-valuetext', `${clock(f.t)}, ${f.ahead ? 'forecast' : 'radar'}`);
          card.querySelector('.mnote').textContent = area() === 'Canada' ? 'The next hours cover the US only.' : noRadar() ? 'Radar covers the US and Canada only.' : 'The next hours come from one model, so they can differ from our snow totals.';
        };
        const draw = async () => {
          const mine = ++turn, v = view; label();
          try { const c = await wait(fetchFrame(frames[at]), () => alive && mine === turn); if (alive && mine === turn && v === view) { show(c, v); if (!c.any && !gap) msg.textContent = frames[at].ahead ? 'Nothing forecast to fall here at this hour.' : 'Nothing showing on radar here.'; } return true; }
          catch { if (alive && mine === turn && v === view) { wipe(); } return false; }
        };
        const go = i => { at = (i + frames.length) % frames.length; note?.remove(); return draw(); };
        const pause = () => { clearTimeout(playing); playing = 0; const b = card.querySelector('.mplay'); if (b) { b.textContent = '▶'; b.setAttribute('aria-label', 'Play'); } };
        const step = async () => {
          for (let k = 1; k <= 3; k++) fetchFrame(frames[(at + k) % frames.length]).catch(() => {});
          const last = at === frames.length - 1 || at === frames.now, begun = Date.now(); await go(at + 1);
          if (alive && playing) playing = setTimeout(step, Math.max(60, (last ? 900 : 380) - (Date.now() - begun)));
        };
        const ready = () => {
          at = frames.now;
          card.innerHTML = `<div class="mrow"><button class="mplay" aria-label="Play">▶</button><div class="mtime"><div class="mwhen"></div><div class="mslide" style="--now:${frames.now / (frames.length - 1)}"><input type="range" min="0" max="${frames.length - 1}" step="1" aria-label="Time"><u></u></div><div class="mends"><span>${clock(frames[0].t)}</span><button data-now>Now</button><span>${dayName(frames.at(-1).t)} ${clock(frames.at(-1).t)}</span></div></div></div>${key(Object.values(KIND).map(k => [`linear-gradient(90deg,${k[1]} 33%,${k[2]} 33% 67%,${k[3]} 67%)`, k[0]]))}<p class="ms">Darker is heavier. Mountains can block radar, so light snow may not show.</p><p class="ms mnote"></p>`;
          card.querySelector('input').oninput = e => { pause(); go(+e.target.value); };
          card.querySelector('[data-now]').onclick = () => { pause(); go(frames.now); };
          card.querySelector('.mplay').onclick = e => { if (playing) return pause(); playing = 1; e.currentTarget.textContent = '❚❚'; e.currentTarget.setAttribute('aria-label', 'Pause'); step(); };
          return draw().then(ok => { if (!ok && live() && at === frames.now && at) { at--; return draw(); } }); // the newest picture can be missing, so show the one before it
        };
        try { await load(); if (live()) await ready(); } catch { if (live()) fail('The radar could not be loaded. Check your connection.'); }
        // A map left open keeps up with the radar
        const fresh = setInterval(async () => { if (document.hidden || playing || !frames) return; const was = at === frames.now; try { await load(); if (alive && was) await ready(); } catch {} }, 5 * 6e4);
        return { moved: () => frames && draw(), stop() { alive = false; clearInterval(fresh); clearTimeout(playing); }, tap: ll => { if (noRadar()) return '<b>No radar here</b><br>It covers the US and Canada only'; const k = sample(ll); return !frames || k === undefined ? null : `<b>${k ? `${FORCE[+k.at(-1)]} ${KIND[k.slice(0, -1)][0].toLowerCase()}` : 'Nothing showing here'}</b><br>${clock(frames[at].t)}${frames[at].ahead ? ', forecast' : ''}`; } };
      },

      // --- Forecast snow at each ski area, from the site's own index
      snow() {
        cite('Forecast: Storm Sense, from <a href="https://open-meteo.com/">Open-Meteo</a>');
        const today = g => new Date().toLocaleDateString('en-CA', { timeZone: g.tz }), off = g => Math.max(0, Math.round((Date.parse(today(g)) - Date.parse(g.start)) / 864e5));
        let span = [0, 5];
        const total = r => { if (!r.days) return null; const k = off(r.g), v = r.days.slice(k + span[0], k + span[1]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) : null; };
        const heat = v => 'h' + [.05, 1, 3, 6, 12, 20].filter(t => v >= t * (span[1] - span[0] > 1 ? 2 : 1)).length;
        const noon = i => Date.parse(new Date().toLocaleDateString('en-CA') + 'T12:00') + i * 864e5;
        const on = () => span[1] - span[0] > 1 ? 'of new snow in 5 days' : 'of new snow ' + (span[0] ? 'on ' + dayName(noon(span[0]), 'long') : 'today');
        const draw = () => {
          spots.clearLayers(); mark(); const near = m.getZoom() >= 8, b = m.getBounds().pad(.05), put = [];
          const inside = all.filter(r => b.contains([r.lat, r.lon])), rows = inside.map(r => ({ ...r, v: total(r), on: on() })).filter(r => r.v != null).sort((x, y) => (y.id === o.at?.id) - (x.id === o.at?.id) || own.has(y.id) - own.has(x.id) || y.v - x.v);
          // The snowiest places get a number. One that would sit on top of another is a dot until there is room.
          for (const r of rows) {
            const p = m.latLngToContainerPoint([r.lat, r.lon]), w = near ? 26 + r.name.length * 3.6 : 24, fits = r.v >= .05 && !put.some(q => Math.abs(q.p.x - p.x) < q.w + w && Math.abs(q.p.y - p.y) < 27);
            if (fits) put.push({ p, w });
            pin(r, fits ? 'num' : 'small', fits ? `<b class="${heat(r.v)}">${near ? E(r.name) + ' ' : ''}${inch(r.v)}</b>` : `<i class="${heat(r.v)}"></i>`).setZIndexOffset(fits ? 1000 : 0);
          }
          const seen = m.getBounds(), top = rows.filter(r => seen.contains([r.lat, r.lon])).sort((x, y) => y.v - x.v).slice(0, 8).filter(r => r.v >= .05);
          card.querySelector('.mtop').innerHTML = top.length ? `<h3>Most snow on this map</h3>${top.map(r => `<button data-see="${E(r.id)}"><span>${E(r.name)}</span><b>${inch(r.v)}</b></button>`).join('')}` : `<p>${!all.length || inside.length && !rows.length ? 'The forecast could not be shown on the map. Reload the page to try again.' : inside.length ? 'No snow in the forecast on this map.' : 'No ski areas on this map. Move it or zoom out.'}</p>`;
        };
        const days = [['5 days', 0, 5], ...Array.from({ length: 7 }, (_, i) => [i ? dayName(noon(i)) : 'Today', i, i + 1])];
        card.innerHTML = `<div class="mdays" role="group" aria-label="Days">${days.map(([n, a, z], i) => `<button data-span="${a},${z}" aria-pressed="${!i}">${n}</button>`).join('')}</div><div class="mtop"></div><p class="ms">New snow at mid-mountain. Tap a dot for its forecast.</p>`;
        const click = e => {
          const s = e.target.closest('[data-span]'), r = e.target.closest('[data-see]');
          if (s) { span = s.dataset.span.split(',').map(Number); card.querySelectorAll('[data-span]').forEach(x => x.setAttribute('aria-pressed', x === s)); draw(); }
          if (r) { const p = all.find(x => x.id === r.dataset.see); m.once('moveend', () => L.popup({ ...UNDER, offset: [0, -6] }).setLatLng([p.lat, p.lon]).setContent(into({ ...p, v: total(p), on: on() })).openOn(m)); m.setView([p.lat, p.lon], Math.max(9, m.getZoom())); }
        };
        card.addEventListener('click', click); draw();
        return { moved: draw, stop: () => card.removeEventListener('click', click) };
      },

      // --- Snow on the ground, NOAA's daily analysis
      depth() {
        cite('Snow depth: <a href="https://www.nohrsc.noaa.gov/nsa/">NOAA NOHRSC</a>');
        const words = i => o.metric ? DEEPCM[i] + ' cm' : DEEP[i][0] + ' inches', step = i => Math.min(i, 7);
        card.innerHTML = `<div class="mscale">${RAMP.map((c, i) => `<span><i style="background:${c}"></i>${(o.metric ? ['1', '5', '10', '25', '50', '100', '150', '250+'] : ['0', '2', '4', '10', '20', '39', '59', '98+'])[i]}</span>`).join('')}</div><p class="ms">${o.metric ? 'Centimeters' : 'Inches'} of snow on the ground. Tap the map to read a spot.</p><p class="ms">NOAA estimates this once a day in squares about half a mile wide, so one slope can differ a lot. It covers the lower 48 states and southern Canada.</p>`;
        const draw = async () => {
          const v = view;
          try { const c = await wait(ask('depth', v => picture(`${NOAA}/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer/export?bbox=${v.box}&bboxSR=3857&imageSR=3857&size=${v.w},${v.h}&layers=show:3&transparent=true&f=image&format=png32`, findDepth, i => ramp[step(i)])), () => layer === 'depth' && v === view); if (layer === 'depth' && v === view) show(c, v); }
          catch { if (layer === 'depth' && v === view) wipe(); }
        };
        draw();
        return { moved: draw, stop() {}, tap: ll => { const i = sample(ll); return i === undefined ? null : `<b>${i == null ? 'No snow, or not covered' : words(i)}</b><br>Snow on the ground, NOAA estimate`; } };
      },

      // --- Winter warnings, from the Weather Service
      async warn(live) {
        cite('Warnings: <a href="https://www.weather.gov/">National Weather Service</a>');
        const LOOK = { W: ['Warning', '#cb2f22'], A: ['Watch', '#e09a1f'], Y: ['Advisory', '#7a5bc0'] };
        card.innerHTML = '<p>Loading the warnings.</p>'; let group, sheet;
        const from = `${NOAA}/eventdriven/rest/services/WWA/watch_warn_adv/MapServer/1/query?`, q = new URLSearchParams({ where: "phenom IN ('WS','WW','BZ','LE','IS','SQ','ZR','WC','EC')", outFields: 'prod_type,sig,url,onset,ends,wfo', maxAllowableOffset: .01, geometryPrecision: 3, f: 'geojson' });
        try {
          // NOAA empties this list for about 15 seconds every few minutes while it updates. So an empty answer counts
          // only when it comes twice in a row while the full list, which holds every kind of alert, has something in it.
          let d;
          for (let tries = 0, empty = 0; ; tries++) {
            d = await get(from + q); if (!live()) return; if (d.error || !d.features) throw 0;
            if (d.features.length) break;
            const n = (await get(from + 'where=1%3D1&returnCountOnly=true&f=json')).count; if (!live()) return;
            empty = n > 0 ? empty + 1 : 0; if (empty === 2) break; if (tries === 9) throw 0;
            await new Promise(ok => setTimeout(ok, 3000)); if (!live()) return;
          }
          const when = t => t ? `${dayName(t)} ${clock(t)}` : '', n = {};
          d.features.forEach(f => { n[f.properties.sig] = (n[f.properties.sig] || 0) + 1; });
          sheet = L.svg({ pane: 'data', padding: .3 }).addTo(m); sheet._container.style.opacity = .5; // see-through as one sheet, so overlapping colors never mix into one the key lacks
          group = L.geoJSON(d.features.sort((a, b) => 'YAW'.indexOf(a.properties.sig) - 'YAW'.indexOf(b.properties.sig)), {
            pane: 'data', renderer: sheet, style: f => { const [, c] = LOOK[f.properties.sig] || LOOK.Y; return { color: c, weight: 1, fillColor: c, fillOpacity: 1 }; },
          }).addTo(m); m.getPane('data').style.pointerEvents = 'auto';
          group.eachLayer(x => { const p = x.feature.properties; x.bindPopup(`<b>${E(p.prod_type)}</b><br>${when(p.onset)} to ${when(p.ends)}${/^https:\/\/api\.weather\.gov\//.test(p.url) ? `<a href="https://forecast.weather.gov/wwamap/wwatxtget.php?cwa=${E(String(p.wfo).slice(-3).toLowerCase())}&wwa=${encodeURIComponent(p.prod_type.toLowerCase())}">Read it at weather.gov ›</a>` : ''}`, UNDER); });
          card.innerHTML = key(Object.entries(LOOK).map(([k, [t, c]]) => [c, `${t}${n[k] ? '' : ' (none now)'}`])) + '<p class="ms">Winter storms, snow, ice and extreme cold. Tap an area to read it.</p>' + offUS;
        } catch { if (live()) fail('The warnings could not be loaded.'); }
        return { stop() { group?.remove(); sheet?.remove(); m.getPane('data').style.pointerEvents = 'none'; } };
      },

      // --- The Weather Prediction Center's chances of a big storm
      odds() {
        cite('Storm chances: <a href="https://www.wpc.ncep.noaa.gov/wwd/winter_wx.shtml">NOAA Weather Prediction Center</a>');
        let day = 1, size = 8, group, turn = 0; const C = ['#8dc0f2', '#2270cd', '#2a2a86'], IDS = { 4: 1, 8: 2, 12: 3 }, kept = {};
        const seg = (n, list, v) => `<div class="mdays">${list.map(([t, x]) => `<button data-${n}="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`;
        const draw = async () => {
          const mine = ++turn;
          card.innerHTML = seg('ahead', [['Day 1', 1], ['Day 2', 2], ['Day 3', 3]], day) + seg('least', [4, 8, 12].map(x => [`${inch(x)} or more`, x]), size) + key([[C[0], 'Slight, 10 to 39%'], [C[1], 'Moderate, 40 to 69%'], [C[2], 'High, 70% or more']]) + '<p class="ms mnote"></p><p class="ms">This layer covers the lower 48 states and the edge of Canada.</p>';
          const id = (day - 1) * 5 + IDS[size], note = card.querySelector('.mnote');
          try {
            const d = await wait(kept[id] ??= get(`${NOAA}/vector/rest/services/precip/wpc_prob_winter_precip/MapServer/${id}/query?where=1%3D1&outFields=dn,outlook,valid_time,start_time,end_time&maxAllowableOffset=0.03&geometryPrecision=2&f=geojson`), () => mine === turn); if (mine !== turn) return; if (!d.features) throw 0;
            group?.remove(); const lv = f => /high/i.test(f.properties.outlook) ? 2 : /mod/i.test(f.properties.outlook) ? 1 : 0;
            group = L.geoJSON(d.features.sort((a, b) => lv(a) - lv(b)), { pane: 'data', renderer: L.svg({ pane: 'data', padding: .3 }), interactive: false, style: f => ({ color: C[lv(f)], weight: 1, fillColor: C[lv(f)], fillOpacity: .5 }) }).addTo(m);
            const p = d.features[0]?.properties, t = x => { const y = Date.parse(x.replace(' ', 'T') + 'Z'); return `${dayName(y)} ${clock(y)}`; }; note.textContent = p ? `${t(p.start_time)} to ${t(p.end_time)}` : 'No area has a 10% chance or more.';
          } catch { delete kept[id]; if (mine === turn) { group?.remove(); } }
        };
        const click = e => { const b = e.target.closest('[data-ahead],[data-least]'); if (!b) return; if (b.dataset.ahead) day = +b.dataset.ahead; else size = +b.dataset.least; draw(); };
        card.addEventListener('click', click); draw();
        return { stop() { turn = -1; group?.remove(); card.removeEventListener('click', click); } };
      },

      // --- NASA's daily picture
      sat() {
        cite('Satellite: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software-policies">NASA GIBS</a>');
        const iso = k => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10); let tiles;
        const draw = k => { tiles?.remove(); tiles = L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${iso(k)}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, { pane: 'data', maxNativeZoom: 9 }).addTo(m); card.querySelectorAll('[data-ago]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ago === k)); };
        card.innerHTML = `<div class="mdays">${[5, 4, 3, 2, 1].map(k => `<button data-ago="${k}">${k === 1 ? 'Yesterday' : dayName(Date.parse(iso(k) + 'T12:00'))}</button>`).join('')}</div><p class="ms">One picture a day, around 1:30 PM. On a clear day, snow on the ground shows white. On a cloudy day the clouds hide it.</p>`;
        const click = e => { const b = e.target.closest('[data-ago]'); if (b) draw(+b.dataset.ago); }; card.addEventListener('click', click); draw(1);
        return { stop() { tiles?.remove(); card.removeEventListener('click', click); } };
      },

      // --- Lifts and runs from OpenStreetMap
      runs() {
        cite('Runs and lifts: <a href="https://www.opensnowmap.org/">OpenSnowMap</a>, <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>');
        const tiles = L.tileLayer('https://tiles.opensnowmap.org/pistes/{z}/{x}/{y}.png', { pane: 'data', minZoom: 9, maxNativeZoom: 16 }).addTo(m);
        const say = () => { card.innerHTML = m.getZoom() < 11 ? '<p>Zoom in on a ski area to see its lifts and runs.</p>' : '<p class="ms">Lifts and runs, drawn by volunteers. It does not show what is open today. Outside North America the background has no names.</p>'; };
        say(); return { moved: say, stop() { tiles.remove(); } };
      },
    };

    let now = {}, moving = 0;
    async function set(id) {
      now.stop?.(); now = {}; wipe(); m.closePopup(); layer = id; cover(); const mine = ++asked, first = view = look();
      pick.querySelectorAll('button').forEach(b => { const on = b.dataset.layer === id; b.setAttribute('aria-pressed', on); });
      box.dataset.on = id; spots.clearLayers(); if (id !== 'snow') places(); under();
      const got = await RUN[id](() => !gone && mine === asked); // a layer that answers late leaves the card alone
      if (gone || mine !== asked) got?.stop?.(); else { now = got || {}; if (view !== first) now.moved?.(); } // the map can change size while a layer loads
      o.changed?.(id);
    }
    // Drawing the pins again would close a popup that one of them holds, so that waits until it is closed
    const pins = () => { if (m._popup?._source && m._popup.isOpen()) return; layer === 'snow' ? now.moved?.() : places(); };
    const start = LAYERS.some(l => l[0] === o.layer) ? o.layer : 'radar';
    if (o.view) m.setView(...o.view); else if (o.at) m.setView([o.at.lat, o.at.lon], 8); else if (o.home?.length) m.fitBounds(o.home, { padding: [40, 40], maxZoom: 9 }); else m.fitBounds(WEST);
    m.on('moveend', () => { clearTimeout(moving); moving = setTimeout(() => { if (gone) return; view = look(); under(); cover(); if (layer !== 'snow') now.moved?.(); pins(); }, 180); });
    m.on('popupclose', () => setTimeout(() => { if (!gone) pins(); }));
    m.on('click', e => { const say = now.tap?.(e.latlng); if (say) note = L.popup(UNDER).setLatLng(e.latlng).setContent(say).openOn(m); });
    pick.onclick = e => { const b = e.target.closest('[data-layer]'); if (b && b.dataset.layer !== layer) set(b.dataset.layer); };
    card.addEventListener('click', e => { if (e.target.closest('[data-reload]')) set(layer); });
    const ro = new ResizeObserver(() => m.invalidateSize({ animate: false })); ro.observe(el);
    set(start);
    return { map: m, view: () => [m.getCenter(), m.getZoom()], west: () => m.fitBounds(o.east ? EAST : WEST), close() { gone = true; now.stop?.(); ro.disconnect(); m.remove(); box.innerHTML = ''; } };
  }
  window.StormMaps = { open };
})();
