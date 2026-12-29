// The map page: one map with a choice of layers. Loaded only when someone opens it, with map-sources.js, leaflet.js and map-lines.json.
// StormMaps.open(box, { regions, starred, metric, at, home, wide, view, layer, changed }) draws it, and returns close() and view().
// at is the place to open on, and view and layer are where the map was left.
// wide is the part of the world west() zooms out to: West, East, Japan or Europe. regions is data/regions.json with a lat and lon on every ski area.
(() => {
  const S = window.StormSources, { HOUR, rgb, get, nearest, picture } = S, E = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
  const IEM = 'https://mesonet.agron.iastate.edu', NOAA = 'https://mapservices.weather.noaa.gov', USGS = 'https://basemap.nationalmap.gov/arcgis/rest/services', SKY = 'Radar_1km_SfcPrecipType';

  // Snow, rain, mix and ice stay apart for color-blind readers, on a light and on a dark map. Each has a light, a steady and a heavy step.
  const KIND = {
    snow: ['Snow', '#79b0ee', '#2270cd', '#123f8a'], mix: ['Mix', '#cdb6ec', '#a183d8', '#6d4bab'],
    rain: ['Rain', '#90cdb2', '#3f9c7c', '#1f6149'], ice: ['Freezing rain', '#f0a79d', '#d2452f', '#8f2415'],
    any: ['Snow or rain', '#f0cd85', '#d9952a', '#8f5b0d'], // for radar that can't tell them apart
  };
  const FORCE = ['Light', 'Steady', 'Heavy'];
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

  const paints = Object.fromEntries(Object.entries(KIND).flatMap(([k, [, ...c]]) => c.map((h, i) => [k + i, rgb(h)])));
  const ramp = RAMP.map(rgb), findSky = nearest(OBSERVED), findModel = nearest(FORECAST), findDepth = nearest(DEPTH);

  // Where the map is, from its middle: each layer picks its source from this.
  const JAPAN = ([a, o]) => a > 24 && a < 46 && o > 122.5 && o < 149 && !(a > 33 && o < 129.5) && !(a > 37 && o < 136) && !(a > 42 && o < 139);
  const EUROPE = ([a, o]) => a > 34 && a < 72 && o > -25 && o < 40, AMERICA = ([a, o]) => a > 14 && a < 85 && o > -180 && o < -50;
  const ALASKA = ([a, o]) => a > 51 && (o < -141 || a < 60 && o < -130 && a > 54.6);

  const LAYERS = [
    ['radar', 'Radar', 'Snow and rain now, the last 3 hours and the next 18'],
    ['aspect', 'Aspect', 'Which way each slope faces, in color'],
    ['runs', 'Runs', 'Lifts and runs of every ski area, over the shape of the mountain'],
    ['snow', 'Forecast', 'Forecast snow at every ski area, day by day'],
    ['depth', 'Depth', 'How deep the snow on the ground is now'],
    ['warn', 'Warnings', 'Winter weather warnings from each country\'s weather service'],
    ['odds', 'Storms', 'Chance of a big storm in the next 3 days'],
    ['sat', 'Satellite', 'What the ground and clouds looked like from space'],
    ['pit', 'Snowpack', 'A test: tap a point to model its snow layers on each aspect'],
  ];

  const WEST = [[32.5, -124], [49, -104.5]], EAST = [[35, -93], [48, -68]], WIDE = { West: WEST, East: EAST, Japan: [[34.5, 134], [44.5, 145]], Europe: [[42.5, -2], [62, 24]] };
  function open(box, o) {
    const L = window.L, dark = () => getComputedStyle(box).colorScheme === 'dark' || (getComputedStyle(box).colorScheme !== 'light' && matchMedia('(prefers-color-scheme:dark)').matches);
    const inch = v => o.metric ? `${Math.round(v * 2.54)} cm` : `${v >= .05 && v < 1 ? v.toFixed(1) : Math.round(v)}″`;
    box.classList.add('maps');
    box.innerHTML = `<div class="mside"><div class="mpick" role="group" aria-label="Map layer">${LAYERS.map(([id, n, say]) => `<button data-layer="${id}"><b>${n}</b><span>${say}</span></button>`).join('')}</div><div class="mcard" aria-live="polite"></div></div><div class="mmap"></div>`;
    const el = box.querySelector('.mmap'), card = box.querySelector('.mcard'), pick = box.querySelector('.mpick');
    const m = L.map(el, { minZoom: 3, maxZoom: 15, zoomControl: false, worldCopyJump: true, maxBounds: [[-60, -400], [82, 400]] });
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
    // us, north (Canada and Alaska), japan, europe or world
    const spot = () => { const c = m.getCenter().wrap(); return [c.lat, c.lng]; }, zone = () => { const p = spot(); return JAPAN(p) ? 'japan' : EUROPE(p) ? 'europe' : !AMERICA(p) ? 'world' : p[0] > 50 || area() === 'Canada' ? 'north' : 'us'; };
    const broad = () => { const b = m.getBounds(); return b.getEast() - b.getWest() > 90; }; // too wide for one country's own picture
    let ground, water, lines;
    const under = () => {
      const near = m.getZoom() >= 9, a = near && zone(), want = near && ['us', 'north'].includes(a) && layer !== 'sat' ? a === 'north' && !ALASKA(spot()) ? CBMT : TOPO : RELIEF;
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
    const cover = say => { msg.textContent = gap = say || ''; };
    const wait = (p, now) => {
      const on = asked, still = () => on === asked && now();
      const t = setTimeout(() => { if (still()) msg.textContent = 'Loading…'; }, 600), end = say => () => { clearTimeout(t); if (still()) msg.textContent = say; };
      p.then(() => end(gap)(), end('This picture could not be loaded. Move the map to try again.')); return p;
    };
    const wipe = () => { shown?.remove(); shown = null; };
    const sample = ll => { if (!shown) return; const b = shown.getBounds(), a = merc(b.getSouthWest()), z = merc(b.getNorthEast()), p = merc(ll), u = (p.x - a.x) / (z.x - a.x), v = (z.y - p.y) / (z.y - a.y); return u < 0 || v < 0 || u >= 1 || v >= 1 ? undefined : shown._image.at?.(u, v) ?? null; };

    // Ski areas: a dot far out, a name close in. A tap opens the place.
    const spots = L.layerGroup().addTo(m), into = r => { const deep = layer === 'depth' && !now.rough?.() && now.tap?.(L.latLng(r.lat, r.lon)); return `<b>${E(r.name)}</b><br>${E(r.g.name)}${deep ? `<br>${deep}` : r.v != null ? `, ${inch(r.v)} ${r.on}` : r.snow == null ? '' : `, ${inch(r.snow)} of new snow in 5 days`}<a href="#${E(r.id)}">Open forecast ›</a>`; };
    const icon = (cls, html) => L.divIcon({ className: 'mpin ' + cls, html, iconSize: [0, 0] });
    const pin = (r, cls, html) => L.marker([r.lat, r.lon], { icon: icon(cls, html), pane: 'spots', title: r.name, alt: r.name }).bindPopup(() => into(r), { ...UNDER, offset: [0, -6] }).addTo(spots);
    const mark = () => { if (o.at && !all.some(r => r.id === o.at.id)) pin(o.at, 'own here named', `<i></i><em>${E(o.at.name)}</em>`); };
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

    const RUN = {
      // --- Radar for what happened, and a model for what is next. Where no radar is shared, the model alone.
      async radar(live) {
        const ECCC = '<a href="https://eccc-msc.github.io/open-data/licence/readme_en/">Environment and Climate Change Canada</a>', MODEL = `Next hours, data source: ${ECCC}. Colors changed`;
        const mosaic = async () => { const { last } = await S.about(SKY); return Array.from({ length: 16 }, (_, i) => last - (15 - i) * 12 * 6e4).map(t => ({ t, get: (v, paint) => S.geo(SKY, v, findSky, paint, { time: t }) })); };
        const hrrr = async () => {
          const init = Date.parse((await get(IEM + '/data/gis/images/4326/hrrr/refp_1080.json')).model_init_utc);
          return Array.from({ length: 18 }, (_, i) => ({ t: init + (i + 1) * HOUR, ahead: true, get: (v, paint) => picture(`${IEM}/cgi-bin/wms/hrrr/refp.cgi?service=WMS&version=1.1.1&request=GetMap&layers=refp_${String((i + 1) * 60).padStart(4, 0)}&styles=&srs=EPSG:3857&bbox=${v.box}&width=${v.w}&height=${v.h}&format=image/png&transparent=true&run=${init / HOUR}`, findModel, paint) }));
        };
        const world = () => S.next('GDPS_15km_PrecipType-Significant1h', 18), miles = (mi, km) => o.metric ? `${km} km` : `${mi} miles`;
        const BLUR = 'This radar can’t tell snow from rain.', SQUARE = () => `The next hours come from one model that sees squares about ${miles(9, 15)} wide, so it misses mountain detail.`;
        const FROM = {
          us: { past: mosaic, next: hrrr, cite: `Radar, data source: ${ECCC}. Next hours: NOAA HRRR, by <a href="https://mesonet.agron.iastate.edu/">Iowa State IEM</a>. Colors changed`, note: () => 'The next hours come from one model, so they can differ from our snow totals.' },
          north: { past: mosaic, next: () => S.next('RDPS_10km_PrecipType-Significant1h', 18), cite: `Radar and next hours, data source: ${ECCC}. Colors changed`, note: () => `Radar does not reach the far north. The next hours come from one model that sees squares about ${miles(6, 10)} wide.` },
          japan: { past: S.japan.past, next: world, blur: true, cite: `Radar: <a href="https://www.jma.go.jp/bosai/nowc/">Japan Meteorological Agency website</a>, edited by Storm Sense. ${MODEL}`, note: () => `${BLUR} ${SQUARE()}` },
          europe: { past: S.europe.past, next: world, blur: true, cite: `Radar: <a href="https://www.eumetnet.eu/observations/weather-radar-network/">EUMETNET OPERA</a>, <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, colors changed. ${MODEL}`, note: () => `${BLUR} ${SQUARE()}` },
          world: { next: world, cite: MODEL, gap: 'No radar here. This is a weather model’s estimate.', note: () => `We have no radar for this part of the world. ${SQUARE()}` },
        };
        let frames, at, from, playing = 0, alive = true, turn = 0, loading = 0;
        const load = async () => {
          const mine = ++loading, id = zone(), src = FROM[id];
          const [past, next] = await Promise.all([src.past?.() ?? [], src.past ? src.next().catch(() => []) : src.next()]); if (mine !== loading || !live() || !alive) return false;
          const last = past.at(-1)?.t ?? 0; if (!past.length && !next.length) throw 0;
          frames = [...past, ...next.filter(f => f.t > (last ? Math.max(last, Date.now()) + 10 * 6e4 : 0))]; frames.now = Math.max(0, past.length - 1); from = id; cite(src.cite); return true;
        };
        const fetchFrame = f => ask(f.t + (f.ahead ? 'f' : '') + from, v => f.get(v, k => paints[k]));
        const label = () => {
          const f = frames[at], mins = Math.round((Date.now() - f.t) / 6e4), today = dayName(f.t) === dayName(Date.now());
          card.querySelector('.mwhen').innerHTML = `<b>${today ? '' : dayName(f.t) + ' '}${clock(f.t)}</b> <span class="${f.ahead ? 'next' : ''}">${!FROM[from].past ? 'Model estimate' : f.ahead ? 'Forecast' : at === frames.now ? `Latest, ${mins} min ago` : 'Radar'}</span>`;
          const r = card.querySelector('input'); r.value = at; cover(FROM[from].gap); r.setAttribute('aria-valuetext', `${clock(f.t)}, ${f.ahead ? 'forecast' : 'radar'}`);
          card.querySelector('.mnote').textContent = FROM[from].note();
        };
        // The card keeps its height while another source loads, because a map that changes size asks for its picture again
        const begin = async () => { card.style.minHeight = frames ? card.offsetHeight + 'px' : ''; card.innerHTML = '<p>Loading the radar.</p>'; frames = null; clearTimeout(playing); playing = 0; try { if (await load() && live()) await ready(); } catch { if (live() && !frames) { wipe(); fail('The radar could not be loaded. Check your connection.'); } } };
        const draw = async () => {
          const mine = ++turn, v = view; label();
          try { const c = await wait(fetchFrame(frames[at]), () => alive && mine === turn); if (alive && mine === turn && v === view) { show(c, v); if (!c.any) msg.textContent = !FROM[from].past ? 'No radar here. A weather model shows nothing falling at this hour.' : frames[at].ahead ? 'Nothing forecast to fall here at this hour.' : c.blind ? 'No radar reaches here. Slide right for the forecast.' : 'Nothing showing on radar here.'; } return true; }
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
          at = frames.now; card.style.minHeight = '';
          card.innerHTML = `<div class="mrow"><button class="mplay" aria-label="Play">▶</button><div class="mtime"><div class="mwhen"></div><div class="mslide" style="--now:${frames.now / (frames.length - 1)}"><input type="range" min="0" max="${frames.length - 1}" step="1" aria-label="Time"><u></u></div><div class="mends"><span>${clock(frames[0].t)}</span><button data-now>Now</button><span>${dayName(frames.at(-1).t)} ${clock(frames.at(-1).t)}</span></div></div></div>${key(Object.entries(KIND).filter(([k]) => k !== 'any' || FROM[from].blur).sort(([a], [b]) => (b === 'any') - (a === 'any')).map(([, k]) => [`linear-gradient(90deg,${k[1]} 33%,${k[2]} 33% 67%,${k[3]} 67%)`, k[0]]))}<p class="ms">Darker is heavier.${FROM[from].past ? ' Mountains can block radar, so light snow may not show.' : ''}</p><p class="ms mnote"></p>`;
          card.querySelector('input').oninput = e => { pause(); go(+e.target.value); };
          card.querySelector('[data-now]').onclick = () => { pause(); go(frames.now); };
          card.querySelector('.mplay').onclick = e => { if (playing) return pause(); playing = 1; e.currentTarget.textContent = '❚❚'; e.currentTarget.setAttribute('aria-label', 'Pause'); step(); };
          return draw().then(ok => { if (!ok && live() && at === frames.now && at) { at--; return draw(); } }); // the newest picture can be missing, so show the one before it
        };
        await begin();
        // A map left open keeps up with the radar
        const fresh = setInterval(async () => { if (document.hidden || playing || !frames) return; const was = at === frames.now, t = frames[at].t; try { if (await load() && alive) { if (was) await ready(); else at = Math.max(0, frames.findIndex(f => f.t >= t)); } } catch {} }, 5 * 6e4);
        return { moved: () => zone() !== from ? begin() : frames && draw(), stop() { alive = false; clearInterval(fresh); clearTimeout(playing); }, tap: ll => { const k = sample(ll); return !frames || k === undefined ? null : `<b>${k ? `${FORCE[+k.at(-1)]} ${KIND[k.slice(0, -1)][0].toLowerCase()}` : 'Nothing showing here'}</b><br>${clock(frames[at].t)}${!FROM[from].past ? ', model estimate' : frames[at].ahead ? ', forecast' : ''}`; } };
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
        card.innerHTML = `<div class="mdays" role="group" aria-label="Days">${days.map(([n, a, z], i) => `<button data-span="${a},${z}" aria-pressed="${!i}">${n}</button>`).join('')}</div><div class="mtop"></div><p class="ms">New snow at mid-mountain. Tap a dot for its forecast. <button class="how" data-how="lists">How this is calculated</button></p>`;
        const click = e => {
          const s = e.target.closest('[data-span]'), r = e.target.closest('[data-see]');
          if (s) { span = s.dataset.span.split(',').map(Number); card.querySelectorAll('[data-span]').forEach(x => x.setAttribute('aria-pressed', x === s)); draw(); }
          if (r) { const p = all.find(x => x.id === r.dataset.see); m.once('moveend', () => L.popup({ ...UNDER, offset: [0, -6] }).setLatLng([p.lat, p.lon]).setContent(into({ ...p, v: total(p), on: on() })).openOn(m)); m.setView([p.lat, p.lon], Math.max(9, m.getZoom())); }
        };
        card.addEventListener('click', click); draw();
        return { moved: draw, stop: () => card.removeEventListener('click', click) };
      },

      // --- Snow on the ground: a country's own picture where there is one, else a world model
      depth() {
        const cm = o.metric, unit = cm ? ' cm' : ' inches', ECCC = '<a href="https://eccc-msc.github.io/open-data/licence/readme_en/">Environment and Climate Change Canada</a>. Colors changed';
        // steps: the colors in the key with the depth each starts at. words: what a tap says for each value in the picture.
        const canada = { steps: [[0, 1, 0], [1, 5, 2], [2, 10, 4], [3, 25, 10], [4, 50, 20], [5, '95+', '37+']], words: cm ? ['Under 5', '5 to 10', '10 to 25', '25 to 50', '50 to 95', 'Over 95'] : ['Under 2', '2 to 4', '4 to 10', '10 to 20', '20 to 37', 'Over 37'] };
        const FROM = {
          us: { steps: [1, 5, 10, 25, 50, 100, 150, '250+'].map((c, i) => [i, c, [0, 2, 4, 10, 20, 39, 59, '98+'][i]]), words: DEEPCM.map((c, i) => cm ? c : DEEP[i][0]), by: 'NOAA estimate', cite: 'Snow depth: <a href="https://www.nohrsc.noaa.gov/nsa/">NOAA NOHRSC</a>', draw: (v, paint) => picture(`${NOAA}/raster/rest/services/snow/NOHRSC_Snow_Analysis/MapServer/export?bbox=${v.box}&bboxSR=3857&imageSR=3857&size=${v.w},${v.h}&layers=show:3&transparent=true&f=image&format=png32`, findDepth, i => paint(Math.min(i, 7))),
            note: `NOAA estimates this once a day in squares about ${cm ? '1 km' : 'half a mile'} wide, so one slope can differ a lot.` },
          north: { ...canada, by: 'Environment Canada estimate', cite: `Snow depth, data source: ${ECCC}`, draw: (v, paint) => S.geo('CaLDAS-NSRPS_2.5km_SnowDepth', v, S.deep, paint), note: `Environment Canada estimates this every few hours in squares about ${cm ? '2.5 km' : '1.5 miles'} wide. High mountains often hold more than it shows.` },
          japan: { steps: [[0, 1, 0], [2, 5, 2], [3, 20, 8], [4, 50, 20], [5, 100, 39], [6, 150, 59], [7, '200+', '79+']], words: cm ? ['Under 5', '', '5 to 20', '20 to 50', '50 to 100', '100 to 150', '150 to 200', 'Over 200'] : ['Under 2', '', '2 to 8', '8 to 20', '20 to 39', '39 to 59', '59 to 79', 'Over 79'], by: 'Japan’s weather agency', cite: 'Snow depth: <a href="https://www.jma.go.jp/bosai/snow/">Japan Meteorological Agency website</a>, edited by Storm Sense', draw: S.japan.depth, note: `Japan’s weather agency estimates this every hour in squares about ${cm ? '5 km' : '3 miles'} wide, so one slope can differ a lot.` },
          world: { ...canada, rough: true, by: 'world model, too low in mountains', cite: `Snow depth, data source: ${ECCC}`, draw: (v, paint) => S.geo('GDPS_15km_SnowDepth', v, S.deep, paint), gap: 'A rough model. Mountains hold much more snow than this.', note: `No detailed snow map is shared here, so this is a world model in squares about ${cm ? '15 km' : '9 miles'} wide. It shows where the ground is white. At 57 mountain stations in the US it was typically ${cm ? '32 cm' : '13 inches'} too low, so don’t use it for how deep a ski area is.` },
        };
        let from;
        const draw = async () => {
          const v = view, z = broad() ? 'world' : zone(), id = FROM[z] ? z : 'world', src = FROM[id];
          if (id !== from) {
            from = id; wipe(); note?.remove(); cite(src.cite); cover(src.gap);
            card.innerHTML = `<div class="mscale">${src.steps.map(([i, c, n]) => `<span><i style="background:${RAMP[i]}"></i>${cm ? c : n}</span>`).join('')}</div><p class="ms">${cm ? 'Centimeters' : 'Inches'} of snow on the ground. Tap the map to read a spot.</p><p class="ms">${src.note}</p>`;
          }
          try { const c = await wait(ask('depth' + id, v => src.draw(v, i => ramp[i])), () => layer === 'depth' && v === view); if (layer === 'depth' && v === view) show(c, v); }
          catch { if (layer === 'depth' && v === view) wipe(); }
        };
        draw();
        return { moved: draw, stop() {}, rough: () => FROM[from].rough, tap: ll => { const i = sample(ll), src = FROM[from]; return i === undefined ? null : `<b>${i == null ? 'No snow, or not covered' : src.words[i] + unit}</b><br>Snow on the ground, ${src.by}`; } };
      },

      // --- Winter warnings, from each country's own weather service. A source is asked once its part of the world is in view.
      async warn(live) {
        cite('Warnings: <a href="https://www.weather.gov/">National Weather Service</a>, <a href="https://eccc-msc.github.io/open-data/licence/readme_en/">Environment and Climate Change Canada</a>, <a href="https://www.jma.go.jp/bosai/warning/">Japan Meteorological Agency website</a> (edited), others through the <a href="https://severeweather.wmo.int/">WMO</a>');
        const LOOK = { W: ['Warning', '#cb2f22'], A: ['Watch', '#e09a1f'], Y: ['Advisory', '#7a5bc0'] };
        card.innerHTML = '<p>Loading the warnings.</p>';
        const when = t => { const x = t && new Date(t); return x ? `${dayName(x)} ${clock(x)}` : ''; }, span = (a, z) => a && z ? `${when(a)} to ${when(z)}` : z ? `Until ${when(z)}` : a ? `From ${when(a)}` : '';
        const us = async () => {
          const from = `${NOAA}/eventdriven/rest/services/WWA/watch_warn_adv/MapServer/1/query?`, q = new URLSearchParams({ where: "phenom IN ('WS','WW','BZ','LE','IS','SQ','ZR','WC','EC')", outFields: 'prod_type,sig,url,onset,ends,wfo', maxAllowableOffset: .01, geometryPrecision: 3, f: 'geojson' });
          // NOAA empties this list for about 15 seconds every few minutes while it updates. So an empty answer counts
          // only when it comes twice in a row while the full list, which holds every kind of alert, has something in it.
          let d;
          for (let tries = 0, empty = 0; ; tries++) {
            d = await get(from + q); if (!live()) return []; if (d.error || !d.features) throw 0;
            if (d.features.length) break;
            const n = (await get(from + 'where=1%3D1&returnCountOnly=true&f=json')).count; if (!live()) return [];
            empty = n > 0 ? empty + 1 : 0; if (empty === 2) break; if (tries === 9) throw 0;
            await new Promise(ok => setTimeout(ok, 3000)); if (!live()) return [];
          }
          return d.features.map(({ geometry, properties: p }) => ({ geometry, level: LOOK[p.sig] ? p.sig : 'Y', name: p.prod_type, time: `${when(p.onset)} to ${when(p.ends)}`, link: /^https:\/\/api\.weather\.gov\//.test(p.url) ? [`https://forecast.weather.gov/wwamap/wwatxtget.php?cwa=${String(p.wfo).slice(-3).toLowerCase()}&wwa=${encodeURIComponent(p.prod_type.toLowerCase())}`, 'Read it at weather.gov'] : null }));
        };
        const canada = async () => {
          const d = await get('https://api.weather.gc.ca/collections/weather-alerts/items?f=json&limit=1000'); if (!d.features) throw 0;
          return d.features.filter(({ properties: p }) => /snow|blizzard|winter|freez|\bice\b|squall|extreme cold/i.test(p.alert_name_en) && !/ended|changed_from/.test(p.status_en) && !(Date.parse(p.expiration_datetime) < Date.now()))
            .map(({ geometry, properties: p }) => ({ geometry, level: { warning: 'W', watch: 'A' }[p.alert_type] || 'Y', name: p.alert_name_en, area: p.feature_name_en, who: 'Environment Canada', time: span(p.validity_datetime, p.event_end_datetime), link: ['https://weather.gc.ca/warnings/index_e.html', 'Read it at weather.gc.ca'] }));
        };
        const japan = async () => {
          const at = 'https://www.jma.go.jp/bosai/', [list, shapes, names] = await Promise.all([get(at + 'warning/data/r8/map.json'), get(at + 'common/const/geojson/class10s.json'), get(at + 'common/const/area.json')]);
          const NAMES = { 32: ['W', 'Emergency warning: blizzard'], 36: ['W', 'Emergency warning: heavy snow'], '02': ['W', 'Blizzard warning'], '06': ['W', 'Heavy snow warning'], 13: ['Y', 'Snow and wind advisory'], 12: ['Y', 'Heavy snow advisory'], 25: ['Y', 'Icing advisory'], 26: ['Y', 'Snow accretion advisory'] };
          const place = Object.fromEntries(shapes.features.map(f => [f.properties.code, f.geometry]));
          return list.flatMap(r => (r.warning?.class10Items ?? []).flatMap(x => (x.kinds ?? []).filter(k => NAMES[k.code] && !/解除|なし/.test(k.status) && place[x.areaCode]).map(k => ({ geometry: place[x.areaCode], level: NAMES[k.code][0], name: NAMES[k.code][1], area: names.class10s[x.areaCode]?.enName, who: 'Japan Meteorological Agency', time: `Issued ${when(r.reportDatetime)}`, link: ['https://www.jma.go.jp/bosai/warning/#lang=en', 'Read it at jma.go.jp'] }))));
        };
        let checked;
        const world = async () => {
          const d = await get('data/warnings.json'); checked = Date.parse(d.checked);
          return d.features.filter(({ properties: p }) => !(Date.parse(p.to) < Date.now())).map(({ geometry, properties: p }) => ({ geometry, level: p.level > 2 ? 'W' : 'Y', name: p.event, area: p.area, who: p.who, time: span(p.from, p.to), link: p.link ? [p.link, 'Read it at the weather service'] : null }));
        };
        const inside = (...boxes) => () => { const b = m.getBounds(), k = 360 * Math.round((b.getCenter().lng - b.getCenter().wrap().lng) / 360); return boxes.some(([[a, w], [z, e]]) => b.intersects([[a, w + k], [z, e + k]])); };
        const SOURCES = [
          { near: inside([[24, -125], [49.5, -66.5]], [[51, -180], [72, -130]], [[18, -161], [23, -154]]), load: us },
          { near: inside([[41.6, -141], [84, -52]]), load: canada },
          { near: inside([[24, 122.5], [46, 149]]), load: japan },
          { near: inside([[-60, -120], [14, -30]], [[-60, -50], [82, 180]]), load: world },
        ];
        // see-through as one sheet, so overlapping colors never mix into one the key lacks
        const sheet = L.svg({ pane: 'data', padding: .3 }).addTo(m), group = L.featureGroup().addTo(m); sheet._container.style.opacity = .5; m.getPane('data').style.pointerEvents = 'auto';
        const add = (src, rows) => { src.done = true; src.failed = false; rows.sort((a, b) => 'YAW'.indexOf(a.level) - 'YAW'.indexOf(b.level)).forEach(w => {
          const c = LOOK[w.level][1]; L.geoJSON(w.geometry, { pane: 'data', renderer: sheet, style: { color: c, weight: 1, fillColor: c, fillOpacity: 1 } }).eachLayer(x => x.addTo(group)
            .bindPopup(`<b>${E(w.name[0].toUpperCase() + w.name.slice(1))}</b><br>${[w.area, w.time, w.who].filter(Boolean).map(E).join('<br>')}${w.link ? `<a href="${E(w.link[0])}" target="_blank" rel="noopener">${w.link[1]} ›</a>` : ''}`, UNDER));
        }); };
        let shownCard = false;
        const say = () => {
          const near = SOURCES.filter(s => s.near()), bad = near.some(s => s.failed), some = near.some(s => s.done);
          if (!near.length) { shownCard = true; card.innerHTML = '<p>No weather service shares its warnings here.</p>'; return cover(); }
          if (!some && bad && near.every(s => s.failed)) { shownCard = false; cover(); return fail('The warnings could not be loaded.'); }
          if (some) {
            shownCard = true; const old = checked && Math.max(0, Math.round((Date.now() - checked) / 6e4)), others = SOURCES[3].near();
            card.innerHTML = key(Object.values(LOOK).map(([t, c]) => [c, t])) + `<p class="ms">Snow, ice, blizzards and extreme cold. Tap an area to read it.</p>${others ? `<p class="ms">Outside the US, Canada and Japan these are collected every few hours${old == null || !SOURCES[3].done ? '' : `, last ${old < 90 ? old + ' minutes' : Math.round(old / 60) + ' hours'} ago`}. Not every country shares its warnings, so check the local weather service.</p>` : ''}`;
          }
          let seen = false; const b = m.getBounds(); group.eachLayer(x => { seen ||= b.intersects(x.getBounds()); });
          cover(bad ? 'Some warnings could not be loaded. Move the map to try again.' : near.some(s => !s.done) ? shownCard ? 'Loading more warnings…' : '' : seen ? '' : 'No winter warnings found on this map.');
        };
        const look = () => {
          for (const src of SOURCES) if (src.near() && !src.done && !src.busy) { src.busy = true; src.failed = false; src.load().then(rows => { if (live()) add(src, rows); }, () => { src.failed = true; }).finally(() => { src.busy = false; if (live()) say(); }); }
          if (!m._popup?.isOpen()) say();
        };
        look();
        return { moved: look, stop() { group.remove(); sheet.remove(); m.getPane('data').style.pointerEvents = 'none'; } };
      },

      // --- Chances of a big storm: the Weather Prediction Center in the lower 48, else Canada's many-run models
      odds() {
        let day = 1, size = 8, group, from, turn = 0; const C = ['#8dc0f2', '#2270cd', '#2a2a86'], TINT = C.map(rgb), IDS = { 4: 1, 8: 2, 12: 3 }, kept = {}, ECCC = 'Storm chances, data source: <a href="https://eccc-msc.github.io/open-data/licence/readme_en/">Environment and Climate Change Canada</a>. Colors changed';
        const wide = (mi, km) => o.metric ? `${km} km` : `${mi} miles`, WATER = 'It counts snow as ten times as deep as the water in it, so light, dry snow can pile up deeper.';
        const FROM = {
          us: { cite: 'Storm chances: <a href="https://www.wpc.ncep.noaa.gov/wwd/winter_wx.shtml">NOAA Weather Prediction Center</a>', note: 'NOAA’s own forecasters make this map for the lower 48 states.' },
          north: { layer: 'REPS', step: 24, cite: ECCC, note: () => `From 21 runs of Canada’s model, in squares about ${wide(6, 10)} wide. ${WATER}` },
          world: { layer: 'GEPS', step: 12, cite: ECCC, note: () => `From 21 runs of Canada’s world model, in squares about ${wide(30, 50)} wide, so it misses small storms and high peaks. ${WATER}` },
        };
        const seg = (n, list, v) => `<div class="mdays">${list.map(([t, x]) => `<button data-${n}="${x}" aria-pressed="${x === v}">${t}</button>`).join('')}</div>`, t = y => `${dayName(y)} ${clock(y)}`;
        const draw = async redo => {
          const mine = ++turn, v = view, z = broad() ? 'world' : zone(), id = FROM[z] ? z : 'world', src = FROM[id];
          if (id !== from || redo) {
            if (id !== from) { from = id; group?.remove(); wipe(); note?.remove(); cite(src.cite); } cover();
            card.innerHTML = seg('ahead', [['Day 1', 1], ['Day 2', 2], ['Day 3', 3]], day) + seg('least', [4, 8, 12].map(x => [`${inch(x)} or more`, x]), size) + key([[C[0], 'Slight, 10 to 39%'], [C[1], 'Moderate, 40 to 69%'], [C[2], 'High, 70% or more']]) + `<p class="ms mnote"></p><p class="ms">${src.note.call ? src.note() : src.note}</p>`;
          }
          const say = card.querySelector('.mnote'), ok = () => mine === turn && layer === 'odds';
          if (src.layer) {
            try {
              // The model starts its days at its own start time. The world one also has days that start 12 hours later.
              const name = `${src.layer}.DIAG.24_SNMM.ERGE${{ 4: 10, 8: 20, 12: 30 }[size]}`, { run } = await wait(kept[src.layer] ??= S.about(name), ok); if (!ok()) return;
              const start = run + Math.floor((Date.now() - run) / (src.step * HOUR)) * src.step * HOUR, end = start + day * 24 * HOUR;
              const c = await wait(ask(name + end, v => S.geo(name, v, S.odds, k => TINT[k], { time: end })), ok); if (!ok() || v !== view) return;
              show(c, v); say.textContent = `${t(end - 24 * HOUR)} to ${t(end)}`; if (!c.any) msg.textContent = 'No area here has a 10% chance or more.';
            } catch { delete kept[src.layer]; if (ok()) wipe(); }
            return;
          }
          const n = (day - 1) * 5 + IDS[size];
          try {
            const d = await wait(kept[n] ??= get(`${NOAA}/vector/rest/services/precip/wpc_prob_winter_precip/MapServer/${n}/query?where=1%3D1&outFields=dn,outlook,valid_time,start_time,end_time&maxAllowableOffset=0.03&geometryPrecision=2&f=geojson`), ok); if (!ok()) return; if (!d.features) throw 0;
            group?.remove(); const lv = f => /high/i.test(f.properties.outlook) ? 2 : /mod/i.test(f.properties.outlook) ? 1 : 0;
            group = L.geoJSON(d.features.sort((a, b) => lv(a) - lv(b)), { pane: 'data', renderer: L.svg({ pane: 'data', padding: .3 }), interactive: false, style: f => ({ color: C[lv(f)], weight: 1, fillColor: C[lv(f)], fillOpacity: .5 }) }).addTo(m);
            const p = d.features[0]?.properties, at = x => t(Date.parse(x.replace(' ', 'T') + 'Z')); say.textContent = p ? `${at(p.start_time)} to ${at(p.end_time)}` : 'No area has a 10% chance or more.';
          } catch { delete kept[n]; if (ok()) group?.remove(); }
        };
        const click = e => { const b = e.target.closest('[data-ahead],[data-least]'); if (!b) return; if (b.dataset.ahead) day = +b.dataset.ahead; else size = +b.dataset.least; draw(true); };
        card.addEventListener('click', click); draw();
        return { moved: draw, stop() { turn = -1; group?.remove(); card.removeEventListener('click', click); } };
      },

      // --- NASA's daily picture
      sat() {
        cite('Satellite: <a href="https://www.earthdata.nasa.gov/engage/open-data-services-software-policies">NASA GIBS</a>');
        const iso = k => new Date(Date.now() - k * 864e5).toISOString().slice(0, 10); let tiles;
        const draw = k => { tiles?.remove(); tiles = L.tileLayer(`https://gibs.earthdata.nasa.gov/wmts/epsg3857/best/VIIRS_NOAA20_CorrectedReflectance_TrueColor/default/${iso(k)}/GoogleMapsCompatible_Level9/{z}/{y}/{x}.jpg`, { pane: 'data', maxNativeZoom: 9 }).addTo(m); card.querySelectorAll('[data-ago]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.ago === k)); };
        card.innerHTML = `<div class="mdays">${[5, 4, 3, 2, 1].map(k => `<button data-ago="${k}">${k === 1 ? 'Yesterday' : dayName(Date.parse(iso(k) + 'T12:00'))}</button>`).join('')}</div><p class="ms">One picture a day, around 1:30 PM. On a clear day, snow on the ground shows white. On a cloudy day the clouds hide it.</p>`;
        const click = e => { const b = e.target.closest('[data-ago]'); if (b) draw(+b.dataset.ago); }; card.addEventListener('click', click); draw(1);
        // How high the sun gets at noon in the middle of the map. The picture needs daylight.
        const light = () => { const sun = -23.4 * Math.cos((Date.now() / 864e5 + 10) % 365.25 / 365.25 * 2 * Math.PI); cover(90 - Math.abs(spot()[0] - sun) < 4 ? 'Too little daylight for a picture here at this time of year.' : ''); };
        light(); return { moved: light, stop() { tiles?.remove(); card.removeEventListener('click', click); } };
      },

      // --- The modeled snowpack at any point where place() allows it. The Snowpack tab does the work.
      pit() {
        // The same places as place() in pit/places.mjs
        const canPit = ({ lat: a, lng: o }) => a > 31 && a <= 49 && o > -126 && o < -102 || a > 49 && a <= 60 && o > -141 && o < -112 || a > 50 && a < 72 && o > -170 && o < -141 || a > 43.7 && a < 48.2 && o > 5.2 && o < 16.3 && (a > 45.3 || o < 8.2) && (a > 45.8 || o < 12.6) || a > 48.7 && a < 49.5 && o > 18.6 && o < 20.8 || a > 42.1 && a < 43.2 && o > -1.6 && o < 3 || a > 58 && a < 71.5 && o > 4.5 && o < 31.5 || a < -30 && a > -56 && o > -74 && o < -68 || a < -35 && a > -38.5 && o > 146 && o < 149.5 || a < -38 && a > -47.5 && o > 166 && o < 179;
        const say = () => { card.innerHTML = `<p><b>${m.getZoom() < 10 ? 'Zoom in, then tap a slope.' : 'Tap a slope.'}</b> A snow model builds the layers since the start of winter for all 8 aspects.</p><p class="ms">This is a test of a computer estimate, not a real pit. Never use it to judge whether a slope is safe.</p>`; };
        say(); return { moved: say, tap: ll => { ll = ll.wrap(); return canPit(ll) ? `<b>Modeled snowpack</b><br>${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)}<a href="pit/#${ll.lat.toFixed(4)},${ll.lng.toFixed(4)}">Build it ›</a>` : 'This works only in the western US, western Canada, Alaska, Scandinavia, the Alps, the Pyrenees, the Tatras, New Zealand, Australia and the southern Andes, the places where we tested it on real pits.'; } };
      },

      // --- Which way each slope faces, anywhere in the world
      aspect() {
        cite('Aspect: <a href="https://mapterhorn.com/attribution">Mapterhorn, open data of many countries</a>');
        let tiles, S, T, off = false, from, named = '';
        const say = () => { if (S) card.innerHTML = m.getZoom() < S.NEAR ? '<p><b>Zoom in to a mountain</b> to see which way its slopes face.</p>' : `${named ? `<p>Showing <b>${E(named)}</b>. Drag the map to look elsewhere.</p>` : ''}<div class="mkey aspect">${S.SIDES.map(([k, n, c]) => `<span><i style="background:${c};opacity:.6"></i>${n}</span>`).join("")}</div><p class="ms">Colors show only the way a slope faces, not how steep or safe it is. No color means the map can't tell, not that the ground is gentle. Read the avalanche forecast before you go.</p>`; };
        // Leaflet finishes a zoom it has started even after setView(), so this waits for it.
        const still = () => m._animatingZoom ? new Promise(ok => m.once('zoomend', () => setTimeout(ok))) : 0;
        Promise.all([import('./pit/shade.mjs?v=2'), import('./pit/terrain.mjs')]).then(async x => { await still(); return x; }).then(([s, t]) => { if (off) return; S = s; T = t;
          // Zoomed out there is nothing to see, so it goes to the nearest place, a starred one first, and back again when another layer is picked.
          if (m.getZoom() < s.NEAR) { const c = m.getCenter(), far = r => Math.hypot(r.lat - c.lat, (r.lon - c.lng) * Math.cos(c.lat * Math.PI / 180)), mine = all.filter(r => own.has(r.id)), to = o.at ?? (mine.length ? mine : all).reduce((a, b) => !a || far(b) < far(a) ? b : a, null); if (to) { from = [c, m.getZoom()]; named = to.name; m.setView([to.lat, to.lon], 13, { animate: false }); } }
          tiles = s.aspects(L, { pane: 'data' }).addTo(m); tiles.on('tileerror', () => cover('Some of the map of the ground did not load.')); say(); }, () => { card.innerHTML = '<p>This layer could not be loaded.</p>'; });
        return { moved: say, stop() { off = true; tiles?.remove(); if (from && m.getZoom() >= S.NEAR) m.setView(...from, { animate: false }); }, tap: ll => {
          ll = ll.wrap(); if (!T || m.getZoom() < S.NEAR) return 'Zoom in, then tap a slope.'; const id = 'a' + Date.now(), at = `${ll.lat.toFixed(4)}, ${ll.lng.toFixed(4)}`;
          T.point(ll.lat, ll.lng).then(g => { const e = document.getElementById(id); if (e) e.innerHTML = `<b>${g.slope < S.FLAT ? 'Too flat on the map to say' : `Faces ${S.SIDES[Math.round(g.aspect / 45) % 8][1].toLowerCase()}`}</b><br>${o.metric ? `${Math.round(g.elev)} m` : `${(Math.round(g.elev * 3.28084 / 10) * 10).toLocaleString('en-US')} ft`}<br>${at}`; }, () => { const e = document.getElementById(id); if (e) e.textContent = 'The map of the ground did not load.'; });
          return `<span id="${id}">Reading the ground.<br>${at}</span>`; } };
      },

      // --- Lifts and runs from OpenStreetMap, over the mountain itself. trail-map.mjs draws them on the ski area pages too.
      runs() {
        cite('Runs and lifts: <a href="https://openskimap.org">OpenSkiMap</a>, <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a>. Ground: <a href="https://mapterhorn.com/attribution">Mapterhorn</a>');
        let M, t, ground, off = false, from, turn = 0; const ft = v => o.metric ? `${Math.round(v * .3048 / 10) * 10} m` : `${(Math.round(v / 10) * 10).toLocaleString('en-US')} ft`;
        const draw = async () => {
          if (!t) return; const mine = ++turn, b = m.getBounds().pad(.3), c = m.getCenter();
          if (m.getZoom() < 11) { card.innerHTML = '<p>Zoom in on a ski area to see its lifts and runs.</p>'; return cover(); }
          const near = all.filter(r => b.contains([r.lat, r.lon])).sort((x, y) => Math.hypot(x.lat - c.lat, x.lon - c.lng) - Math.hypot(y.lat - c.lat, y.lon - c.lng)).slice(0, 8);
          const got = await Promise.allSettled(near.map(async r => { if (await M.has(r.id)) await t.add(r.id); })); if (off || mine !== turn) return;
          cover(got.some(x => x.status === 'rejected') ? 'Some runs could not be loaded. Move the map to try again.' : '');
          card.innerHTML = near.length ? M.key(t.runs) + '<p class="ms">Tap a run or lift. Volunteers draw these, so some are missing or out of date, and it does not show what is open today.</p>' : '<p>None of our ski areas are on this part of the map.</p>';
        };
        const still = () => m._animatingZoom ? new Promise(ok => m.once('zoomend', () => setTimeout(ok))) : 0;
        import('./trail-map.mjs?v=2').then(async x => { await still(); return x; }).then(async x => {
          if (off) return; M = x; M.style(); if (m.getZoom() < 11) { const c = m.getCenter(), far = r => Math.hypot(r.lat - c.lat, (r.lon - c.lng) * Math.cos(c.lat * Math.PI / 180)), mine = all.filter(r => own.has(r.id)), to = o.at ?? (mine.length ? mine : all).reduce((a, b) => !a || far(b) < far(a) ? b : a, null); if (to) { from = [c, m.getZoom()]; m.setView([to.lat, to.lon], 13, { animate: false }); } }
          const { grounds } = await import('./pit/shade.mjs?v=2'); if (off) return; ground = grounds(L, { pane: 'data', maxZoom: 18 }, (at, px, n) => M.relief(at, px, n, { dark: dark(), metric: o.metric })).addTo(m); ground.on('tileerror', () => cover('Some of the map of the ground did not load.'));
          t = M.trails(L, m, { ft, dark }); draw();
        }).catch(() => { if (!off) card.innerHTML = '<p>This layer could not be loaded.</p>'; });
        return { moved: draw, stop() { off = true; t?.remove(); ground?.remove(); if (from && m.getZoom() >= 11) m.setView(...from, { animate: false }); } };
      },
    };

    let now = {}, moving = 0;
    async function set(id) {
      now.stop?.(); now = {}; card.style.minHeight = ''; wipe(); m.closePopup(); layer = id; cover(); const mine = ++asked, first = view = look();
      pick.querySelectorAll('button').forEach(b => { const on = b.dataset.layer === id; b.setAttribute('aria-pressed', on); });
      box.dataset.on = id; spots.clearLayers(); if (id !== 'snow') places(); under();
      const got = await RUN[id](() => !gone && mine === asked); // a layer that answers late leaves the card alone
      if (gone || mine !== asked) got?.stop?.(); else { now = got || {}; if (view !== first) now.moved?.(); } // the map can change size while a layer loads
      o.changed?.(id);
    }
    // Drawing the pins again would close a popup that one of them holds, so that waits until it is closed
    const pins = () => { if (m._popup?._source && m._popup.isOpen()) return; layer === 'snow' ? now.moved?.() : places(); };
    const start = LAYERS.some(l => l[0] === o.layer) ? o.layer : 'radar';
    if (o.view) m.setView(...o.view); else if (o.at) m.setView([o.at.lat, o.at.lon], 8); else if (o.home?.length) m.fitBounds(o.home, { padding: [40, 40], maxZoom: 9 }); else m.fitBounds(WIDE[o.wide] || WEST);
    m.on('moveend', () => { clearTimeout(moving); moving = setTimeout(() => { if (gone) return; view = look(); under(); if (layer !== 'snow') now.moved?.(); pins(); }, 180); });
    m.on('popupclose', () => setTimeout(() => { if (!gone) pins(); }));
    m.on('click', e => { const say = now.tap?.(e.latlng); if (say) note = L.popup(UNDER).setLatLng(e.latlng).setContent(say).openOn(m); });
    pick.onclick = e => { const b = e.target.closest('[data-layer]'); if (b && b.dataset.layer !== layer) set(b.dataset.layer); };
    card.addEventListener('click', e => { if (e.target.closest('[data-reload]')) set(layer); });
    const ro = new ResizeObserver(() => m.invalidateSize({ animate: false })); ro.observe(el);
    set(start);
    return { map: m, view: () => [m.getCenter(), m.getZoom()], west: () => m.fitBounds(WIDE[o.wide] || WEST), close() { gone = true; now.stop?.(); ro.disconnect(); m.remove(); box.innerHTML = ''; } };
  }
  window.StormMaps = { open };
})();
