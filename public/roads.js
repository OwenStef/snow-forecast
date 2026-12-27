// California chain controls near a ski area, from Caltrans' free public files (cwwp2.dot.ca.gov). The state renews them every
// minute and lets any page read them, so the phone asks the state itself: a copy from our own refresh could be 3 hours old.
// Plain functions, shared by the page and the tests. The safety rules:
//   - It never says a road is open. R-0 only means that this list has no chain controls there. On December 27, 2026 Caltrans' text
//     road page still required chains on US-50 and SR-267 while this list had R-0, so R-0 always comes with "confirm".
// QuickMap, the state's official map, had the same 133 posted checkpoints as these files that day. It was also current for district 6,
// whose file here is not. It does not let other pages read it, so the page links to it.
//   - The state's code, words and times are shown unchanged. What cannot be read is never counted as R-0.
//   - A file that is old, that the state has stopped changing, or that did not load shows no status at all.
(() => {
const TZ = 'America/Los_Angeles', MIN = 6e4, DAY = 864e5;
const RENEW = 5 * MIN, KEPT = 30 * MIN, OLD = 120 * MIN, STUCK = 45 * DAY; // ask again, drop our copy, drop their file, drop a list nobody changes
const QUICKMAP = 'https://quickmap.dot.ca.gov/', X3 = 'https://x.com/CaltransDist3', CALTRANS = 'https://roads.dot.ca.gov/', NEVADA = 'https://nvroads.com/';
const address = d => `https://cwwp2.dot.ca.gov/data/d${d}/cc/ccStatusD${String(d).padStart(2, '0')}.json`;

// The roads people drive to each ski area: Caltrans district, road, first and last mile of it, and those miles in words.
// The miles are the state's own `milepost`. Where it gives none, the whole road in that district counts.
const I80 = [3, 'I-80', 127, 193, 'Applegate to Boca'], I80NV = [3, 'I-80', 127, 211, 'Applegate to Nevada'], OLD40 = [3, 'I-40', null, null, 'the old highway over Donner Summit, which the state lists as I-40'];
const US50 = [3, 'US-50', 48, 99, 'Placerville to Meyers'], TRUCKEE89 = [3, 'SR-89', 67, 82, 'Truckee to Tahoe City'], N267 = [3, 'SR-267', 0, 11, 'Truckee to Kings Beach'], N28 = [3, 'SR-28', 0, 11, 'Tahoe City to Nevada'];
const US395 = [9, 'US-395', 219, 300, 'Bishop to Conway Summit'], SR18 = [8, 'SR-18', 3, 49, 'San Bernardino to Big Bear'], SR330 = [8, 'SR-330', 0, 16, 'Highland to Running Springs'];
const PLACES = {
  'palisades-tahoe': [I80, TRUCKEE89], 'alpine-meadows': [I80, TRUCKEE89], northstar: [I80, N267], homewood: [I80, [3, 'SR-89', 44, 82, 'Truckee to Emerald Bay']],
  'sugar-bowl': [I80, OLD40], 'donner-ski-ranch': [I80, OLD40], boreal: [I80], 'soda-springs': [I80], 'royal-gorge': [I80], 'tahoe-donner': [I80], truckee: [I80],
  'mt-rose': [I80NV, N267, N28], 'diamond-peak': [I80NV, N267, N28], heavenly: [US50], 'sierra-at-tahoe': [US50],
  kirkwood: [[10, 'SR-88', 45, 120, 'Jackson to Nevada'], [3, 'SR-89', 31, 38, 'Luther Pass to Meyers']],
  'mammoth-mountain': [US395, [9, 'SR-203', 2, 10, 'US-395 to Mammoth Mountain']], 'june-mountain': [US395, [9, 'SR-158', 0, 5.5, 'June Lake Loop']],
  'bear-valley': [[10, 'SR-4', 120, 159.6, 'Murphys to Bear Valley'], [10, 'SR-207', 0, 2, 'Mount Reba Road']], 'dodge-ridge': [[10, 'SR-108', 18, 50, 'Sonora to Strawberry']],
  'china-peak': [[6, 'SR-168', null, null, 'Prather to China Peak']], 'mt-shasta-ski-park': [[2, 'I-5', 711, 751, 'Dunsmuir to Weed'], [2, 'SR-89', 233, 243, 'Mount Shasta to McCloud']],
  'big-bear-mountain': [SR18, SR330, [8, 'SR-38', 9, 57, 'Yucaipa to Big Bear']], 'snow-valley': [SR18, SR330],
  'mountain-high': [[8, 'SR-2', 66, 74, 'Wrightwood'], [8, 'SR-138', 62, 78, 'Llano to Phelan']],
};
const NV = ['mt-rose', 'diamond-peak', 'heavenly', 'kirkwood']; // the drive there can be partly in Nevada
const covers = id => Object.hasOwn(PLACES, id), files = id => covers(id) ? [...new Set(PLACES[id].map(x => x[0]))] : [];

const E = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt()};`);
const wall = now => Date.parse(new Date(now).toLocaleString('sv-SE', { timeZone: TZ }).replace(' ', 'T') + 'Z'); // California's clock, as if it were UTC
const time = (d, t) => { const v = Date.parse(`${d}T${t}Z`); return Number.isFinite(v) ? v : null; };
const say = (v, now) => new Date(v).toLocaleString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric', ...wall(now) - v > 300 * DAY ? { year: 'numeric' } : { hour: 'numeric', minute: '2-digit' } });
const clock = v => new Date(v).toLocaleTimeString('en-US', { timeZone: 'UTC', hour: 'numeric', minute: '2-digit' });

// Notices for trucks only. Everything else that is not on this list and not a chain control or a closure becomes `other`.
const TRUCKS = ['TS', 'TH', 'TTA', 'TTS', 'TTSD', 'MIN', 'MAX', 'R-1M', 'R-1 MODIFIED'], RANK = ['trucks', 'none', 'other', 'R-1', 'R-2', 'R-3', 'closed'];
const kind = (status, words, on) => {
  const s = String(status ?? '').trim().toUpperCase();
  return on !== 'true' ? 'other' : s === 'R-0' ? /no chain controls/i.test(words) ? 'none' : 'other' : /^R-[123]$/.test(s) ? s : ['RC', 'ROAD CLOSED'].includes(s) ? 'closed' : TRUCKS.includes(s) ? 'trucks' : 'other';
};
// The state's file as a list of checkpoints. made = when the state wrote it. Throws when it is not such a file.
function read(json) {
  const list = json.data.map(({ cc }) => {
    const l = cc.location, s = cc.statusData, at = s.statusTimestamp ?? {}, words = String(s.statusDescription ?? '').trim();
    return { road: l.route, mile: /^[\d.]+$/.test(l.milepost) ? +l.milepost : null, lat: +l.latitude, lon: +l.longitude, to: /^(north|south|east|west)$/i.test(l.direction) ? l.direction.toLowerCase() + 'bound' : '',
      name: String(l.locationName ?? '').replace(/\s*_[ _].*$/, '').replace(/\s+/g, ' ').trim(), code: String(s.status ?? '').trim(), words, kind: kind(s.status, words, cc.inService),
      at: time(at.statusDate, at.statusTime), made: time(cc.recordTimestamp?.recordDate, cc.recordTimestamp?.recordTime) };
  });
  if (!list.length) throw Error('no checkpoints');
  const top = k => list.reduce((m, x) => x[k] > (m ?? -Infinity) ? x[k] : m, null);
  return { list, made: top('made'), changed: top('at') };
}
// Checkpoints without a mile still count when something is posted there and they are close.
const near = (x, r) => Math.hypot(x.lat - r.lat, (x.lon - r.lon) * Math.cos(r.lat * Math.PI / 180)) * 69 < 25;

// What to say about each road to ski area r. got[district] = { file, at } or { bad: true }, or nothing while it loads.
// no = why there is no status: loading, bad, old, stuck or none (the state lists no checkpoint there).
function look(r, got, now = Date.now()) {
  return PLACES[r.id].map(([d, road, from, to, where]) => {
    const g = got[d], out = { d, road, where, points: [], worst: null, no: null, file: g?.file, at: g?.at };
    if (!g) return { ...out, no: 'loading' };
    if (!g.file || now - g.at > KEPT) return { ...out, no: 'bad' };
    if (g.file.made != null && wall(now) - g.file.made > OLD) return { ...out, no: 'old' };
    if (g.file.changed == null || wall(now) - g.file.changed > STUCK) return { ...out, no: 'stuck' };
    const all = g.file.list.filter(x => x.road === road && (from == null || (x.mile == null ? !['none', 'trucks'].includes(x.kind) && near(x, r) : x.mile >= from && x.mile <= to)));
    // One checkpoint can have several signs. The strictest is shown, and signs for trucks only are left out.
    const best = new Map();
    for (const x of all) { if (x.kind === 'trucks') continue; const k = x.name + x.to, o = best.get(k), up = RANK.indexOf(x.kind) - RANK.indexOf(o?.kind); if (!o || up > 0 || up === 0 && x.at > o.at) best.set(k, x); }
    out.points = [...best.values()].sort((a, b) => a.mile - b.mile);
    out.worst = out.points.reduce((m, x) => RANK.indexOf(x.kind) > RANK.indexOf(m?.kind) ? x : m, null);
    return out.worst ? out : { ...out, no: 'none' };
  });
}
const NO = { loading: 'loading', bad: 'could not be loaded', old: 'the state’s list is old', stuck: 'not in this list, check QuickMap', none: 'nothing listed, check Caltrans' };
// What a code asks for, in the short words of Caltrans' road page. The full definition is always one tap away, in the state's words.
const PLAIN = { 'R-0': 'no controls listed', 'R-1': 'chains or snow tires', 'R-2': 'chains, or 4WD with snow tires', 'R-3': 'chains on every vehicle' };
const SHORT = { none: `${PLAIN['R-0']} (R-0)`, other: 'another notice, check Caltrans' };
// The one-line answer. A closure names its place, because it can be past the ski area.
function answer(r, got, now = Date.now()) {
  const L = look(r, got, now), all = k => L.every(x => x.no === k);
  if (all('loading')) return 'Asking Caltrans';
  if (all('bad')) return 'Could not be loaded. Check Caltrans';
  return L.map(x => `${title(x)}: ${x.no ? NO[x.no] : x.worst.kind === 'closed' ? `closed at ${x.worst.name}` : SHORT[x.worst.kind] ?? `${PLAIN[x.worst.kind]} (${x.worst.code})`}`).join('. ') + (L.some(x => x.worst?.kind === 'none') ? '. Confirm with Caltrans' : '');
}
const title = x => x.road === 'I-40' ? 'Donner Pass Road' : x.road;
const go = (u, t) => `<a href="${u}">${t}</a>`;
function point(x, now) {
  return `<div class="cc"><span><b>${E(x.name || 'Unnamed checkpoint')}</b><span class="s">${[x.to, x.at == null ? 'the state gives no time' : `since ${say(x.at, now)}`].filter(Boolean).join(', ')}</span></span><span class="av">${x.kind === 'other' ? 'See Caltrans' : E(x.code === 'RC' ? 'Closed (RC)' : x.code)}</span></div>`;
}
function panel(r, got, now = Date.now()) {
  const L = look(r, got, now), shown = L.filter(x => !x.no), at = Math.min(...shown.map(x => x.at)), made = shown.map(x => x.file.made), first = Math.min(...made);
  const why = x => ({ loading: 'Asking Caltrans.', bad: 'The state’s list could not be loaded, so no status is shown.', none: 'The state lists no checkpoint here now. That does not mean there are no controls.',
    old: `The state’s list was last written ${say(x.file?.made, now)}. That is too old to show.`, stuck: `Nothing in the state’s list for this area has changed since ${x.file?.changed == null ? 'an unknown date' : say(x.file.changed, now)}, so it is not shown. ${go(QUICKMAP, 'See QuickMap')}, the state’s live map, for this road.` })[x.no];
  // Closures and what could not be read stand in the open. The rest folds away by code.
  const loud = p => ['closed', 'other'].includes(p.kind), fold = (x, k) => { const l = x.points.filter(p => p.kind === k); return l.length ? `<details><summary>${l.length} ${title(x)} checkpoint${l.length > 1 ? 's' : ''} at ${k === 'none' ? 'R-0' : k}<span class="s">: ${PLAIN[k === 'none' ? 'R-0' : k]}</span></summary>${l.map(p => point(p, now)).join('')}</details>` : ''; };
  const body = x => {
    if (x.no) return `<p>${why(x)}</p>`;
    const on = x.points.filter(p => p.kind !== 'none'), off = x.points.filter(p => p.kind === 'none'), words = [...new Map([...on, ...off].filter(p => p.kind !== 'other' && p.words).map(p => [p.code + p.words, p])).values()].filter(p => p.kind !== 'none' || !on.length);
    return `${on.length ? `<p>Posted at ${on.length} of ${x.points.length} checkpoints.</p>` : ''}${words.map(p => `<p><b>${E(p.code)}${PLAIN[p.code] ? `, ${PLAIN[p.code]}` : ''}.</b> The state says: “${E(p.words)}”</p>`).join('')}${on.some(p => p.kind === 'other') ? '<p>“See Caltrans” means the state posted something else there, or its entry could not be read.</p>' : ''}${on.filter(loud).map(p => point(p, now)).join('')}${['R-3', 'R-2', 'R-1', 'none'].map(k => fold(x, k)).join('')}`;
  };
  return `<h2>Chain controls</h2>${shown.length ? `<p class="s">Checked at ${clock(wall(at))}. ${made.some(m => m == null) ? 'The state’s list gives no time of its own.' : `The state wrote its list at ${clock(first)}.`} California time.</p>` : ''}
 <p><b>This covers chain controls only.</b> It can miss crashes, slides and other closures, and R-0 does not mean a road is open or clear. Check ${go(QUICKMAP, 'QuickMap')}, the state’s official live map, or call <a href="tel:+18004277623">800-427-7623</a> before you drive.</p>
 <p>This list comes from the state files behind QuickMap. Caltrans’ text road page can differ for hours. When they do, go by the stricter one, and by the signs on the road.${files(r.id).includes(3) ? ` The state’s Tahoe crews also post on ${go(X3, 'X')}.` : ''}</p>
 ${L.map(x => `<section class="item"><h3>${title(x)}<span class="s"> ${E(x.where)}</span></h3>${body(x)}<p class="lk">${x.road === 'I-40' ? go(CALTRANS, 'Caltrans road conditions') : go(`${CALTRANS}?roadnumber=${x.road.split('-')[1]}`, `${x.road} at Caltrans`)}</p></section>`).join('')}
 ${NV.includes(r.id) ? `<p>Roads in Nevada are not in this list. Check ${go(NEVADA, 'Nevada roads')}.</p>` : ''}<p class="s">Codes, quoted words and times are the state’s own, from Caltrans. Notices for trucks only are left out.</p>`;
}

// (Caltrans' page for I-40 is about the desert, so Donner Pass Road links to the page where you pick a road.)

// Asks the state for the files a ski area needs, at most every 5 minutes. True when something changed.
const GOT = {}, BUSY = {};
async function ask(id, now = Date.now()) {
  const due = files(id).filter(d => !BUSY[d] && !(now - (GOT[d]?.tried ?? 0) < RENEW));
  await Promise.all(due.map(d => BUSY[d] = fetch(address(d), { cache: 'no-store', signal: AbortSignal.timeout(2e4) }).then(r => { if (!r.ok) throw Error(r.status); return r.json(); })
    .then(j => { GOT[d] = { file: read(j), at: Date.now(), tried: Date.now() }; }).catch(() => { GOT[d] = { ...GOT[d], tried: Date.now() }; }).finally(() => { delete BUSY[d]; })));
  return due.length > 0;
}
globalThis.Roads = { PLACES, GOT, address, covers, files, read, look, answer, panel, ask };
})();
