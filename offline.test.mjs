// The site without signal, in a real browser with its real service worker. Skipped where Playwright is not installed.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { REGIONS } from './engine.mjs';
import { hours, index, measured, region } from './samples.mjs';
import { spotsFile } from './spots.mjs';
let playwright;
try { playwright = createRequire(import.meta.url)('playwright'); } catch {}
const skip = playwright ? false : 'Playwright is not installed';
const TYPE = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png' };
let server, browser, base, mode = 'up', made, mark = '', until;
// Donner Pass is in zone 1, rated 3 until an hour after the test starts.
const danger = () => ({ made: new Date().toISOString(), places: { 'donner-pass': 1 }, zones: { 1: { name: 'Test Zone', center: 'Test Center', id: 'T', level: 3, link: 'https://example.com/', advice: 'Dangerous conditions.', from: new Date(Date.now() - 36e5).toISOString(), until: new Date(until).toISOString(), notice: null } } });
before(async () => {
  if (skip) return;
  server = createServer(async (q, s) => {
    if (mode === 'down') return q.socket.destroy();
    if (mode === 'hang') return; // connected, but nothing arrives
    const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html'), id = path.match(/^\/data\/(.*)\.json$/)?.[1], say = x => s.writeHead(200, { 'Content-Type': 'application/json' }).end(JSON.stringify(x));
    if (id === 'regions') return say(index()); if (id === 'avalanche') return say(danger()); if (id === 'spots') return say(spotsFile(REGIONS));
    if (id?.startsWith('hours-')) return say(hours(id.slice(6))); if (id === 'fell-bc-california') return say(measured('donner-pass'));
    if (id && REGIONS.some(g => g.id === id)) return say(region(id, { made }));
    try { let body = await readFile(new URL('public' + path, import.meta.url)); if (path === '/index.html') body = String(body).replace('</title>', mark + '</title>'); s.writeHead(200, { 'Content-Type': TYPE[path.split('.').pop()] ?? 'text/plain' }).end(body); }
    catch { s.writeHead(404).end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/`; browser = await playwright.chromium.launch();
});
after(async () => { await browser?.close(); server?.closeAllConnections(); server?.close(); });
const run = (name, f) => test(name, { skip }, async () => {
  mode = 'up'; made = undefined; mark = ''; until = Date.now() + 36e5;
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, timezoneId: 'America/Los_Angeles' }), errors = [];
  await context.addInitScript(() => { if (!localStorage.getItem('snow-prefs')) localStorage.setItem('snow-prefs', '{"fav":["alta"],"region":"tahoe"}'); });
  await context.route(u => !u.href.startsWith(base), r => r.abort()); // no test may reach the real internet, least of all one about having no signal
  const page = await context.newPage(); page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(15000);
  page.h1 = text => page.locator('h1', { hasText: text }).waitFor();
  // Waits until the page itself and this file are saved.
  const has = u => page.evaluate(async u => !!await (await caches.open('storm-sense-1')).match(u), u);
  page.kept = async name => { for (const f of ['', `data/${name}.json`]) for (let i = 0; !await has(base + f); i++) { assert.ok(i < 100, f + ' was never saved'); await new Promise(r => setTimeout(r, 100)); } };
  try { await f(page); assert.deepEqual(errors, []); } finally { await context.close(); }
});

run('without signal the last forecast opens, with its age, and favorites work', async p => {
  made = new Date(Date.now() - 5 * 36e5).toISOString(); await p.goto(base); await p.h1('Most at'); await p.kept('hours-utah');
  assert.equal(await p.locator('.sig').count(), 0);
  mode = 'down'; await p.goto(base + '#alta'); await p.reload(); await p.h1('Alta'); assert.match(await p.textContent('.sig'), /This forecast is 5 hours old/);
  await p.locator('[data-row=storm]').waitFor();
  await p.click('nav a[href="#favorites"]'); await p.locator('.row [data-go=alta]').waitFor(); assert.match(await p.textContent('.sig'), /5 hours old/);
  await p.goto(base + '#vail'); await p.h1('Colorado forecast could not be loaded');
  // Signal comes back
  mode = 'up'; made = undefined; await p.goto(base + '#alta'); await p.h1('Alta');
  if (await p.locator('[data-signal]').count()) await p.click('[data-signal]');
  await p.waitForFunction(() => !document.querySelector('.sig'));
});
run('a connection that hangs does not keep you waiting', async p => {
  await p.goto(base); await p.h1('Most at'); await p.kept('hours-tahoe'); mode = 'hang';
  const t = Date.now(); await p.reload({ waitUntil: 'commit' }); await p.h1('Most at'); assert.ok(Date.now() - t < 9000, `took ${Date.now() - t} ms`); assert.equal(await p.locator('.sig').count(), 1);
});
run('an expired avalanche rating is gone without signal, also while the page stays open', async p => {
  await p.goto(base + '#donner-pass'); await p.h1('Donner Pass'); await p.locator('.av.a3').waitFor(); await p.kept('avalanche'); await p.kept('fell-bc-california'); mode = 'down';
  await p.clock.install({ time: new Date() }); await p.reload(); await p.locator('.av.a3').waitFor(); await p.locator('h3', { hasText: 'Test Creek' }).waitFor();
  await p.clock.fastForward(61 * 6e4); await p.locator('.av', { hasText: 'Expired' }).waitFor(); assert.equal(await p.locator('.a3').count(), 0); assert.doesNotMatch(await p.textContent('.avy'), /Considerable|Dangerous conditions/);
  await p.reload(); await p.h1('Donner Pass'); assert.equal(await p.locator('.a3').count(), 0);
});
run('around the minute of expiry a rating is right on every page that shows it, without signal', async p => {
  await p.goto(base + '#donner-pass'); await p.locator('.av.a3').waitFor();
  for (const f of ['avalanche', 'spots', 'hours-bc-california', 'tahoe']) await p.kept(f); mode = 'down';
  await p.clock.install({ time: new Date(until - 6e4) });
  const date = new Date(until - 6e4).toLocaleDateString('en-CA', { timeZone: 'America/Los_Angeles' });
  // Ratings can sit in a folded list, so they only have to be in the page. No page is touched while its rating runs out.
  const shown = () => p.locator('.av.a3').count(), rated = () => p.locator('.av.a3').first().waitFor({ state: 'attached' }), expired = () => p.locator('.av', { hasText: 'Expired' }).first().waitFor({ state: 'attached' });
  // A region lists its first few places until you ask for the rest.
  const reload = async h => { await p.reload(); if (h === 'bc-california') await p.click('[data-all]'); };
  for (const h of ['donner-pass', 'donner-pass/' + date, 'bc-california', 'outlook/bc-california', 'backcountry']) {
    await p.clock.setSystemTime(new Date(until - 6e4)); await p.goto(base + '#' + h); await reload(h); await rated();
    await p.clock.fastForward(3e4); assert.ok(await shown(), h + ' lost its rating early');
    await p.clock.fastForward(61e3); await expired(); assert.equal(await shown(), 0, h + ' kept an expired rating');
    await reload(h); await expired(); assert.equal(await shown(), 0, h + ' opened with an expired rating');
  }
});
run('with signal a new version of the site shows at once', async p => {
  await p.goto(base); await p.h1('Most at'); await p.kept('hours-tahoe'); mark = ' NEW'; await p.reload();
  assert.match(await p.evaluate(async () => (await fetch('./')).text()), /NEW/); await p.h1('Most at');
  for (let i = 0; !await p.evaluate(async () => (await (await (await caches.open('storm-sense-1')).match(location.origin + '/')).text()).includes('NEW</title>')); i++) { assert.ok(i < 50); await p.waitForTimeout(100); }
  // Other pages are never saved
  assert.equal(await p.evaluate(async () => (await (await caches.open('storm-sense-1')).keys()).some(q => /account\.html|alerts\.(html|json)/.test(q.url))), false);
});
