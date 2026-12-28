// Draws a route in a real browser and runs the snow model along it, on made-up weather and a made-up mountain. Needs Playwright, and is skipped without it.
import test, { after, before } from 'node:test'; import assert from 'node:assert/strict';
import { createServer } from 'node:http'; import { createRequire } from 'node:module'; import { crc32, deflateSync } from 'node:zlib'; import { readFile } from 'node:fs/promises';
let playwright; try { playwright = createRequire(import.meta.url)('playwright'); } catch {}
const skip = playwright ? false : 'Playwright is not installed', TYPE = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', png: 'image/png', wasm: 'application/wasm', json: 'application/json' };
const TOP = -105.88, LAT = 39.68, NOW = Date.UTC(2026, 9, 25, 18), HOUR = 36e5;
// A ridge running north to south: the west side faces west and the east side east, 25 degrees each.
const rise = lon => 3500 - Math.abs(lon - TOP) * 111200 * Math.cos(LAT * Math.PI / 180) * Math.tan(25 * Math.PI / 180);
const tiles = new Map(), tile = x => {
  if (tiles.has(x)) return tiles.get(x);
  const row = Buffer.alloc(1 + 512 * 3); for (let i = 0; i < 512; i++) { const v = rise((x * 512 + i + .5) / (512 * 2 ** 13) * 360 - 180) + 32768; row[1 + i * 3] = v >> 8; row[2 + i * 3] = v & 255; row[3 + i * 3] = Math.floor(v % 1 * 256); }
  const part = (t, d) => { const b = Buffer.concat([Buffer.from(t), d]), o = Buffer.alloc(b.length + 8); o.writeUInt32BE(d.length); b.copy(o, 4); o.writeUInt32BE(crc32(b), b.length + 4); return o; }, head = Buffer.alloc(13); head.writeUInt32BE(512); head.writeUInt32BE(512, 4); head[8] = 8; head[9] = 2;
  const png = Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), part('IHDR', head), part('IDAT', deflateSync(Buffer.concat(Array(512).fill(row)))), part('IEND', Buffer.alloc(0))]); tiles.set(x, png); return png;
};
function weather(u) {
  const q = u.searchParams, a = Date.parse(q.get('start_date')), n = (Date.parse(q.get('end_date')) - a) / HOUR + 24, on = f => Array.from({ length: n }, (_, i) => f(i)), wet = i => (i / 24 | 0) % 6 === 2, sun = i => Math.max(0, Math.sin((i % 24 - 13) / 11 * Math.PI));
  return { elevation: 3100, hourly: { time: on(i => a / 1000 + i * 3600), temperature_2m: on(i => -9 + 5 * sun(i)), dew_point_2m: on(i => wet(i) ? -9.5 : -18), precipitation: on(i => wet(i) ? 1.2 : 0), snowfall_water_equivalent: on(i => wet(i) ? 1.2 : 0), shortwave_radiation: on(i => (wet(i) ? 90 : 450) * sun(i)), cloud_cover: on(i => wet(i) ? 100 : 5), wind_speed_10m: on(() => 3), wind_direction_10m: on(() => 270) } };
}
let server, browser, base;
before(async () => {
  if (skip) return;
  server = createServer(async (q, s) => { const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'); try { const b = await readFile(new URL('public' + path, import.meta.url)); s.writeHead(200, { 'Content-Type': TYPE[path.split('.').pop()] ?? 'text/plain' }).end(b); } catch { s.writeHead(404).end(); } }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r)); base = `http://127.0.0.1:${server.address().port}/pit/`; browser = await playwright.chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });
export async function open(path, { width = 390, asked = [], fail = false } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, locale: 'en-US', timezoneId: 'America/Denver', serviceWorkers: 'block' });
  await context.route(u => u.hostname !== '127.0.0.1', r => {
    const u = new URL(r.request().url()), headers = { 'access-control-allow-origin': '*' }; asked.push(u.hostname);
    if (u.hostname === 'tiles.mapterhorn.com') return r.fulfill({ headers, contentType: 'image/png', body: tile(+u.pathname.split('/').at(-2)) });
    if (u.pathname.endsWith('/elevation')) return r.fulfill({ headers, json: { elevation: [3400, 3345, 3455, 3400, 3400] } }); if (u.hostname === 'api.open-meteo.com') return fail ? r.fulfill({ status: 429, headers, json: { error: true, reason: 'Daily API request limit exceeded.' } }) : r.fulfill({ headers, json: weather(u) }); return r.abort();
  });
  const page = await context.newPage(), errors = []; page.on('pageerror', e => errors.push(e.message)); await page.clock.setFixedTime(NOW); await page.goto(base + path); return { page, context, errors, asked };
}
const gpx = (...lons) => ({ name: 'line.gpx', mimeType: 'application/gpx+xml', buffer: Buffer.from(`<gpx><trk><trkseg>${lons.map(o => `<trkpt lat="${LAT}" lon="${o}"/>`).join('')}</trkseg></trk></gpx>`) });

const list = page => page.locator('.part').allTextContents();
test('the site picks points, people change them, and the snow is modeled there, saved, and opened again without weather', { skip, timeout: 180000 }, async () => {
  const { page, context, errors, asked } = await open('route.html#39.68,-105.88'); await page.waitForSelector('#map .leaflet-tile-pane', { state: 'attached' });
  await page.mouse.click(100, 500); await page.mouse.click(200, 540); assert.match(await page.textContent('#facts'), /so far/); await page.click('#undo'); await page.click('#undo'); assert.ok(await page.isHidden('#build'));
  await page.setInputFiles('#gpx', gpx(TOP - .006, TOP, TOP + .006)); await page.click('#build'); await page.waitForSelector('.part');
  let words = await list(page); assert.ok(words.some(w => /West/.test(w)) && words.some(w => /East/.test(w)), words.join()); assert.ok(words.every(w => /crosses steep ground|above your line/.test(w)), words.join()); assert.ok(!asked.includes('api.open-meteo.com'), 'no weather before the points are agreed');
  const n = words.length; await page.locator('.part').first().click(); await page.click('[data-drop]'); await page.waitForFunction(n => document.querySelectorAll('.part').length === n - 1, n);
  while ((await list(page)).length > 2) { const k = (await list(page)).length; await page.locator('.part').first().click(); await page.locator('[data-drop]').first().click(); await page.waitForFunction(k => document.querySelectorAll('.part').length === k - 1, k); }
  await page.click('#model'); await page.waitForSelector('#save button', { timeout: 150000 }); words = await list(page); assert.ok(words.every(w => /of snow\./.test(w)), words.join());
  const had = words.length, box = await page.locator('#map').boundingBox(); await page.locator('#map').click({ position: { x: box.width / 2, y: box.height / 2 + 60 } }); await page.waitForFunction(() => /You put this point here/.test(document.querySelector('.parts').textContent)); assert.match(await page.textContent('#model'), /the new point/); assert.ok(!await page.$('#save'));
  await page.click('#model'); await page.waitForSelector('#save button', { timeout: 150000 }); words = await list(page); assert.equal(words.length, had + 1);
  assert.equal(asked.filter(h => h === 'api.open-meteo.com').length, 1, 'one request for weather, whatever the number of points');
  await page.locator('.part').first().click(); assert.ok((await page.locator('.parts div').first().innerHTML()).length > 50);
  assert.match(await page.textContent('.caution'), /does not say whether a route is safe/); assert.doesNotMatch(await page.textContent('#out'), /\bsafe\b|low danger|good to go/i);
  await page.fill('#save input', 'Ridge lap'); await page.click('#save button'); await page.waitForFunction(() => /this device only/.test(document.querySelector('#save').textContent)); const url = page.url(); assert.match(url, /#saved\/[a-z0-9]+$/);
  const before = asked.length, again = await context.newPage(); await again.clock.setFixedTime(NOW); await again.goto(url); await again.waitForSelector('.part'); assert.deepEqual(await list(again), words); assert.equal(await again.inputValue('#save input'), 'Ridge lap'); assert.ok(!asked.slice(before).includes('api.open-meteo.com'));
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)); assert.deepEqual(errors, []); await context.close();
});
test('a file that is too long, elsewhere or empty is refused, and a failed run says why', { skip, timeout: 60000 }, async () => {
  const { page, context, errors } = await open('route.html', { fail: true }), facts = () => page.textContent('#facts'), put = async (f, w) => { await page.setInputFiles('#gpx', f); await page.waitForFunction(w => new RegExp(w).test(document.querySelector('#facts').textContent), w); };
  await put(gpx(TOP, TOP + .5), 'The most this can do'); await put(gpx(7, 7.01), 'leaves the western US'); await put(gpx(), 'no track'); await put(gpx(TOP - .004, TOP + .004), 'so far'); assert.match(await facts(), /mi/);
  await page.click('#build'); await page.click('#model'); await page.waitForFunction(() => /could not be modeled.*limit/.test(document.querySelector('#step').textContent)); assert.ok(await page.isEnabled('#model')); assert.deepEqual(errors, []); await context.close();
});
test('a report is saved from the Snowpack tab, listed there, opened again without the model, and deleted in two taps', { skip, timeout: 120000 }, async () => {
  const { page, context, errors, asked } = await open('#39.6800,-105.8800'); await page.waitForSelector('#save input', { timeout: 90000 }); await page.click('[data-side=S]'); const was = await page.textContent('#one h2');
  await page.fill('#save input', '<b>Test slope'); await page.click('#save button'); await page.waitForFunction(() => /this device only/.test(document.querySelector('#save').textContent));
  await page.click('.add summary'); await page.fill('[name=note]', 'Hollow'); await page.click('.add .go'); await page.waitForSelector('.mine');
  await page.click('#back a'); await page.waitForSelector('#saved li'); const n = asked.filter(h => /open-meteo/.test(h)).length; await page.click('#saved li a'); await page.waitForSelector('.mine'); assert.equal(await page.textContent('#one h2'), was); assert.match(await page.textContent('.mine'), /Hollow/); assert.equal(await page.inputValue('#save input'), '<b>Test slope'); assert.equal(asked.filter(h => /open-meteo/.test(h)).length, n);
  await page.fill('#save input', 'Renamed'); await page.click('#save button'); await page.reload(); await page.waitForSelector('#save input'); assert.equal(await page.inputValue('#save input'), 'Renamed');
  await page.click('#back a'); await page.click('#saved [data-id]'); assert.equal(await page.locator('#saved li').count(), 1); await page.click('#saved [data-id]'); await page.waitForFunction(() => !document.querySelector('#saved li')); assert.deepEqual(errors, []); await context.close();
});
