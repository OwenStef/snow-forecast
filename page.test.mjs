// Opens the page in a real browser and tries the things that once broke it. Everything is served from here: made-up
// forecasts and a stand-in for the account service. Needs Playwright, and is skipped where that is not installed.
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { crc32, deflateSync } from 'node:zlib';
import { readFile } from 'node:fs/promises';
import { europe } from './europe.mjs';
import { REGIONS } from './engine.mjs';
import { chains, day, heightTile, hours, index, measured, region, season } from './samples.mjs';
import { spotsFile } from './spots.mjs';
let playwright;
try { playwright = createRequire(import.meta.url)('playwright'); } catch {}
const skip = playwright ? false : 'Playwright is not installed';
const TYPE = { html: 'text/html', js: 'text/javascript', mjs: 'text/javascript', css: 'text/css', png: 'image/png', txt: 'text/plain' };
let server, browser, base;
before(async () => {
  if (skip) return;
  server = createServer(async (q, s) => {
    const path = decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html');
    try { s.writeHead(200, { 'Content-Type': (TYPE[path.split('.').pop()] ?? 'text/plain') + '; charset=utf-8' }).end(await readFile(new URL('public' + path, import.meta.url))); }
    catch { if (!s.headersSent) s.writeHead(404); s.end(); }
  }).listen(0, '127.0.0.1');
  await new Promise(r => server.once('listening', r));
  base = `http://127.0.0.1:${server.address().port}/`;
  browser = await playwright.chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// data[id] = options for samples.mjs, or a status to fail with; wait[id] = delay in ms. Both can change while a test runs.
async function open(path = '', { prefs, data = {}, wait = {}, width = 390, accounts = { users: {}, docs: {} }, clock, at, chain } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 844 }, hasTouch: true, permissions: ['clipboard-read', 'clipboard-write', ...at ? ['geolocation'] : []], geolocation: at, timezoneId: 'America/Los_Angeles', serviceWorkers: 'block' }); // the made-up answers below do not reach a service worker
  if (prefs !== undefined) await context.addInitScript(p => { if (!sessionStorage.seeded) { sessionStorage.seeded = 1; localStorage.setItem('snow-prefs', p); } }, typeof prefs === 'string' ? prefs : JSON.stringify(prefs));
  const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': '*' };
  await context.route(u => u.hostname !== '127.0.0.1', route => {
    const q = route.request(), url = q.url(), say = (status, body) => route.fulfill({ status, headers, contentType: 'application/json', body: JSON.stringify(body) });
    if (q.url().startsWith('https://cwwp2.dot.ca.gov/') && chain?.rows) { chain.asked = (chain.asked ?? 0) + 1; return say(200, chains(chain.rows)); }
    if (!/identitytoolkit|securetoken|firestore/.test(url)) return route.abort();
    if (url.includes('/widgets/')) {
      if (q.method() === 'OPTIONS') return say(200, {});
      if (accounts.closed) return say(403, {});
      (accounts.widgets ??= {})[url.split('/').pop()] = JSON.parse(JSON.parse(q.postData()).fields.fav.stringValue); return say(200, {});
    }
    if (q.method() === 'OPTIONS') return say(200, {});
    const d = JSON.parse(q.postData() || '{}'), uid = url.split('/users/')[1];
    if (url.includes('accounts:signUp')) accounts.users[d.email] = d.password;
    if (url.includes('accounts:sendOobCode')) { (accounts.sent ??= []).push(d); return say(200, { email: d.email }); }
    if (url.includes('accounts:resetPassword')) {
      const email = accounts.codes?.[d.oobCode]; if (!email) return say(400, { error: { message: 'INVALID_OOB_CODE' } });
      if (d.newPassword) { accounts.users[email] = d.newPassword; delete accounts.codes[d.oobCode]; } return say(200, { email, requestType: 'PASSWORD_RESET' });
    }
    if (accounts.strict && url.includes('accounts:signInWithPassword') && accounts.users[d.email] !== d.password) return say(400, { error: { message: 'INVALID_LOGIN_CREDENTIALS' } });
    if (url.includes('accounts:sign')) return say(200, { localId: d.email, email: d.email, idToken: 't', refreshToken: 'r', expiresIn: '3600' });
    if (url.includes('accounts:delete')) { accounts.deleted = true; return say(200, {}); }
    if (url.includes('securetoken')) return say(200, { id_token: 't', refresh_token: 'r', expires_in: '3600' });
    if (q.method() === 'PATCH') accounts.docs[uid] = d;
    if (q.method() === 'DELETE') { delete accounts.docs[uid]; return say(200, {}); }
    return accounts.docs[uid] ? say(200, accounts.docs[uid]) : say(404, {});
  });
  await context.route('**/data/*.json', async route => {
    const id = route.request().url().split('/').pop().replace('.json', ''), o = data[id];
    if (wait[id]) await new Promise(r => setTimeout(r, wait[id]));
    if (typeof o === 'number') return route.fulfill({ status: o }).catch(() => {});
    if (id.startsWith('hours-')) return route.fulfill(o === null ? { status: 404 } : { json: hours(id.slice(6), o) }).catch(() => {});
    if (o === 'spot') return route.fulfill({ json: measured('donner-pass', clock?.getTime()) }).catch(() => {});
    if (id.startsWith('season-')) return route.fulfill(o ? { json: o } : { status: 404 }).catch(() => {});
    if (o === 'fell') return route.fulfill({ json: measured('kirkwood') }).catch(() => {});
    if (id === 'avalanche' && o) return route.fulfill({ json: o }).catch(() => {});
    if (id === 'spots') return route.fulfill({ json: spotsFile(REGIONS) }).catch(() => {});
    if (/^(odds|scores|avalanche|push|alerts|fell)/.test(id)) return route.fulfill({ status: 404 });
    await route.fulfill({ json: id === 'regions' ? index(data.all) : region(id, o ?? data.all) }).catch(() => {});
  });
  const page = await context.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message)); page.setDefaultTimeout(4000);
  if (clock) await page.clock.setFixedTime(clock);
  await page.goto(base + path);
  return Object.assign(page, { errors, h1: text => page.locator('h1', { hasText: text }).waitFor(), prefs: () => page.evaluate(() => JSON.parse(localStorage.getItem('snow-prefs'))) });
}
// A section of a ski area's page is a row that opens. The storm row waits for the hourly forecast.
// Opens what holds section k: nothing where it is simply there, a row, or a heading. Sections on one topic share a row.
const unfold = async (page, k) => { await page.waitForFunction(k => document.querySelector(`[data-row=${k}]`) ?? document.getElementById('p-' + k), k); if (await page.locator(`[data-row=${k}]`).count()) return page.click(`[data-row=${k}]`);
  await page.evaluate(k => { const x = document.getElementById('p-' + k), pan = x.closest('.pan'); if (pan?.hidden) document.querySelector(`[data-row=${pan.id.slice(2)}]`).click(); for (let y = x; y = y.parentElement.closest('details');) y.open = true; for (const y of x.querySelectorAll(':scope>details')) y.open = true; }, k); }, whole = page => page.click('[data-all]');
// Everything that is not weather is behind the cog. A Customize screen has two steps back: to the settings, then to the page.
const settings = async page => { await page.click('#cog'); await page.h1('Settings'); }, customize = async (page, k) => { await settings(page); await page.click(`[href="#settings/${k}"]`); await page.locator('[data-edit]').waitFor(); };
const done = async page => { if (await page.locator('[data-edit]').count()) await page.click('[data-edit]'); await page.click('[data-done]'); };
const names = page => page.$$eval('.row h3', a => a.map(x => x.textContent));
const run = (name, f) => test(name, { skip }, async () => { const pages = []; try { await f(async (...a) => { const p = await open(...a); pages.push(p); return p; }); for (const p of pages) assert.deepEqual(p.errors, []); } finally { for (const p of pages) await p.context().close(); } });

run('a region that cannot be loaded does not lock the app', async open => {
  const data = { utah: 500 }, p = await open('', { data });
  await p.h1('Most at'); await p.goto(base + '#utah');
  await p.h1('Utah forecast could not be loaded');
  await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Tahoe' }).waitFor();
  assert.equal((await p.prefs())?.region ?? 'tahoe', 'tahoe');
  await p.goBack(); await p.h1('could not be loaded'); delete data.utah;
  await p.click('[data-retry]'); await p.locator('.pick', { hasText: 'Utah' }).waitFor();
});
run('a slow region says so, and never replaces the page opened after it', async open => {
  const wait = { utah: 900 }, data = { utah: 500 }, p = await open('#regions', { wait, data });
  await p.click('[data-go=utah]'); await p.h1('Loading Utah');
  await p.goBack(); await p.click('[data-go=colorado]'); await p.locator('.pick', { hasText: 'Colorado' }).waitFor();
  await p.evaluate(() => scrollTo(0, 500)); await p.waitForTimeout(1000);
  assert.ok(await p.locator('.pick', { hasText: 'Colorado' }).count()); assert.equal(await p.evaluate(() => scrollY), 500);
});
run('without the list of regions, your own region still opens', async open => {
  const p = await open('', { data: { regions: 500 }, prefs: { region: 'utah' } });
  await p.locator('.pick', { hasText: 'Utah' }).waitFor(); await whole(p); assert.ok((await names(p)).includes('Alta'));
});
run('back goes where its label says, also after a reload', async open => {
  const p = await open('', { prefs: { fav: ['kirkwood'] } });
  await p.click('.row [data-go=kirkwood]'); await p.h1('Kirkwood'); await p.click('nav a[href="#favorites"]');
  await p.click('.row [data-go=kirkwood]'); await p.h1('Kirkwood');
  assert.match(await p.textContent('[data-back]'), /Favorites/); await p.reload(); await p.h1('Kirkwood');
  assert.match(await p.textContent('[data-back]'), /Favorites/); await p.click('[data-back]');
  await p.locator('h2', { hasText: /^Your favorites$/ }).waitFor(); assert.equal(new URL(p.url()).hash, '#favorites');
});
run('Forecast and Outlook stay with the ski area you looked at, and your own region is kept', async open => {
  const p = await open('#regions', { prefs: { region: 'tahoe' } });
  await p.fill('#find', 'vail'); await p.click('[data-go=vail]'); await p.h1('Vail');
  await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Colorado' }).waitFor(); await p.click('.rh [data-go="outlook/colorado"]'); await p.h1('Colorado alerts and notes'); await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Colorado' }).waitFor();
  assert.equal((await p.prefs()).region, 'tahoe'); await p.reload(); await p.locator('.pick', { hasText: 'Colorado' }).waitFor(); await p.click('.pill:has-text("Your region is Tahoe")'); await p.locator('.pick', { hasText: 'Tahoe' }).waitFor();
  await p.goto(base + '#vail'); await p.h1('Vail'); await p.click('nav a[href="#favorites"]'); await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Tahoe' }).waitFor();
  await p.goto(base + '#wolf-creek-pass-co'); await p.h1('Wolf Creek Pass'); await p.goto(base + '#outlook'); await p.h1('Colorado and Southwest backcountry alerts and notes'); await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Tahoe' }).waitFor();
});
run('links with capitals or a slash still work', async open => { const p = await open('#Kirkwood/'); await p.h1('Kirkwood'); });
run('a forecast from days ago starts today and says that it is old', async open => {
  const p = await open('', { prefs: { fav: ['alta'] }, data: { all: { first: -2 } } });
  assert.match(await p.locator('.strip').first().textContent(), /Today/); await p.locator('text=2 days old').waitFor();
  await p.click('nav a[href="#favorites"]'); await p.locator('text=2 days old').waitFor();
});
run('no numbers is not the same as no snow', async open => {
  const p = await open('', { data: { tahoe: { snow: () => NaN } } });
  await p.h1('No forecast'); assert.equal(await p.textContent('.big'), '–');
});
run('damaged saved options never stop the app', async open => {
  for (const prefs of ['{', 'null', '7', '[]', { fav: null, elev: 3, win: null, home: null, page: 'x', mine: [], regions: { order: 5 }, region: 'regions' }, { sort: 'mine', mine: { tahoe: 'x' }, home: { order: [] }, fav: [1, null, 'alta'] }]) {
    const p = await open('#kirkwood', { prefs }); await p.h1('Kirkwood');
    for (const h of ['regions', 'favorites', 'forecast']) { await p.click(`nav a[href="#${h}"]`); await p.locator(`nav a[href="#${h}"][aria-current]`).waitFor(); }
  }
});
run('starring keeps the row in place, and undo puts one favorite back', async open => {
  const p = await open('', { prefs: { fav: ['alta', 'kirkwood', 'vail'] } });
  await p.locator('.row').first().waitFor(); const was = await names(p);
  await p.click('.row [data-fav=homewood]'); assert.deepEqual(await names(p), was);
  await p.click('nav a[href="#favorites"]'); await p.locator('.row [data-go=alta]').waitFor(); await customize(p, 'favorites');
  await p.dblclick('[data-fav=kirkwood]', { delay: 20 }); assert.deepEqual((await p.prefs()).fav, ['alta', 'vail', 'homewood']);
  await p.click('li[data-id=homewood] .grip'); await p.click('li[data-id=homewood] [data-move="-1"]');
  assert.equal(await p.locator('li[data-id=alta] > button').isVisible(), false, 'Remove is out of reach while a row is moved');
  await p.click('.toast button'); assert.deepEqual((await p.prefs()).fav, ['alta', 'kirkwood', 'homewood', 'vail']);
});
run('favorites that cannot be loaded say so and keep their places', async open => {
  const data = { utah: 500 }, p = await open('#favorites', { prefs: { fav: ['kirkwood', 'alta', 'heavenly'] }, data });
  await p.locator('text=Alta could not be loaded').waitFor(); await customize(p, 'favorites');
  await p.click('li[data-id=heavenly] .grip'); await p.click('li[data-id=heavenly] [data-move="-1"]');
  assert.deepEqual((await p.prefs()).fav, ['heavenly', 'alta', 'kirkwood']);
  await done(p); delete data.utah; await p.click('[data-again]'); await p.locator('.row [data-go=alta]').waitFor();
});
run('two open tabs keep each other\'s favorites', async open => {
  const a = await open('#kirkwood'); await a.h1('Kirkwood'); const b = await a.context().newPage(); await b.goto(base + '#heavenly');
  await b.click('[data-fav=heavenly]'); await a.waitForTimeout(200); await a.click('[data-fav=kirkwood]');
  assert.deepEqual((await a.prefs()).fav, ['heavenly', 'kirkwood']);
});
run('resetting one region leaves the others arranged', async open => {
  const p = await open('#utah', { prefs: { sort: 'mine', mine: { tahoe: ['homewood', 'boreal'], utah: ['brighton'] } } });
  await customize(p, 'forecast'); await p.click('[data-reset=home]'); const s = await p.prefs();
  assert.equal(s.sort, 'mine'); assert.deepEqual(s.mine, { tahoe: ['homewood', 'boreal'] });
});
run('the keyboard keeps its place', async open => {
  const p = await open(), on = () => p.evaluate(() => document.activeElement.tagName + (document.activeElement.dataset.go ?? '')); await whole(p);
  await p.focus('.row [data-go=kirkwood]'); await p.keyboard.press('Enter'); await p.h1('Kirkwood'); await p.waitForTimeout(50); assert.equal(await on(), 'H1');
  await p.focus('#cog'); await p.keyboard.press('Enter'); await p.h1('Settings'); assert.equal(await on(), 'H1'); await p.focus('[href="#settings/areas"]'); await p.keyboard.press('Enter'); await p.h1('Ski area pages');
  await p.keyboard.press('Escape'); await p.h1('Settings'); assert.equal(await p.evaluate(() => document.activeElement.hash), '#settings/areas'); await p.keyboard.press('Escape'); await p.h1('Kirkwood'); assert.equal(await p.evaluate(() => document.activeElement.id), 'cog');
});
run('no page scrolls sideways on a small phone', async open => {
  const p = await open('', { width: 320, prefs: { win: 15, fav: ['alta', 'crystal-mountain-mi'] } });
  for (const h of ['tahoe', 'kirkwood', 'favorites', 'regions', 'new-england', 'snowpack', 'outlook', 'sources', 'backcountry', 'donner-pass', 'wolf-creek-pass-co', 'bc-colorado', 'settings', 'settings/forecast', 'settings/areas', 'settings/favorites', 'settings/regions', 'settings/backcountry']) {
    await p.goto(base + '#' + h); await p.waitForTimeout(150);
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320, h);
    const clash = await p.$$eval('.row', rows => rows.filter(r => { const s = r.querySelector('.star').getBoundingClientRect(), x = document.createRange(); x.selectNodeContents(r.querySelector('.n')); return x.getBoundingClientRect().left < s.right - 1; }).length);
    assert.equal(clash, 0, `star over a total on ${h}`);
  }
});
run('an account takes two slow taps to delete, and signing out says what stays', async open => {
  const accounts = { users: {}, docs: {} }, p = await open('signup.html', { accounts, prefs: { fav: ['alta'] } });
  await p.fill('#username', 'a@example.com'); await p.fill('#password', 'secret12'); await p.click('button.main'); await p.locator('text=Signed in as').waitFor();
  await p.dblclick('#delete'); await p.waitForTimeout(100); assert.ok(!accounts.deleted);
  await p.click('#leave'); await p.locator('text=Your favorites stay on this device').waitFor(); assert.deepEqual((await p.prefs()).fav, ['alta']);
});
run('a forgotten password is reset from the sign-in page', async open => {
  const accounts = { strict: true, users: { 'a@example.com': 'old-one' }, docs: { 'a@example.com': { fields: { options: { stringValue: JSON.stringify({ prefs: { fav: ['vail'] } }) } } } }, codes: { c1: 'a@example.com' } };
  const p = await open('account.html', { accounts, prefs: { fav: ['alta'] } });
  await p.fill('#username', 'a@example.com'); await p.click('#forgot'); await p.h1('Reset your password'); assert.equal(await p.inputValue('#email'), 'a@example.com');
  await p.click('#send button'); await p.h1('Check your email'); assert.deepEqual(accounts.sent, [{ requestType: 'PASSWORD_RESET', email: 'a@example.com' }]);
  // The link in the email
  await p.goto(base + 'reset.html?mode=resetPassword&oobCode=c1'); await p.h1('Choose a new password'); assert.equal(await p.inputValue('#username'), 'a@example.com'); assert.equal(accounts.users['a@example.com'], 'old-one');
  await p.fill('#password', 'new-one'); await p.click('#change button'); await p.locator('text=Signed in as a@example.com').waitFor();
  assert.equal(accounts.users['a@example.com'], 'new-one'); assert.deepEqual((await p.prefs()).fav, ['vail', 'alta']);
  // The same link again
  await p.goto(base + 'reset.html?mode=resetPassword&oobCode=c1'); await p.locator('text=expired or was already used').waitFor(); await p.h1('Reset your password');
});
run('resetting on a phone that is still signed in keeps its settings, and never mixes two accounts', async open => {
  const doc = fav => ({ fields: { options: { stringValue: JSON.stringify({ prefs: { fav } }) } } }), saved = m => JSON.parse(accounts.docs[m].fields.options.stringValue).prefs.fav;
  const accounts = { strict: true, users: { 'a@example.com': 'old-one', 'b@example.com': 'old-two' }, docs: { 'a@example.com': doc(['vail', 'alta']), 'b@example.com': doc(['taos-ski-valley']) }, codes: { c1: 'a@example.com', c2: 'b@example.com' } };
  const p = await open('account.html', { accounts }), change = async code => { await p.goto(base + 'reset.html?mode=resetPassword&oobCode=' + code); await p.fill('#password', 'new-one'); await p.click('#change button'); };
  await p.fill('#username', 'a@example.com'); await p.fill('#password', 'old-one'); await p.click('form button'); await p.waitForURL(u => !u.pathname.endsWith('account.html')); await p.waitForTimeout(300);
  accounts.docs['a@example.com'] = doc(['vail']); // alta was removed on another device
  await change('c1'); await p.locator('text=Signed in as a@').waitFor(); assert.deepEqual((await p.prefs()).fav, ['vail']);
  await change('c2'); await p.locator('text=Signed in as b@').waitFor(); assert.deepEqual((await p.prefs()).fav, ['taos-ski-valley']); assert.deepEqual(saved('b@example.com'), ['taos-ski-valley']); assert.deepEqual(saved('a@example.com'), ['vail']);
});
// How the widget in a copied Claude request says that it stays up to date
const updates = text => JSON.parse(text.match(/```json\n([\s\S]*?)\n```/)[1]).updates.map(u => u.kind);
run('the setup page copies what was picked and says what did not fit', async open => {
  const p = await open('widget/', { prefs: { fav: ['whistler-blackcomb', 'palisades-tahoe', 'mammoth-mountain', 'mt-shasta-ski-park', 'crystal-mountain-mi', 'big-bear-mountain', 'taos-ski-valley'] }, accounts: { users: {}, docs: {}, closed: true } }), clip = () => p.evaluate(() => navigator.clipboard.readText());
  await p.locator('option', { hasText: 'My favorites (7)' }).waitFor({ state: 'attached' }); await p.click('[data-copy="snow-forecast.js"]');
  await p.locator('text=Copied for My favorites (7)').waitFor(); assert.match(await clip(), /const AREA = "Whistler Blackcomb, .*Taos Ski Valley";/);
  await p.click('input[value=claude]'); await p.click('[data-copy="claude-request.txt"]'); await p.locator('text=/your first \\d favorites/').waitFor();
  await p.goto(base + 'widget/?area=alta#claude'); await p.waitForTimeout(300); assert.equal(await p.inputValue('#area'), 'Alta'); assert.equal(await p.evaluate(() => scrollY), 0);
  await p.click('[data-copy="claude-request.txt"]'); await p.locator('text=Copied for Alta').waitFor(); assert.match(await clip(), /title: "Location", type: "text", default: "Alta"/);
  assert.deepEqual(updates(await clip()), ['clock', 'poll'], 'the days of a named ski area move on by the clock');
});
run('the setup page says when the list of ski areas is missing', async open => { const p = await open('widget/', { data: { regions: 500 } }); await p.locator('text=could not be loaded').waitFor(); });
run('one favorite region that fails does not hold back the others', async open => {
  const data = { utah: 500 }, p = await open('', { data, prefs: { fav: ['alta'] }, clock: new Date() }); await p.h1('Most at');
  data.tahoe = { made: new Date(Date.now() + 36e5).toISOString(), snow: () => 0 }; await p.clock.setFixedTime(Date.now() + 36e5);
  await p.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await p.h1('Little or no snow');
});
run('favorites elsewhere show when your own region or the list of regions is missing', async open => {
  const p = await open('#favorites', { data: { tahoe: 500 }, prefs: { fav: ['alta'] } }); await p.locator('.row [data-go=alta]').waitFor();
  const q = await open('#favorites', { data: { regions: 500 }, prefs: { fav: ['alta', 'kirkwood'] } }); await q.h1('could not all be loaded'); await q.locator('[data-again]').waitFor();
});
run('a warning on a far-off ski area opens the outlook there', async open => {
  const p = await open('#alta', { prefs: { region: 'tahoe' } }); await p.h1('Alta');
  await p.goto(base + '#outlook/utah'); await p.h1('Utah alerts and notes'); await p.goto(base + '#outlook'); await p.h1('Utah alerts and notes'); await p.click('[data-go="outlook/tahoe"]'); await p.h1('Tahoe alerts and notes');
});
run('favorites removed elsewhere during a drag stay removed, and none is lost', async open => {
  const p = await open('#favorites', { prefs: { fav: ['alta', 'kirkwood', 'heavenly'] } }); await p.locator('.row [data-go=alta]').waitFor(); await customize(p, 'favorites'); await p.evaluate(() => scrollTo(0, 300));
  const from = await p.locator('li[data-id=heavenly] .grip').boundingBox(), to = await p.locator('li[data-id=alta] .grip').boundingBox();
  await p.mouse.move(from.x + 20, from.y + 20); await p.mouse.down(); await p.mouse.move(to.x + 20, to.y, { steps: 5 });
  await p.evaluate(() => { localStorage.setItem('snow-prefs', JSON.stringify({ fav: ['kirkwood', 'heavenly'] })); dispatchEvent(new Event('snow-options')); });
  await p.mouse.up(); assert.deepEqual((await p.prefs()).fav, ['heavenly', 'kirkwood']); assert.equal(await p.locator('li[data-id=alta]').count(), 0);
});
run('customizing keeps an order you made, and a reset can be undone', async open => {
  const p = await open('', { prefs: { sort: 'name', mine: { tahoe: ['homewood', 'boreal'] } } }); await customize(p, 'forecast');
  assert.equal(await p.locator('[data-list=areas] li').first().getAttribute('data-id'), 'homewood');
  await p.click('[data-reset=home]'); await p.click('.toast button'); assert.deepEqual((await p.prefs()).mine.tahoe, ['homewood', 'boreal']);
});
run('unfolded details stay open when the page is drawn again', async open => {
  const p = await open('#kirkwood'); await unfold(p, 'weather'); await p.click('[data-v=base]');
  assert.ok(await p.locator('details[open]', { hasText: 'Day and night detail' }).count());
});
run('periods are named after the days they really cover', async open => {
  const p = await open('#kirkwood', { data: { all: { first: -1 } } }); await p.h1('Kirkwood'); assert.match(await p.textContent('.hero'), /Days 11–14/);
});
run('search takes places, countries and slips', async open => {
  const p = await open('#regions'), first = () => p.locator('#found .ln b').first().textContent();
  for (const [q, name] of [['Vail, CO', 'Vail'], ['brekenridge', 'Breckenridge'], ['kirkwod', 'Kirkwood'], ['Heavenly ski resort', 'Heavenly'], ['usa', 'Palisades Tahoe'], ['Girdwood', 'Alyeska'], ['Les 3 Vallées', 'Courchevel']]) { await p.fill('#find', q); assert.equal(await first(), name, q); }
});
run('a day has its own link, and back leads to the ski area, then to where you were', async open => {
  const p = await open('#favorites', { prefs: { fav: ['kirkwood'], region: 'utah' } });
  await p.click('.row [data-go=kirkwood]'); await p.h1('Kirkwood'); await unfold(p, 'weather'); await p.click(`.wx[data-go="kirkwood/${day(1)}"]`);
  await p.locator('h2', { hasText: /Hour by hour|Through the day/ }).waitFor(); assert.equal(new URL(p.url()).hash, `#kirkwood/${day(1)}`);
  await p.click(`[data-day="kirkwood/${day(3)}"]`); assert.equal(new URL(p.url()).hash, `#kirkwood/${day(3)}`);
  assert.ok(await p.locator('nav a[href="#favorites"][aria-current]').count());
  await p.reload(); await p.locator(`[data-day="kirkwood/${day(3)}"][aria-pressed=true]`).waitFor();
  await p.click('[data-back]'); await p.h1('Kirkwood'); assert.match(await p.textContent('[data-back]'), /Favorites/);
  await p.click('[data-back]'); await p.locator('h2', { hasText: /^Your favorites$/ }).waitFor(); assert.equal((await p.prefs()).region, 'utah');
});
run('a day link opened from the widget leads on to the ski area; a day that is over opens the ski area', async open => {
  const p = await open(`#kirkwood/${day(2)}`); await p.locator('.dts').waitFor(); await p.click('[data-go=kirkwood]'); await p.h1('Kirkwood');
  for (const d of ['2020-01-01', day(40), 'soon']) { const q = await open('#kirkwood/' + d); await q.h1('Kirkwood'); assert.equal(new URL(q.url()).hash, '#kirkwood'); }
});
run('the next storm shows its times, and the chart reads out an hour', async open => {
  const p = await open('#kirkwood'); await unfold(p, 'line'); await p.locator('text=The snow level drops from 7,000 ft to 4,000 ft').waitFor();
  assert.match(await p.textContent('#p-storm h2'), /^Next storm: 10/);
  await p.locator('.bars').scrollIntoViewIfNeeded(); const b = await p.locator('.bars').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + 60); assert.match(await p.textContent('#read'), /of snow, 25°/);
});
run('the type of snow shows with the storm and on its day, for the chosen height, and only where it was tested', async open => {
  const p = await open('#kirkwood', { width: 320 }), says = async re => { await p.waitForFunction(r => new RegExp(r).test(document.querySelector('#p-storm')?.textContent), re); }; await p.locator('#p-storm h3', { hasText: 'Dense powder' }).waitFor(); await unfold(p, 'storm');
  await p.locator('#p-storm h3', { hasText: 'Dense powder' }).waitFor(); await says('water made 8 to 13″ of snow'); assert.equal(await p.locator('#p-storm .ts').count(), 1); assert.equal(await p.locator('.tsl span').last().textContent(), 'Blower'); assert.equal(await p.locator('h3, p, [data-row]').filter({ hasText: /blower/i }).count(), 0); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
  await p.getByRole('button', { name: 'Base', exact: true }).click(); await says('water made 7 to 11″ of snow'); await p.getByRole('button', { name: 'Mid-mountain', exact: true }).click();
  await p.goto(base + `#kirkwood/${day(1)}`); await p.locator('.hero div', { hasText: /^Dense powder$/ }).waitFor(); assert.equal(await p.locator('.ts').count(), 1); await p.goto(base + `#kirkwood/${day(4)}`); await p.locator('text=Some snow is possible').first().waitFor(); assert.equal(await p.locator('.ts').count(), 0);
  for (const id of ['whistler-blackcomb', 'niseko-united', 'alyeska']) { const r = REGIONS.flatMap(g => g.resorts).find(x => x.id === id); assert.ok(r, id); await p.goto(base + '#' + id); await p.h1(r.name); await p.locator('#p-storm .when').waitFor(); assert.equal(await p.locator('text=/powder|cement/i').count(), 0, id); }
});
run('without hourly data the pages still work', async open => {
  const data = { 'hours-tahoe': null }, p = await open('#kirkwood', { data }); await p.h1('Kirkwood'); let asked = 0; p.on('request', q => { if (q.url().includes('hours-')) asked++; }); await p.waitForTimeout(500); assert.ok(asked <= 1, `asked ${asked} times`); await unfold(p, 'weather'); await p.locator('.wx').first().waitFor(); assert.equal(await p.locator('h2', { hasText: 'Next storm' }).count(), 0);
  await p.goto(base + `#kirkwood/${day(1)}`); await p.locator('text=not available here').waitFor(); await p.locator('h3', { hasText: 'night' }).waitFor();
});
run('the storm section lands after the best day in a layout saved before it existed', async open => {
  const p = await open('#kirkwood', { prefs: { page: { order: ['weather', 'best', 'daynight', 'ground', 'nws', 'changes', 'chances', 'agree', 'compare'], off: ['ground'] } } }); await p.locator('#p-storm .when').waitFor();
  const at = await p.$$eval('#p-storm, #p-weather, #p-daynight, #p-ground, #p-nws', a => a.map(x => x.id)); assert.equal(at.join(), 'p-weather,p-storm,p-daynight,p-nws');
});
run('day pages fit a small phone', async open => {
  const p = await open(`#kirkwood/${day(1)}`, { width: 320 }); await p.locator('[data-chart]').waitFor(); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320);
  await p.goto(base + '#kirkwood'); await p.locator('.when').waitFor(); for (const k of ['storm', 'weather', ...await p.$$eval('[data-row]', a => a.map(x => x.dataset.row))]) await unfold(p, k); assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 320);
});
run('what fell shows measured snow beside the forecast, and nothing without a station', async open => {
  const p = await open('#kirkwood', { data: { 'fell-tahoe': 'fell' } }); await p.h1('Kirkwood'); await unfold(p, 'fell');
  const rows = p.locator('.fell tr'); await rows.nth(2).waitFor();
  assert.match(await rows.nth(2).textContent(), /1 day12″24″1\.2″2\.4″/); assert.match(await rows.nth(5).textContent(), /7 days84″–/);
  await p.goto(base + '#homewood'); await p.h1('Homewood'); assert.equal(await p.locator('.fell').count(), 0);
});
run('this winter is drawn beside last winter and normal, and a day can be read', async open => {
  const station = { name: 'Test <Creek>', elevation: 8000, depth: [['2026-12-26', 80]], water: 21.8, normal: 112 };
  const p = await open('#kirkwood', { data: { tahoe: { station: 's', stations: { s: station } }, 'season-tahoe': season('kirkwood') } }); await p.h1('Kirkwood'); await unfold(p, 'ground');
  const box = p.locator('.sea'); await box.waitFor(); assert.equal(await p.locator('.sea path').count(), 3);
  assert.match(await box.textContent(), /Dec 27.*This winter21\.8″Last winter17\.4″Normal19\.3″/s); assert.match(await p.locator('#p-ground').textContent(), /Test <Creek>, a government station at 8,000 ft, 3 miles away\. It is not the resort's own report/);
  await p.locator('.sea').scrollIntoViewIfNeeded(); const b = await p.locator('.sea .in').boundingBox(); await p.mouse.move(b.x, b.y + 50); assert.match(await box.textContent(), /Oct 1.*This winter0\.0″/s);
  await p.mouse.move(b.x + b.width - 1, b.y + 50); assert.match(await box.textContent(), /Jun (29|30).*This winter–Last winter54\.\d″/s);
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.goto(base + '#homewood'); await p.h1('Homewood'); assert.equal(await p.locator('.sea').count(), 0);
});
run('the rain or snow line names the hours that are wet at the base', async open => {
  const p = await open('#kirkwood', { data: { 'hours-tahoe': { from: 6, to: 40 } }, clock: new Date(Date.parse(day(0) + 'T18:00Z')) }); await p.h1('Kirkwood'); await unfold(p, 'line');
  await p.locator('.rlb').first().waitFor(); assert.equal(await p.locator('.rlb').count(), 3);
  assert.match(await p.locator('.rlb').last().getAttribute('aria-label'), /^Base: Snow from [^,]*$/);
});
const zoneOf = (level, until) => ({ made: new Date().toISOString(), places: { 'donner-pass': 1 }, zones: { 1: { name: 'Test Zone', center: 'Test Center', id: 'T', level, link: 'https://example.com/', advice: 'Dangerous conditions.', from: new Date(Date.now() - 36e5).toISOString(), until, notice: null } } });
run('a touring spot shows danger, this morning, the road, then the forecast, and its old morning link still opens it', async open => {
  const p = await open('#donner-pass/morning', { data: { 'fell-bc-california': 'spot' }, clock: new Date(Date.parse(day(0) + 'T16:00Z')) }); await p.h1('Donner Pass');
  assert.equal(new URL(p.url()).hash, '#donner-pass'); await p.locator('h3', { hasText: 'Test Creek' }).waitFor(); await p.locator('summary', { hasText: 'Read more' }).waitFor();
  assert.deepEqual(await p.$$eval('#app h2', a => a.slice(0, 6).map(x => x.textContent)), ['Avalanche danger', 'This morning', 'Snowpack', 'Road and parking', 'Next days', 'Today']);
  assert.match(await p.textContent('#app'), /from the southwest/); assert.doesNotMatch(await p.textContent('#app'), /\b(safe to go|no-go|good to go)\b/i);
  assert.match(await p.getAttribute('.acts a:has-text("Directions")', 'href'), /39\.31637%2C-120\.32609/); assert.match(await p.textContent('#app'), /Plowed: not stated\..*OpenStreetMap contributors/s);
  await p.goto(base + '#ebbetts-pass'); await p.h1('Ebbetts Pass'); assert.match(await p.textContent('#app'), /12 miles in a straight line from the point this forecast is for.*Permit or fee: Sno-Park permit/s);
  await p.goto(base + '#tioga-pass'); await p.h1('Tioga Pass'); assert.match(await p.textContent('#app'), /No checked winter lot.*Parking source/s); assert.equal(await p.locator('.acts a', { hasText: 'Directions' }).count(), 0, 'no directions without a checked parking spot');
  await p.goto(base + '#kirkwood/morning'); await p.h1('Kirkwood');
  await p.goto(base + '#mount-ellis'); await p.h1('Mount Ellis'); assert.match(await p.getAttribute('.acts a:has-text("Directions")', 'href'), /45\.60699/);
  assert.match(await p.getAttribute('.acts a:has-text("Slope map")', 'href'), /^https:\/\/caltopo\.com\/map\.html#ll=45\.592,-110\.939/);
});
run('a rating shows on its own spot only, and never after it expires', async open => {
  const p = await open('#backcountry', { data: { avalanche: zoneOf(3, new Date(Date.now() + 36e5).toISOString()) } }), line = id => p.locator(`.lnw:has([data-go="${id}"])`);
  await p.click('.st:has-text("California") summary'); await line('donner-pass').locator('.av.a3').waitFor(); assert.equal(await line('castle-peak').locator('.av').count(), 0); assert.match(await line('castle-peak').textContent(), /No avalanche center here/);
  const q = await open('#donner-pass', { data: { avalanche: zoneOf(4, new Date(Date.now() - 6e4).toISOString()) } }); await q.locator('.av', { hasText: 'Expired' }).waitFor(); assert.doesNotMatch(await q.textContent('.avy'), /High\b|Dangerous/);
  await q.goto(base + '#mores-creek-summit'); await q.locator('.avy', { hasText: 'No avalanche center forecasts this spot' }).waitFor(); assert.equal(await q.locator('.avy .av').count(), 0);
});
run('a later day never shows the rating of today', async open => {
  const clock = new Date(Date.parse(day(0) + 'T18:00Z')), at = h => new Date(clock.getTime() + h * 36e5).toISOString(), now = zoneOf(3, at(18)); now.zones[1].from = at(-3);
  const p = await open(`#donner-pass/${day(0)}`, { clock, data: { avalanche: now } }); await p.locator('.avy .av.a3').waitFor();
  await p.click(`[data-day="donner-pass/${day(3)}"]`); await p.locator('.avy', { hasText: 'No rating for this day yet' }).waitFor(); assert.equal(await p.locator('.av').count(), 0); assert.doesNotMatch(await p.textContent('.avy'), /Considerable|Dangerous/);
  const next = zoneOf(4, at(30)); next.zones[1].from = at(6); const q = await open(`#donner-pass/${day(1)}`, { clock, data: { avalanche: next } }); await q.locator('.avy .av.a4').waitFor();
  assert.ok((await q.textContent('.avy')).includes(' for ' + new Date(day(1) + 'T12:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', weekday: 'long' })));
});
run('the Backcountry tab: cat and heli skiing, British Columbia first', async open => {
  for (const width of [320, 390, 1200]) {
    const p = await open('#backcountry', { width }); await p.h1('Find a touring spot'); await p.click('[data-cats]'); assert.ok(await p.locator('#cats h2').evaluate(x => x.getBoundingClientRect().top < 200));
    assert.match(await p.locator('#cats .st').first().textContent(), /^Kootenays14 to choose from/);
    await p.click('.ops:has-text("Kootenays") summary'); const lodge = p.locator('.op', { hasText: 'Island Lake Lodge' }); assert.match(await lodge.textContent(), /Cat skiing, Fernie.*Dec 11 to Apr 5.*Forecast: Fernie, 3 miles away/); assert.equal(await lodge.locator('a').getAttribute('href'), 'https://www.islandlakelodge.com/catskiing');
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${width} px`);
    await p.click('[data-kind=heli]'); assert.equal(await p.locator('.op', { hasText: 'Island Lake Lodge' }).count(), 0); assert.ok(await p.locator('.op', { hasText: 'Stellar' }).isVisible(), 'the area stays open');
    await p.fill('#find', 'chatter'); assert.match(await p.locator('#found .op').textContent(), /^Chatter Creek/); await p.fill('#find', 'fernie'); await p.click('.op [data-go=fernie]'); await p.h1('Fernie'); assert.deepEqual(p.errors, []);
  }
});
run('the Backcountry tab: states, search, stars, and back to the same state', async open => {
  const p = await open('#backcountry', { prefs: { fav: ['kirkwood', 'tony-grove'], region: 'tahoe' } }); await p.h1('Find a touring spot');
  await p.locator('.row [data-go=tony-grove]').waitFor(); assert.equal(await p.locator('.row [data-go=kirkwood]').count(), 0); assert.equal(await p.locator('.st:not(.ops)').count(), 17);
  await p.click('.st:has-text("Montana") summary'); await p.click('.ln[data-go=mount-ellis]'); await p.h1('Mount Ellis'); assert.ok(await p.locator('nav a[href="#backcountry"][aria-current]').count());
  await p.click('[data-back]'); await p.locator('.st[open]', { hasText: 'Montana' }).waitFor(); assert.ok(await p.locator('.ln[data-go=mount-ellis]').isVisible());
  await p.fill('#find', 'MT'); assert.equal(await p.locator('#found .ln').count(), 12); await p.fill('#find', 'moab'); assert.equal(await p.locator('#found .ln b').first().textContent(), 'La Sal Mountains'); await p.fill('#find', 'tuckerman'); assert.equal(await p.locator('#found .ln b').first().textContent(), 'Tuckerman Ravine');
  await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Tahoe' }).waitFor(); await p.goto(base + '#bc-utah'); await p.locator('.pick', { hasText: 'Utah backcountry' }).waitFor(); assert.equal((await p.prefs()).region, 'tahoe');
});
run('Near me lists the closest spots, and says so when it is not allowed', async open => {
  const p = await open('#backcountry', { at: { latitude: 45.68, longitude: -111.04 } }); await p.click('[data-near]'); await p.locator('h2', { hasText: 'Near you' }).waitFor(); await p.locator('#found > .lnw').first().waitFor();
  assert.match(await p.locator('#found > .lnw').first().textContent(), /Mount Ellis.*miles away, Montana/); assert.equal(await p.evaluate(() => JSON.stringify(localStorage).includes('45.68')), false);
  const q = await open('#backcountry'); await q.click('[data-near]'); await q.locator('text=not allowed to see your location').waitFor();
});
run('a pass shows only its ski areas, limits the search, and stays on this device', async open => {
  const p = await open('#regions'), names = () => p.locator('#found .ln b').allTextContents(); await p.locator('[data-pass=""][aria-pressed=true]').waitFor();
  await p.click('[data-pass=indy]'); await p.locator('h2', { hasText: /^\d+ Indy areas, most snow first$/ }).waitFor();
  const indy = await names(); assert.ok(indy.includes('Loveland')); for (const n of ['Vail', 'Alta', 'Whiteface', 'Truckee']) assert.ok(!indy.includes(n), n); assert.equal(await p.locator('details.st').count(), 0);
  const snow = (await p.locator('#found .ln .n').allTextContents()).map(parseFloat); assert.deepEqual(snow, [...snow].sort((a, b) => b - a));
  await p.fill('#find', 'colorado'); assert.deepEqual((await names()).sort(), ['Loveland', 'Powderhorn', 'Sunlight']); assert.equal(await p.locator('[data-near]').count(), 0);
  await p.fill('#find', 'vail'); await p.locator('text=No Indy ski area matches').waitFor(); await p.locator('button', { hasText: 'Search all areas' }).click(); assert.equal((await names())[0], 'Vail'); assert.equal(await p.inputValue('#find'), 'vail'); assert.equal(await p.locator('[data-pass]').count(), 0);
  await p.fill('#find', ''); await p.click('[data-pass=epic]'); assert.ok((await names()).includes('Vail')); await p.reload(); await p.locator('[data-pass=epic][aria-pressed=true]').waitFor();
  assert.equal(await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('snow-') && localStorage[k].includes('epic'))), false);
});
run('a hidden region stays hidden with a pass, and an unknown saved pass shows everything', async open => {
  const p = await open('#regions', { prefs: { regions: { order: [], off: ['colorado'] } } }); await p.click('[data-pass=indy]'); await p.locator('text=3 more are in regions you hid').waitFor(); assert.ok(!(await p.locator('#found .ln b').allTextContents()).includes('Loveland'));
  await p.evaluate(() => localStorage.setItem('storm-pass', 'constructor')); await p.reload(); await p.locator('[data-pass=""][aria-pressed=true]').waitFor(); await p.locator('details.st').first().waitFor();
});
run('the pass buttons fit one line on a small phone', async open => {
  const p = await open('#regions', { width: 320 }); await p.locator('[data-pass]').first().waitFor(); const top = await p.locator('[data-pass]').evaluateAll(b => b.map(x => [x.offsetTop, x.scrollWidth <= x.clientWidth])); assert.equal(new Set(top.map(x => x[0])).size, 1); assert.ok(top.every(x => x[1]));
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 320);
});
run('Near me on Regions lists the closest ski areas, and only those on the pass that is picked', async open => {
  const p = await open('#regions', { at: { latitude: 45.68, longitude: -111.04 } }), first = () => p.locator('#found > .lnw').first().textContent(); await p.click('[data-near]'); await p.locator('h2', { hasText: 'Ski areas near you' }).waitFor();
  assert.match(await first(), /Bridger Bowl.*miles away, Wyoming and Montana/); await p.click('[data-pass=ikon]'); await p.locator('h2', { hasText: /Ikon areas, nearest first/ }).waitFor(); assert.match(await first(), /Big Sky/);
  assert.equal(await p.evaluate(() => JSON.stringify(localStorage).includes('45.68')), false); await p.click('[data-near]'); await p.locator('h2', { hasText: 'most snow first' }).waitFor();
  const q = await open('#regions'); await q.click('[data-near]'); const said = q.locator('text=not allowed to see your location'); await said.waitFor(); assert.ok(await q.locator('details.st').count());
  await q.click('[data-pass=epic]'); assert.equal(await said.count(), 0); assert.equal(await q.getAttribute('[data-near]', 'aria-pressed'), 'false');
  await q.click('[data-near]'); await said.waitFor(); await q.fill('#find', 'vail'); await q.fill('#find', ''); assert.equal(await said.count(), 0);
});
run('the map loads only when opened, groups close pins, and a pin opens its spot', async open => {
  const p = await open('#backcountry'), asked = []; p.on('request', q => asked.push(q.url())); await p.h1('Find a touring spot'); assert.equal(await p.locator('script[src="leaflet.js"]').count(), 0);
  await p.click('[data-go="backcountry/map"]'); await p.locator('.pin.many').first().waitFor(); await p.locator('text=background map could not be loaded').waitFor();
  assert.ok(asked.some(u => u.includes('basemap.nationalmap.gov/arcgis/rest/services/USGSTopo/MapServer/tile/')));
  const single = p.locator('.pin:not(.many)'); for (let i = 0; i < 6 && !await single.count(); i++) { await p.locator('.pin.many').first().click(); await p.waitForTimeout(500); }
  await single.first().click(); await p.click('.leaflet-popup-content a'); await p.locator('h2', { hasText: 'Road and parking' }).waitFor();
  await p.click('[data-back]'); await p.locator('#topo .pin').first().waitFor(); await p.click('[data-back]'); await p.h1('Find a touring spot');
});
// The map of layers, with made-up answers from its services: steady snow on the radar, heavy rain in the next hours, 20 to 39 inches on the ground.
const png = (...rgb) => { const part = (t, b) => { const x = Buffer.concat([Buffer.from(t), b]), n = Buffer.alloc(4), c = Buffer.alloc(4); n.writeUInt32BE(b.length); c.writeUInt32BE(crc32(x)); return Buffer.concat([n, x, c]); }; return Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), part('IHDR', Buffer.from([0, 0, 0, 1, 0, 0, 0, 1, 8, 2, 0, 0, 0])), part('IDAT', deflateSync(Buffer.from([0, ...rgb]))), part('IEND', Buffer.alloc(0))]); };
// Europe's radar file, as small as it can be: 2 by 2 squares that cover the whole picture, all with 3 mm of rain or snow an hour.
const opera = () => {
  const data = deflateSync(Buffer.from(new Float32Array([3, 1, 3, 1, 3, 1, 3, 1]).buffer)), tags = [[256, 2], [257, 2], [258, 32], [259, 8], [277, 2], [322, 2], [323, 2], [324, 200], [325, data.length]], b = Buffer.alloc(200 + data.length);
  b.write('II'); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4); b.writeUInt16LE(tags.length, 8); tags.forEach(([t, v], i) => { b.writeUInt16LE(t, 10 + i * 12); b.writeUInt16LE(4, 12 + i * 12); b.writeUInt32LE(1, 14 + i * 12); b.writeUInt32LE(v, 18 + i * 12); }); data.copy(b, 200); return b;
};
const alert = (type, x, y, properties) => ({ type: 'Feature', properties, geometry: { type, coordinates: [[[x - 3, y - 3], [x + 3, y - 3], [x + 3, y + 3], [x - 3, y + 3], [x - 3, y - 3]]] } });
async function abroad(p, say) {
  const at = m => new Date(Date.now() - m * 6e4).toISOString().replace(/\D/g, '').slice(0, 14), json = (r, x) => say(r, JSON.stringify(x), 'application/json'), file = opera();
  await p.context().route(/openradar-24h/, r => { const u = decodeURIComponent(r.request().url()), hour = u.match(/prefix=\S*OPERA@(\d{8}T\d\d)$/)?.[1], part = r.request().headers().range?.match(/(\d+)-(\d+)/);
    return hour ? say(r, `<Key>x/OPERA@${hour}00@0@RATE.tiff</Key><Key>x/OPERA@${hour}00@0@DBZH.tiff</Key>`, 'text/xml') : r.request().method() === 'OPTIONS' ? r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'range' } }) : r.fulfill({ status: 206, body: file.subarray(+part[1], +part[2] + 1), headers: { 'access-control-allow-origin': '*' } }); });
  await p.context().route(/www\.jma\.go\.jp/, r => { const u = r.request().url();
    return /N1\.json/.test(u) ? json(r, Array.from({ length: 37 }, (_, i) => ({ basetime: at(i * 5 + 3), validtime: at(i * 5 + 3), elements: ['hrpns'] }))) : /targetTimes/.test(u) ? json(r, [{ basetime: at(60), validtime: at(-60), elements: ['snowd'] }, { basetime: at(60), validtime: at(60), elements: ['snowd'] }])
      : /\.png/.test(u) ? say(r, /snowd/.test(u) ? png(255, 153, 0) : png(33, 140, 255), 'image/png') : /class10s/.test(u) ? json(r, { features: [alert('Polygon', 140.7, 42.8, { code: '016000' })] }) : /area\.json/.test(u) ? json(r, { class10s: { '016000': { enName: 'Ishikari' } } })
        : json(r, [{ reportDatetime: '2026-12-27T10:00:00+09:00', warning: { class10Items: [{ areaCode: '016000', kinds: [{ code: '06', status: '発表' }, { code: '12', status: '解除' }] }] } }]); });
  await p.context().route(/api\.weather\.gc\.ca/, r => json(r, { features: [['snowfall warning', 'issued'], ['snowfall warning', 'ended'], ['wind warning', 'issued']].map(([n, s]) => alert('Polygon', -122.9, 50.1, { alert_type: 'warning', alert_name_en: n, status_en: s, feature_name_en: 'Sea to Sky' })) }));
  await p.context().route('**/data/warnings.json', r => json(r, { checked: new Date(Date.now() - 36e5).toISOString(), features: [alert('Polygon', 7.75, 46, { event: 'Heavy snow', area: 'Valais', level: 3, who: 'Test Weather Office', link: 'https://example.com/' }), alert('Polygon', 7.75, 46, { event: 'Old ice', level: 3, to: '2020-01-01T00:00:00Z', who: 'x', link: '' })] }));
}
async function services(p, down = {}) {
  const say = (r, body, contentType) => r.fulfill({ body, contentType, headers: { 'access-control-allow-origin': '*' } }), hour = Math.floor(Date.now() / 36e5) * 36e5, asked = [];
  p.on('request', q => asked.push(q.url()));
  await p.context().route(/geo\.weather\.gc\.ca/, r => down.radar ? r.abort() : /GetCapabilities/.test(r.request().url()) ? say(r, `<Dimension name="time" units="ISO8601" default="${new Date(Date.now() - 6e5).toISOString().slice(0, 19)}Z">x</Dimension><Dimension name="reference_time" units="ISO8601" default="${new Date(hour - 6 * 36e5).toISOString().slice(0, 19)}Z">x</Dimension>`, 'text/xml')
    : say(r, /SnowDepth/.test(r.request().url()) ? png(254, 127, 0) : /PrecipType-Sig/.test(r.request().url()) ? png(0, 119, 0) : /SNMM/.test(r.request().url()) ? png(253, 63, 0) : png(71, 165, 241), 'image/png'));
  await abroad(p, say);
  await p.context().route(/mesonet\.agron/, r => down.next ? r.abort() : /json/.test(r.request().url()) ? say(r, JSON.stringify({ model_init_utc: new Date(hour - 36e5).toISOString() }), 'application/json') : say(r, png(255, 183, 0), 'image/png'));
  await p.context().route(/mapservices\.weather/, r => /NOHRSC/.test(r.request().url()) ? say(r, png(60, 63, 194), 'image/png') : say(r, JSON.stringify({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { prod_type: 'Winter Storm Warning', sig: 'W', wfo: 'KREV', url: 'https://api.weather.gov/alerts/x', onset: '2026-12-29T10:00:00-08:00', ends: '2026-12-30T10:00:00-08:00' }, geometry: { type: 'Polygon', coordinates: [[[-123, 36], [-108, 36], [-108, 45], [-123, 45], [-123, 36]]] } }] }), 'application/json'));
  return asked;
}
const tapMap = async (p, down = .5) => { const b = await p.locator('.mmap').boundingBox(); await p.mouse.click(b.x + 12, b.y + b.height * down); };
run('the map of layers: radar, its next hours, snow on the ground, warnings, and no danger colors', async open => {
  const p = await open('#regions'), asked = await services(p); await p.locator('#find').waitFor(); assert.equal(await p.locator('script[src^="maps.js"]').count(), 0);
  await p.click('nav a[href="#map"]'); await p.h1('Map'); await p.locator('.mimg').waitFor(); assert.match(await p.textContent('.mwhen'), /Latest, 1\d min ago/);
  await tapMap(p); await p.locator('.leaflet-popup-content', { hasText: 'Steady snow' }).waitFor();
  await p.locator('.mslide input').evaluate(x => { x.value = 20; x.dispatchEvent(new Event('input')); }); await p.locator('.next').waitFor(); await p.waitForTimeout(400);
  await tapMap(p); await p.locator('.leaflet-popup-content', { hasText: 'Heavy rain' }).waitFor(); assert.match(await p.textContent('.mnote'), /one model/);
  await p.click('[data-layer=depth]'); await p.locator('.mscale').waitFor(); await p.locator('.mimg').waitFor(); await tapMap(p); await p.locator('.leaflet-popup-content', { hasText: '20 to 39 inches' }).waitFor();
  await p.click('[data-layer=warn]'); await p.locator('.mkey', { hasText: 'Advisory' }).waitFor(); await p.locator('.mmap path.leaflet-interactive').click(); await p.locator('.leaflet-popup-content a[href*="cwa=rev&wwa=winter%20storm%20warning"]').waitFor();
  assert.ok(asked.length < 60, `${asked.length} requests`); assert.equal(await p.locator('.mpick button').count(), 9); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
});
run('the map shows the chance of a big storm by day and size, and the satellite picture by day', async open => {
  const p = await open('#map', { width: 320 }), asked = await services(p); await p.context().route(/wpc_prob_winter_precip/, r => { const id = r.request().url().match(/MapServer\/(\d+)/)[1]; return r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { type: 'FeatureCollection', features: id === '8' ? [] : [{ type: 'Feature', properties: { outlook: 'High (70-100%)', start_time: '2026-12-28 12:00:00', end_time: '2026-12-29 12:00:00' }, geometry: { type: 'Polygon', coordinates: [[[-123, 36], [-108, 36], [-108, 45], [-123, 36]]] } }] } }); });
  await p.click('[data-west]'); await p.click('[data-layer=odds]'); await p.locator('.mnote', { hasText: 'Mon 4:00 AM to Tue 4:00 AM' }).waitFor(); await p.locator('.mmap path[fill="#2a2a86"]').waitFor();
  await p.click('[data-ahead="2"]'); await p.click('[data-least="12"]'); await p.locator('.mnote', { hasText: 'No area has a 10% chance' }).waitFor(); assert.equal(await p.locator('.mmap path[fill="#2a2a86"]').count(), 0);
  await p.click('[data-layer=sat]'); await p.click('[data-ago="3"]'); const day = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10); await p.waitForTimeout(300); assert.ok(asked.some(u => u.includes('gibs.earthdata.nasa.gov') && u.includes(`/${day}/`)));
  assert.ok(!asked.some(u => u.includes('opensnowmap'))); assert.equal(await p.evaluate(() => [...document.querySelectorAll('.mpick b')].filter(b => b.offsetWidth > b.parentElement.clientWidth).length), 0);
});
run('aspect colors show at once on a small iPhone, exactly, on the Map and the Snowpack start map', async open => {
  const p = await open('#map'); await services(p); let down = false; await p.setViewportSize({ width: 375, height: 553 });
  // Safari, Brave and others can change what a page reads back from a canvas. The colors must not depend on it.
  const spoil = () => { const was = CanvasRenderingContext2D.prototype.getImageData; CanvasRenderingContext2D.prototype.getImageData = function (...a) { const d = was.apply(this, a); if (!globalThis.exact) for (let i = 0; i < d.data.length; i += 28) d.data[i] ^= 1; return d; }; }; await p.context().addInitScript(spoil); await p.reload();
  const picture = heightTile((x, y) => 3000 - y * 40), seen = () => p.evaluate(() => { globalThis.exact = true; const c = [...document.querySelectorAll('canvas.leaflet-tile-loaded')]; return c.length && [...c[0].getContext('2d').getImageData(200, 200, 1, 1).data]; }); // ground that drops 40 m a pixel to the south
  await p.context().route(/tiles\.mapterhorn\.com/, r => down ? r.abort() : r.fulfill({ body: picture, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' } }));
  await p.locator('[data-layer=aspect]').waitFor(); const inView = await p.$$eval('.mpick button', a => a.every(b => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && r.bottom <= innerHeight; })); assert.ok(inView, 'a layer button is out of view');
  await p.click('[data-west]'); await p.click('[data-layer=aspect]'); await p.locator('.mkey.aspect', { hasText: 'Northwest' }).waitFor(); await p.locator('.mmap canvas.leaflet-tile-loaded').first().waitFor();
  assert.match(await p.textContent('.mcard'), /Showing .+not how steep or safe/); assert.deepEqual(await seen(), [245, 179, 46, 255]);
  await tapMap(p, .4); await p.locator('.leaflet-popup-content', { hasText: 'Faces south' }).waitFor(); assert.doesNotMatch(await p.textContent('.leaflet-popup-content'), /°|steep/); await p.locator('.leaflet-control-attribution a[href*="mapterhorn"]').waitFor();
  await p.click('[data-layer=snow]'); assert.equal(await p.locator('.mmap canvas.leaflet-tile').count(), 0); await p.waitForFunction(() => !/National Map/.test(document.querySelector('.mmap .leaflet-control-attribution').textContent)); // back out to the West
  down = true; await p.reload(); await p.click('[data-layer=aspect]'); await p.locator('text=Some of the map of the ground did not load.').first().waitFor(); down = false;
  await p.setViewportSize({ width: 390, height: 844 }); await p.evaluate(() => localStorage.setItem('snowpack-last', '[39.68,-105.88]')); await p.goto(new URL('pit/', p.url().split('#')[0]).href);
  await p.locator('.facing', { hasText: 'only which way a slope faces' }).waitFor(); await p.locator('#tap canvas.leaflet-tile-loaded').first().waitFor(); assert.deepEqual(await seen(), [245, 179, 46, 255]); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.click('.aspects'); assert.equal(await p.locator('#tap canvas.leaflet-tile').count(), 0); assert.equal(await p.locator('.leaflet-popup').count(), 0); assert.ok(await p.locator('.facing').isHidden());
  await p.reload(); await p.locator('.aspects[aria-pressed=false]').waitFor(); await p.click('.aspects'); await p.locator('#tap canvas.leaflet-tile-loaded').first().waitFor();
});
// The trail map is further down the page, and loads once it is scrolled to.
const near = async p => { await p.locator('#p-trails').waitFor(); await p.evaluate(() => document.getElementById('p-trails').scrollIntoView()); };
const mountain = async (p, down = {}) => { const picture = heightTile((x, y) => 3000 - y * 2), asked = []; await p.context().route(/tiles\.mapterhorn\.com/, r => { asked.push(r.request().url()); return down.on ? r.abort() : r.fulfill({ body: picture, contentType: 'image/webp', headers: { 'access-control-allow-origin': '*' } }); }); return asked; };
run('every region has a map with its snow, wind and rain line, and a label opens its ski area', async open => {
  for (const [id, n, width] of [['utah', 13, 390], ['tahoe', 16, 320], ['switzerland', 12, 1280]]) {
    const p = await open('#' + id, { width }); await p.locator('#map').waitFor(); assert.equal(await p.locator('.rm').count(), 0, 'it waits until it is near'); await p.locator('#map').scrollIntoViewIfNeeded(); await p.locator('.rm button').nth(n - 1).waitFor();
    assert.equal(await p.locator('.rm button').count(), n); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), width);
    const at = await p.$$eval('.rm button', a => a.map(b => { const r = b.getBoundingClientRect(), m = b.parentElement.getBoundingClientRect(); return { l: r.left, r: r.right, t: r.top, b: r.bottom, in: r.left >= m.left && r.right <= m.right && r.top >= m.top && r.bottom <= m.bottom }; }));
    assert.ok(at.every(r => r.in), id + ': a label leaves the map'); at.forEach((a, i) => at.slice(i + 1).forEach(b => assert.ok(a.r <= b.l + 3 || b.r <= a.l + 3 || a.b <= b.t + 3 || b.b <= a.t + 3, id + ': labels overlap')));
    assert.ok(await p.locator('.rmv').isHidden()); await p.click('[data-rlay]'); await p.click('[data-rm=wind]'); await p.locator('.rmn', { hasText: 'Strongest gust in mph' }).waitFor(); await p.click('[data-rm=line]'); await p.locator('.rmh:not([hidden])').waitFor(); await p.locator('.rmn', { hasText: 'Green ground is below the snow level' }).waitFor();
    await p.locator('.rmh input').evaluate(x => { x.value = x.max; x.dispatchEvent(new Event('input')); }); await p.locator('.rm canvas:not([hidden])').waitFor();
    await p.click('[data-rm=snow]'); const go = await p.locator('.rm button').first().getAttribute('data-go'); await p.locator('.rm button').first().click(); assert.equal(new URL(p.url()).hash, '#' + go);
  }
  const gone = await open('#utah', {}); await gone.context().route('**/ground/*', r => r.abort()); await gone.locator('#map').scrollIntoViewIfNeeded(); await gone.locator('text=The map could not be loaded').waitFor();
});
run('the trail map opens as a picture that turns, zooms and names a run, and as a flat map where there is no WebGL', async open => {
  const p = await open('#kirkwood'); await mountain(p); await near(p); await p.locator('.scene canvas').waitFor(); await p.locator('.snames span').first().waitFor(); await p.waitForTimeout(2500); assert.ok(await p.locator('.tmv').isHidden()); assert.equal(await p.locator('.leaflet-container').count(), 0);
  const names = () => p.$$eval('.snames span', a => a.map(x => x.textContent + x.style.transform).join()), one = await names(), box = await p.locator('.scene').boundingBox(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.locator('.scene canvas').scrollIntoViewIfNeeded(); await p.focus('.scene canvas'); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(400); const two = await names(); assert.notEqual(two, one); await p.click('[data-near="1.5"]'); await p.waitForTimeout(400); assert.notEqual(await names(), two);
  let said = false; for (let y = 60; y < box.height - 40 && !said; y += 25) for (let x = 60; x < 280 && !said; x += 45) { await p.locator('.scene canvas').click({ position: { x, y } }); said = await p.locator('.tpop').isVisible(); } assert.ok(said, 'no run answered a tap'); assert.match(await p.textContent('.tpop'), /\d ft/); assert.doesNotMatch(await p.textContent('.tpop'), /\.\d+ ft/);
  await p.click('[data-tlay]'); await p.click('[data-tm=snow]'); await p.locator('.tsnow').waitFor(); assert.ok(await p.locator('.scene').isHidden()); await p.click('[data-tlay]'); await p.locator('.scene canvas').waitFor(); assert.ok(await p.locator('.tm').isHidden());
  const old = await open('#kirkwood'); await mountain(old); await old.context().addInitScript(() => { const was = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (k, ...a) { return /webgl/.test(k) ? null : was.call(this, k, ...a); }; }); await old.reload(); await near(old); await old.locator('.tname span', { hasText: 'Cornice Express' }).waitFor(); assert.equal(await old.locator('[data-tm=view]').count(), 0);
});
run('the trail map loads when it comes near, changes what it shows, and stays when new numbers arrive', async open => {
  const p = await open('#kirkwood'), asked = await mountain(p); await p.locator('#p-trails').waitFor(); assert.equal(asked.length, 0); await near(p); await p.locator('.tkey', { hasText: 'Double black' }).waitFor(); await p.click('[data-tlay]'); await p.click('[data-tm=runs]'); await p.locator('.tm canvas.leaflet-tile-loaded').first().waitFor();
  assert.ok(asked.length < 22, asked.length + ' pictures of the ground'); await p.locator('.tname span', { hasText: 'Cornice Express' }).waitFor(); assert.match(await p.textContent('#p-trails'), /does not show what is open today/);
  await p.click('[data-tm=snow]'); await p.locator('.tsnow').waitFor(); await p.click('[data-td="2"]'); assert.equal(await p.getAttribute('[data-td="2"]', 'aria-pressed'), 'true');
  await p.click('[data-tm=aspect]'); await p.locator('.tkey', { hasText: 'Northwest' }).waitFor(); assert.match(await p.textContent('.tmc'), /nothing about how steep or safe/); assert.match(await p.textContent('.tm .leaflet-control-attribution'), /OpenStreetMap contributors.*Mapterhorn/);
  if (await p.locator('[data-tm=line]').count()) { await p.click('[data-tm=line]'); await p.locator('.tl', { hasText: 'Snow level' }).waitFor(); }
  await p.evaluate(() => { document.querySelector('.tm').mine = 1; render(); }); assert.equal(await p.evaluate(() => document.querySelector('.tm')?.mine), 1); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390);
  await p.click('[data-tfull]'); await p.h1('Map'); await p.locator('[data-layer=runs][aria-pressed=true]').waitFor(); await p.locator('.mcard .tkey', { hasText: 'Double black' }).waitFor(); await p.click('[data-layer=snow]'); assert.equal(await p.locator('.tname').count(), 0);
  await p.click('[data-layer=runs]'); await p.locator('.tname span', { hasText: 'Cornice Express' }).waitFor();
  const none = await open('#royal-gorge'); await none.locator('#p-storm').waitFor(); assert.equal(await none.locator('#p-trails').count(), 0);
});
run('the map shows forecast snow, opens a place, and comes back to where it was', async open => {
  const p = await open('#alta', { prefs: { region: 'tahoe' } }); await services(p); await p.h1('Alta'); await p.goto(base + '#map/alta'); await p.click('[data-layer=snow]'); await p.locator('.mpin[title=Alta]').waitFor({ state: 'attached' });
  const all = await p.locator('.mtop').textContent(); await p.click('[data-span="1,2"]'); assert.notEqual(await p.locator('.mtop').textContent(), all);
  await p.click('[data-see] >> nth=0'); await p.click('.leaflet-popup-content a'); await p.locator('.pick[data-back]', { hasText: 'Map' }).waitFor(); assert.equal((await p.prefs())?.region ?? 'tahoe', 'tahoe');
  await p.click('.pick[data-back]'); await p.locator('[data-layer=snow][aria-pressed=true]').waitFor(); assert.equal(new URL(p.url()).hash, '#map/alta');
  await settings(p); await p.click('[data-units=metric]'); await p.click('[data-done]'); await p.locator('.mtop b', { hasText: 'cm' }).first().waitFor();
});
run('the map never calls missing data no snow, or places without radar clear', async open => {
  const p = await open('#map/alta'); await services(p); const old = (await p.evaluate(() => fetch('data/regions.json').then(r => r.json()))).map(g => ({ ...g, resorts: g.resorts.map(({ lat, lon, ...r }) => r) }));
  await p.context().route('**/data/regions.json', x => x.fulfill({ json: old })); await p.reload();
  await p.click('[data-layer=snow]'); await p.locator('.mtop', { hasText: 'could not be shown' }).waitFor(); assert.equal(await p.locator('text=No snow').count(), 0);
  const d = await open('#map/alta'); await services(d); await d.click('[data-layer=depth]'); await d.locator('.mimg').waitFor(); await d.locator('.mpin.here i').click(); await d.locator('.leaflet-popup-content', { hasText: 'Snow on the ground' }).waitFor(); assert.doesNotMatch(await d.textContent('.leaflet-popup-content'), /5 days/);
});
run('the Snowpack layer links a tapped point to its modeled snowpack, and says what it is', async open => {
  const p = await open('#map/alta'); await services(p); await p.click('[data-layer=pit]'); await p.locator('.mcard', { hasText: 'not a real pit' }).waitFor(); await tapMap(p, .3);
  const a = p.locator('.leaflet-popup-content a[href^="pit/#"]'); await a.waitFor(); assert.match(await a.getAttribute('href'), /^pit\/#4\d\.\d{4},-11\d\.\d{4}$/);
  const z = await open('#map/niseko-united'); await services(z); await z.click('[data-layer=pit]'); await tapMap(z, .3); await z.locator('.leaflet-popup-content', { hasText: 'only in the western US, western Canada, Alaska, Scandinavia' }).waitFor();
});
// The Snowpack tab with made-up weather, and made-up profiles in place of the model, which pit.test.mjs runs for real.
const snowpack = async (open, at = '', o) => {
  const p = await open('#sources', o), json = r => ({ headers: { 'access-control-allow-origin': '*' }, json: r }), c = p.context();
  await c.route(/api\.open-meteo\.com|historical-forecast-api/, x => { const u = new URL(x.request().url()); if (u.pathname.endsWith('/elevation')) return x.fulfill(json({ elevation: [3400, 3345, 3455, 3400, 3400] }));
    const t = Array.from({ length: (Date.parse(u.searchParams.get('end_date')) - Date.parse(u.searchParams.get('start_date'))) / 36e5 + 24 }, (_, i) => Date.parse(u.searchParams.get('start_date')) / 1000 + i * 3600); return x.fulfill(json({ elevation: 3400, hourly: { time: t, ...Object.fromEntries(['temperature_2m', 'dew_point_2m', 'precipitation', 'shortwave_radiation', 'cloud_cover', 'wind_speed_10m', 'wind_direction_10m'].map(k => [k, t.map((_, i) => k === 'precipitation' ? +(i % 240 < 24) : k === 'wind_speed_10m' ? 3 : -5)])) } })); });
  await c.route(/rcc-acis|sc\.egov\.usda/, x => x.fulfill(json({})));
  await c.route('**/pit/worker.mjs', x => x.fulfill({ contentType: 'text/javascript', body: `onmessage = ({ data }) => { const f = v => Array(20).fill(v), one = { t: data.weather.t.at(-1), h: f(0).map((_, i) => 5 * (i + 1)), g: f(440), hard: f(-2), gs: f(1.5), sp: f(.1), rho: f(260), T: f(-6), age: f(0).map((_, i) => 60 - 3 * i) }; postMessage({ profiles: [0, ...data.options.slopes].map(() => structuredClone(one)) }); };` }));
  await p.goto(base + 'pit/' + at); return p;
};
run('Snowpack is a tab of its own, and starts by asking for a place', async open => {
  const p = await snowpack(open); await p.h1('Snowpack'); assert.equal(await p.textContent('nav [aria-current]'), 'Snowpack'); assert.match(await p.textContent('.caution'), /not a real pit/); assert.equal(await p.locator('#out').isVisible(), false);
  await p.fill('#find', 'alta'); await p.click('#found button'); await p.locator('#say', { hasText: 'tap the slope' }).waitFor(); const b = await p.locator('#tap').boundingBox(); await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); await p.click('#tap .leaflet-popup-content a'); await p.locator('#one h2').waitFor(); assert.match(p.url(), /pit\/#40\.\d{4},-111\.\d{4}$/);
  await p.click('nav a[href="../#favorites"]'); await p.locator('nav a[href="#favorites"][aria-current]').waitFor(); await p.click('nav a[href="pit/"]'); await p.h1('Snowpack'); await p.locator('#find').waitFor();
  const slow = await snowpack(open); await slow.context().route('**/leaflet.js', async x => { await new Promise(r => setTimeout(r, 900)); await x.continue(); }); await slow.reload({ waitUntil: 'commit' }); await slow.fill('#find', 'alta'); await slow.click('#found button'); await slow.locator('#say', { hasText: 'tap the slope' }).waitFor(); assert.equal(new URL(slow.url()).hash, ''); // a result picked before the map is there
  const q = await open('', { width: 320 }); await q.locator('nav a').last().waitFor(); assert.ok(await q.$$eval('nav a', a => a.length === 6 && a.every(x => x.scrollWidth <= x.clientWidth + 1 && x.getBoundingClientRect().right <= innerWidth + 1)));
});
run('what a skier adds to an aspect is shown apart from the model, stays after a reload, and can be taken out', async open => {
  const p = await snowpack(open, '#39.6800,-105.8800'); await p.locator('#one h2', { hasText: 'North' }).waitFor(); const model = () => p.locator('#one h3:has-text("in the model") ~ ol').first().textContent(); await p.click('[data-side=NE]'); const was = await model();
  await p.click('.add summary'); await p.fill('[name=at]', '12'); await p.selectOption('[name=kind]', 'S'); await p.fill('[name=test]', '<i>ECTP 12'); await p.click('[data-more]'); await p.locator('[name=at]').nth(1).fill('20'); await p.check('[value=cracking]'); await p.selectOption('[name=wind]', 'loaded'); await p.click('.add .go');
  assert.match(await p.textContent('.mine'), /cracks shooting.*sign of unstable snow.*leaves wind out.*12″ down: surface hoar.*<i>ECTP 12/s); assert.match(await p.textContent('.pit svg'), /You: 12″, surface hoar/); assert.equal(await model(), was);
  await p.click('[data-side=S]'); assert.equal(await p.locator('.mine').count(), 0); await p.click('.add summary'); await p.fill('[name=note]', 'Thin'); await p.click('[data-side=N]'); // typed but not saved
  await p.reload(); await p.locator('#one h2').waitFor(); await p.click('[data-side=S]'); assert.match(await p.textContent('.mine'), /Thin/); await p.click('[data-side=NE]'); await p.click('.add summary'); assert.deepEqual(await p.$$eval('[name=at]', a => a.map(x => x.value)), ['12', '20']);
  const saved = await p.evaluate(async () => { const m = await import('./page.mjs'), r = structuredClone(m.current()); location.hash = ''; await new Promise(f => setTimeout(f, 100)); const none = m.current(); let said = 0; m.open({ ...r, seen: { sides: { S: r.seen.sides.S, XX: 1 } } }, () => said++); globalThis.edits = () => said; return { none, side: r.side, problems: r.problems }; }); assert.deepEqual(saved, { none: null, side: 'NE', problems: null });
  assert.match(await p.textContent('#where'), /Made on/); assert.equal(await p.locator('#angle').count(), 0); await p.click('[data-side=S]'); await p.click('.add summary'); await p.click('[data-remove]'); assert.equal(await p.locator('.mine').count(), 0); assert.equal(await p.evaluate(() => edits()), 1);
  await p.goto(base + 'pit/#39.6800,-105.8800'); await p.locator('#one h2', { hasText: 'North' }).waitFor(); await p.click('[data-side=S]'); assert.equal(await p.locator('.mine').count(), 1); // a saved copy is changed on its own
});
run('each layer picks its own source for the part of the world on the map', async open => {
  const look = async (p, layer, key, popup) => { await p.click(`[data-layer=${layer}]`); await p.locator(layer === 'warn' ? '.mmap path.leaflet-interactive' : '.mimg').waitFor(); await p.locator('.mcard', { hasText: key }).waitFor(); if (popup) { await p.waitForTimeout(350); await tapMap(p, .3); await p.locator('.leaflet-popup-content', { hasText: popup }).waitFor(); } };
  const warn = async (p, say) => { await p.click('[data-layer=warn]'); await p.locator('.mmap path[fill="#cb2f22"]:not([d="M0 0"])').waitFor(); await p.waitForTimeout(600); await tapMap(p, .3); await p.locator('.leaflet-popup-content', { hasText: say }).waitFor(); };
  const p = await open('#map/zermatt'); await services(p); await p.reload();
  await look(p, 'radar', 'can’t tell snow from rain', 'Steady snow or rain'); assert.match(await p.textContent('.mwhen'), /Latest/); await p.locator('.leaflet-control-attribution', { hasText: 'EUMETNET OPERA' }).waitFor();
  await p.locator('.mslide input').evaluate(x => { x.value = x.max; x.dispatchEvent(new Event('input')); }); await p.locator('.next').waitFor(); await p.waitForTimeout(900); await tapMap(p, .3); await p.locator('.leaflet-popup-content', { hasText: /Steady rain|Light rain/ }).waitFor();
  await look(p, 'depth', 'world model', 'world model, too low in mountains'); assert.match(await p.textContent('.mtell'), /rough model/); await p.locator('.mpin.here i').click(); await p.locator('.leaflet-popup-content', { hasText: 'Zermatt' }).waitFor(); assert.doesNotMatch(await p.locator('.leaflet-popup-content', { hasText: 'Zermatt' }).textContent(), /on the ground/);
  await look(p, 'odds', 'world model'); await p.locator('.mnote', { hasText: ' to ' }).waitFor(); await warn(p, /Heavy snow.*Valais.*Test Weather Office/); assert.match(await p.textContent('.mcard'), /last 60 minutes ago/);
  const j = await open('#map/niseko-united'); await services(j); await j.reload(); await look(j, 'radar', 'can’t tell snow from rain', 'Heavy snow or rain'); await look(j, 'depth', '3 miles wide', '39 to 59 inches'); await warn(j, /Heavy snow warning.*Ishikari/);
  const c = await open('#map/whistler-blackcomb'); await services(c); await c.reload(); await look(c, 'radar', '6 miles wide', 'Steady snow'); await look(c, 'depth', 'Environment Canada', '20 to 37 inches'); await look(c, 'odds', '6 miles wide'); await warn(c, /Snowfall warning.*Sea to Sky/);
});
run('the map says when a part of the world has no radar, and changes source when it moves', async open => {
  const p = await open('#map/niseko-united'); await services(p); await p.reload(); await p.locator('.mcard', { hasText: 'can’t tell snow from rain' }).waitFor();
  for (let i = 0; i < 5; i++) await p.locator('.mmap').press('-'); await p.waitForTimeout(300); for (let i = 0; i < 5; i++) { await p.locator('.mmap').press('ArrowLeft'); await p.waitForTimeout(300); }
  await p.locator('.mtell', { hasText: 'No radar here' }).waitFor(); assert.match(await p.textContent('.mwhen'), /Model estimate/); await p.locator('.mimg').waitFor(); assert.equal(await p.locator('.mkey', { hasText: 'Snow or rain' }).count(), 0);
});
run('the map asks again when a radar request stalls or fails', async open => {
  const p = await open('#regions'); let stalled = 0; await services(p); await p.context().route(/GetCapabilities/, x => { if (stalled++) return x.fallback(); }); await p.evaluate(() => { location.hash = 'map'; }); await p.waitForTimeout(3500); await p.locator('.mimg').waitFor(); assert.equal(stalled, 2);
  const q = await open('#regions'); let failed = 0; await services(q); await q.context().route(/GetCapabilities/, x => failed++ ? x.fallback() : x.abort()); await q.evaluate(() => { location.hash = 'map'; }); await q.locator('.mimg').waitFor(); assert.equal(failed, 2);
});
run('the map keeps the place in the middle, keeps a popup that slides the map, and says when nothing is falling', async open => {
  const p = await open('#map/alta'); await services(p); await p.context().route(/geo\.weather\.gc\.ca.*GetMap/, x => x.fulfill({ body: png(0, 0, 0, 0), contentType: 'image/png', headers: { 'access-control-allow-origin': '*' } })); await p.reload();
  await p.locator('.mtell', { hasText: 'Nothing showing on radar' }).waitFor(); await p.waitForTimeout(400);
  const m = await p.locator('.mmap').boundingBox(), i = await p.locator('.mpin.here i').boundingBox(); assert.ok(Math.abs(i.y + i.height / 2 - m.y - m.height / 2) < 6, 'centered after the card grows');
  await p.mouse.move(m.x + 195, m.y + 250); await p.mouse.down(); await p.mouse.move(m.x + 195, m.y + 100, { steps: 6 }); await p.waitForTimeout(200); await p.mouse.up(); await p.waitForTimeout(700);
  await p.locator('.mpin.here i').click(); await p.waitForTimeout(900); assert.equal(await p.locator('.leaflet-popup-content', { hasText: 'Alta' }).count(), 1);
});
run('the map waits out an empty list of warnings, and says none only when the list is really there', async open => {
  const p = await open('#map'); await services(p); const answer = (x, body) => x.fulfill({ body: JSON.stringify(body), contentType: 'application/json', headers: { 'access-control-allow-origin': '*' } }); let blank = 2, all = 0, asked = 0;
  await p.context().route(/watch_warn_adv/, x => /returnCountOnly/.test(x.request().url()) ? answer(x, { count: all }) : (asked++, blank-- > 0 ? answer(x, { type: 'FeatureCollection', features: [] }) : x.fallback()));
  await p.click('[data-layer=warn]'); await p.locator('text=Loading the warnings').waitFor(); await p.waitForTimeout(4000); assert.equal(await p.locator('text=No winter warnings').count(), 0); await p.locator('.mmap path[fill="#cb2f22"]').waitFor(); assert.equal(asked, 3);
  blank = 99; all = 5; asked = 0; await p.click('[data-layer=sat]'); await p.click('[data-layer=warn]'); await p.locator('.mtell', { hasText: 'No winter warnings found' }).waitFor(); assert.equal(asked, 2);
});
run('the map opens at a touring spot, on the radar in Europe too, and says when the radar is down', async open => {
  const p = await open('#map/mount-ellis'); await services(p, { next: true }); await p.reload(); await p.locator('.mpin.own em', { hasText: 'Mount Ellis' }).waitFor(); await p.locator('.mimg').waitFor(); assert.equal(await p.getAttribute('.mslide input', 'max'), '15');
  const q = await open('#map/zermatt', { width: 1280 }); await q.locator('[data-layer=radar][aria-pressed=true]').waitFor(); assert.ok((await q.locator('.mmap').boundingBox()).x > 300);
  const s = await open('#regions'); await s.context().route(/geo\.weather\.gc\.ca/, async x => { await new Promise(ok => setTimeout(ok, 700)); await x.abort().catch(() => {}); }); await s.evaluate(() => { location.hash = 'map'; }); await s.click('[data-layer=snow]'); await s.waitForTimeout(1000); assert.equal(await s.locator('.mdays').count(), 1, 'a radar that fails late does not replace the layer opened after it');
  const d = await open('#map'); let depth = 0, up = true; await services(d); await d.context().route(/NOHRSC/, async x => { depth++; await new Promise(ok => setTimeout(ok, up ? 2500 : 100)); await (up ? x.fallback() : x.abort()).catch(() => {}); });
  await d.click('[data-layer=depth]'); await d.locator('.mtell', { hasText: 'Loading' }).waitFor(); await d.locator('.mimg').waitFor(); assert.equal(await d.textContent('.mtell'), '');
  up = false; await d.locator('.mmap').press('+'); await d.locator('.mtell', { hasText: 'could not be loaded' }).waitFor(); const n = depth; await d.waitForTimeout(1500); assert.equal(depth, n, 'a message does not resize the map and ask again'); await d.click('[data-layer=sat]'); assert.equal(await d.textContent('.mtell'), '');
  const r = await open('#map'); await r.locator('text=radar could not be loaded').waitFor(); await services(r); await r.click('[data-reload]'); await r.locator('.mimg').waitFor();
});
run('old Snowpack links open the outlook at the snow on the ground', async open => {
  const p = await open('#snowpack'); await p.h1('Tahoe alerts and notes'); await p.locator('#ground').waitFor(); assert.ok(await p.locator('nav a[href="#forecast"][aria-current]').count());
  await p.goto(base + '#snowpack/utah'); await p.h1('Utah alerts and notes');
});
run('Backcountry regions keep their own order and hiding, and ski regions keep theirs', async open => {
  const p = await open('#regions', { prefs: { regions: { order: ['utah', 'bc-utah', 'tahoe'], off: ['bc-alaska', 'midwest'] } } }); await customize(p, 'regions'); assert.equal(await p.locator('li[data-id^="bc-"]').count(), 0); await p.click('[data-reset=regions]');
  assert.deepEqual((await p.prefs()).regions, { order: ['bc-utah'], off: ['bc-alaska'] });
  await p.goto(base + '#backcountry'); await p.locator('.st:not(.ops)').first().waitFor(); assert.match(await p.locator('.st:not(.ops)').first().textContent(), /^Utah/); assert.equal(await p.locator('.st:not(.ops):has-text("Alaska")').count(), 0);
});
run('a tap on the widget connects it, and later stars follow by themselves', async open => {
  const accounts = { users: {}, docs: {} }, code = 'k'.repeat(28), p = await open('#widget/' + code, { prefs: { fav: ['alta', 'kirkwood'] }, accounts });
  await p.locator('.toast', { hasText: 'Connected' }).waitFor(); assert.equal(await p.evaluate(() => location.hash), '#favorites'); assert.deepEqual(accounts.widgets[code], ['alta', 'kirkwood']);
  await p.goto(base + '#vail'); await p.click('[data-fav=vail]'); await p.waitForTimeout(1400); assert.deepEqual(accounts.widgets[code], ['alta', 'kirkwood', 'vail']);
  const q = await open('#widget/' + code, { accounts: { users: {}, docs: {}, closed: true } }); await q.locator('.toast', { hasText: 'could not be connected' }).waitFor(); await q.h1('No favorites yet');
});
run('a widget connected before signing in stays connected, and signing out lets go of it', async open => {
  const accounts = { users: { 'a@example.com': 'secret1' }, docs: { 'a@example.com': { fields: { options: { stringValue: JSON.stringify({ widgets: ['b'.repeat(26)], prefs: { fav: ['vail'] } }) } } } } }, code = 'c'.repeat(26);
  const p = await open('#widget/' + code, { accounts }); await p.locator('.toast', { hasText: 'Connected' }).waitFor();
  await p.goto(base + 'account.html'); await p.fill('[name=username]', 'a@example.com'); await p.fill('[name=password]', 'secret1'); await p.click('form button'); await p.locator('.row [data-go=vail]').waitFor();
  await p.waitForTimeout(300); assert.deepEqual(accounts.widgets[code], ['vail']); assert.deepEqual(accounts.widgets['b'.repeat(26)], ['vail']);
  await p.goto(base + 'account.html'); await p.click('#leave'); await p.locator('text=Signed out').waitFor(); assert.equal(await p.evaluate(() => localStorage.getItem('snow-widgets')), null);
});
run('the setup page copies a widget that is already connected', async open => {
  const accounts = { users: {}, docs: {} }, p = await open('widget/', { prefs: { fav: ['alta'] }, accounts }); await p.locator('option', { hasText: 'My favorites' }).waitFor({ state: 'attached' }); await p.waitForTimeout(300);
  assert.equal(accounts.widgets, undefined, 'looking at the page saves nothing'); assert.equal(await p.evaluate(() => localStorage.getItem('snow-widgets')), null);
  await p.click('[data-copy="snow-forecast.js"]'); await p.locator('text=Copied for').waitFor(); const [code] = Object.keys(accounts.widgets); assert.deepEqual(accounts.widgets[code], ['alta']);
  assert.ok((await p.evaluate(() => navigator.clipboard.readText())).includes(`const LINK = "${code}";`));
  await p.click('[value=claude]'); await p.click('[data-copy="claude-request.txt"]'); await p.locator('text=Now open Claude').waitFor(); assert.equal(Object.keys(accounts.widgets).length, 1); const request = await p.evaluate(() => navigator.clipboard.readText()); assert.ok(request.includes(`const CODE = "${code}"`));
  assert.deepEqual(updates(request), ['poll'], 'Claude\'s check refuses a clock row for a widget that asks for stars');
});
run('European ski areas show their service\'s own rating with its credit, or only a link', async open => {
  const now = Date.now(), at = h => new Date(now + h * 36e5).toISOString(), one = (id, level, from, to) => ({ regions: [{ regionID: id }], publicationTime: at(from), validTime: { startTime: at(from), endTime: at(to) }, dangerRatings: [{ mainValue: level }] });
  const files = { 'DE-BY': [one('DE-BY-30', 'moderate', -3, 21)], 'AT-08': [], CH: [one('CH-4222', 'very_high', -3, 2), one('CH-4222', 'low', 2, 26), one('CH-4115', 'high', -30, -6)] };
  const avalanche = { made: at(0), ...await europe(REGIONS, null, now, async url => { const s = url.match(/\d-([A-Z][\w-]*)\.json$|latest\/(DE-BY)_/).slice(1).find(Boolean); if (!files[s]) throw new Error('down'); return { bulletins: files[s] }; }) };
  const p = await open('#zermatt', { data: { avalanche } }), box = async (path, name) => { await p.goto(base + path); await p.h1(name); return (await p.locator('.avy').count()) ? p.textContent('.avy') : ''; };
  await p.h1('Zermatt'); await p.locator('.av.a5').waitFor(); const text = await p.textContent('.avy');
  assert.match(text, /5 Very high/); assert.doesNotMatch(text, /Extreme/); assert.match(text, /WSL Institute for Snow and Avalanche Research SLF.*CC BY 4\.0.*Simplified/);
  assert.match(await p.getAttribute('.avy .get', 'href'), /^https:\/\/www\.slf\.ch\//);
  const expired = await box('#verbier', 'Verbier'); assert.match(expired, /Expired/); assert.doesNotMatch(expired, /High/);
  const bavaria = await box('#zugspitze', 'Zugspitze'); assert.match(bavaria, /2 Moderate.*Published.*Valid from.*Lawinenwarndienst Bayern.*CC BY 4\.0.*Shortened/s); assert.doesNotMatch(bavaria, /avalanche\.report/);
  assert.match(await box('#lech-zurs', 'Lech'), /does not have permission/); assert.match(await box('#chamonix', 'Chamonix'), /could not be loaded/); assert.match(await box('#trysil', 'Trysil'), /No avalanche service forecasts/);
  assert.equal(await box('#niseko-united', 'Niseko'), ''); assert.equal(await box('#kirkwood', 'Kirkwood'), '');
});
run('Back and Done close Customize, and leads to the row that was tapped', async open => {
  const p = await open('#idaho'); await p.locator('.row').first().waitFor(); await customize(p, 'forecast'); await p.goBack(); await p.h1('Settings'); await p.goBack(); await p.locator('.pick', { hasText: 'Idaho' }).waitFor();
  await customize(p, 'forecast'); await done(p); await p.locator('.pick', { hasText: 'Idaho' }).waitFor();
  await whole(p); await p.click('.row [data-go=brundage]'); await p.h1('Brundage'); await p.goBack(); await p.locator('.row').first().waitFor(); await p.waitForTimeout(50); assert.equal(await p.evaluate(() => document.activeElement.dataset.go), 'brundage');
});
run('units switch to metric everywhere, and stay out of the synced options', async open => {
  const p = await open('#kirkwood'); await p.h1('Kirkwood'); await settings(p); await p.click('[data-units=metric]'); await p.click('[data-done]'); await p.h1('Kirkwood'); await unfold(p, 'storm'); await p.locator('.when').waitFor(); const text = await p.textContent('#app');
  assert.doesNotMatch(text, /″|\bmph\b|°F|\d ft\b/); assert.match(text, /km\/h/); await p.goto(base + `#kirkwood/${day(1)}`); await p.locator('.when, .hr').first().waitFor(); assert.doesNotMatch(await p.textContent('#app'), /″|\bmph\b|°F|\d ft\b/);
  assert.equal(await p.evaluate(() => Object.keys(localStorage).some(k => k.startsWith('snow-') && localStorage[k].includes('metric'))), false); await p.reload(); await settings(p); await p.locator('[data-units=metric][aria-pressed=true]').waitFor();
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390);
});
run('a shared comparison shows its ski areas without changing stars', async open => {
  const p = await open('#compare/alta,vail,nothing', { prefs: { fav: ['kirkwood'] } }); await p.locator('.row [data-go=vail]').waitFor(); await p.locator('.row [data-go=alta]').waitFor(); assert.equal(await p.locator('.row').count(), 2); assert.deepEqual((await p.prefs()).fav, ['kirkwood']);
  await p.click('.row [data-go=alta]'); await p.h1('Alta'); assert.match(await p.textContent('[data-back]'), /Comparison/); await p.click('[data-back]'); await p.locator('.row [data-go=vail]').waitFor();
  const q = await open('#compare/nothing'); await q.h1('Nothing to compare');
});
run('Weekend shows Saturday and Sunday, and tapping a day bar opens the ski area', async open => {
  const p = await open(''); await p.click('[data-wknd]'); await p.locator('h1', { hasText: 'weekend' }).waitFor(); const n = new Date(day(0) + 'T12:00Z').getUTCDay();
  assert.equal(await p.locator('.row').first().locator('.strip>span').count(), 2); assert.equal((await p.prefs())?.win ?? 5, 5);
  await p.locator('.row .strip b').first().click(); await p.waitForTimeout(50); assert.match(await p.evaluate(() => location.hash), /^#[\w-]+$/);
});
run('a ski area shows the storm and the days, the rest as short answers, and what you unfold stays unfolded', async open => {
  const p = await open('#kirkwood'), shut = () => p.locator('.pan:visible').count(); await p.locator('#p-storm [data-chart]').waitFor(); assert.equal(await shut(), 0);
  assert.equal(await p.locator('#p-weather .wx').count(), 10); assert.match(await p.textContent('#p-weather'), /Today.*°.*mph/); assert.equal(await p.locator('.wx .bd', { hasText: 'Best day to ski' }).count(), 1); assert.ok(await p.locator('[data-row]').count() < 7);
  assert.doesNotMatch((await p.$$eval('[data-row]', a => a.map(x => x.textContent))).join(), /undefined|NaN|null/);
  await unfold(p, 'official'); await unfold(p, 'sure'); assert.equal(await shut(), 2); assert.ok(await p.locator('h2', { hasText: 'Every forecast compared' }).isVisible()); assert.equal(await p.getAttribute('[data-row=official]', 'aria-expanded'), 'true');
  await p.goto(base + '#heavenly'); await p.h1('Heavenly'); assert.equal(await shut(), 0); await p.goBack(); await p.h1('Kirkwood'); assert.equal(await shut(), 2);
  await unfold(p, 'official'); assert.equal(await shut(), 1); assert.equal(await p.evaluate(() => document.activeElement.dataset.row), 'official');
});
run('on a wide screen the storm and the days stand side by side, and one row opens at a time', async open => {
  const p = await open('#kirkwood', { width: 1280 }), shown = () => p.$$eval('.pan', a => a.filter(x => x.offsetHeight).map(x => x.id).join()); await p.locator('#p-storm [data-chart]').waitFor(); assert.equal(await shown(), '');
  assert.equal(await p.evaluate(() => { const [a, b] = ['p-storm', 'p-weather'].map(x => document.getElementById(x).getBoundingClientRect()); return a.right < b.left && Math.abs(a.top - b.top) < 40 || [a, b].map(x => [x.left, x.right, x.top].join()).join(" "); }), true);
  await unfold(p, 'sure'); assert.equal(await shown(), 'p-sure'); await unfold(p, 'official'); assert.equal(await shown(), 'p-official'); await unfold(p, 'official'); assert.equal(await shown(), ''); await unfold(p, 'sure');
  assert.ok(await p.evaluate(() => { const y = document.getElementById('p-sure').getBoundingClientRect().top; return y >= 0 && y < innerHeight; }));
  assert.ok(await p.evaluate(() => document.querySelector('nav').getBoundingClientRect().top === 0 && document.documentElement.scrollWidth <= innerWidth));
  await p.goto(base + '#donner-pass'); await p.h1('Donner Pass'); assert.equal((await shown()).split(',').length, 1, 'a touring spot keeps one open beside its rows');
});
run('long lists start short but never leave out a favorite', async open => {
  const fav = ['truckee', 'homewood', 'diamond-peak'], p = await open('', { prefs: { fav, region: 'tahoe' } }); await p.locator('.row').first().waitFor();
  assert.equal(await p.locator('.row').count(), 6); for (const id of fav) assert.equal(await p.locator(`.row [data-go=${id}]`).count(), 1);
  await whole(p); assert.equal(await p.locator('.row').count(), 16); assert.equal(await p.locator('[data-all]').count(), 0);
  await p.click('nav a[href="#regions"]'); await p.locator('summary', { hasText: 'Japan' }).waitFor(); assert.equal(await p.locator('[data-go=hokkaido]').isVisible(), false);
  await p.click('summary:has-text("Japan")'); await p.click('[data-go=hokkaido]'); await p.goBack(); await p.locator('[data-go=hokkaido]').waitFor();
});
run('alerts say whom they are for, and a place without any says so', async open => {
  const at = 36e5, until = new Date(Date.now() + 48 * at).toISOString(), text = 'AREA FORECAST\n\n.KEY MESSAGES...\n\n* Snow is on the\n  way.\n\n* Roads may close.\n\n&&\n\n.DISCUSSION...\n\nA long story.';
  const p = await open(); await p.locator('.row').first().waitFor(); const file = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json()));
  file.resorts.forEach(r => { r.zones = [r.id === 'kirkwood' ? 'A' : 'B']; }); file.alerts = [{ event: 'Winter Storm Watch', area: 'Somewhere', zones: ['A'], ends: until, text: 'Snow.' }]; file.discussions = [{ office: 'REV', issued: new Date().toISOString(), text }];
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: file })); await p.reload();
  await p.locator('.warn', { hasText: /^Winter Storm Watch at Kirkwood$/ }).waitFor();
  await p.goto(base + '#heavenly'); await p.h1('Heavenly'); assert.equal(await p.locator('.warn').count(), 0); assert.match(await p.textContent('.rh.to'), /No weather alerts here right now/);
  await p.goto(base + '#kirkwood'); await p.h1('Kirkwood'); assert.match(await p.textContent('.rh.to'), /Winter Storm Watch/); await p.click('.rh.to button'); await p.h1('Tahoe alerts and notes');
  assert.deepEqual(await p.$$eval('.keym li', a => a.map(x => x.textContent)), ['Snow is on the way.', 'Roads may close.']); assert.match(await p.textContent('details.item'), /Ski areas in it: Kirkwood\./);
});
run('a place\'s own alerts come first, an alert is said once, and the best day tells of it', async open => {
  const until = new Date(Date.now() + 9 * 864e5).toISOString(), text = '* WHAT...Snow.\n\n* WHEN...From tonight\nto Friday.\n\n* IMPACTS...Slow roads.', al = (event, zone) => ({ event, area: 'Zone ' + zone, zones: [zone], ends: until, text });
  const p = await open(); await p.locator('.row').first().waitFor(); const file = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json()));
  file.resorts.forEach(r => { r.zones = [r.id === 'kirkwood' ? 'A' : r.id === 'heavenly' ? 'B' : 'C']; }); file.alerts = [al('Winter Weather Advisory', 'B'), al('Winter Weather Advisory', 'C'), al('Winter Storm Watch', 'A')];
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: file })); await p.reload(); await p.locator('.warn').waitFor();
  assert.equal(await p.textContent('.warn'), `Winter Weather Advisory for ${file.resorts.length - 1} of ${file.resorts.length} ski areas, Winter Storm Watch at Kirkwood`);
  assert.match(await p.textContent('.best .al1'), /^Winter (Storm Watch|Weather Advisory) until /);
  await p.goto(base + '#kirkwood'); await p.h1('Kirkwood'); await p.click('.rh.to button'); await p.h1('Tahoe alerts and notes');
  assert.deepEqual(await p.$$eval('.grp', a => a.map(x => x.textContent)), ['At Kirkwood', 'Other areas']); assert.match(await p.textContent('details.item'), /Winter Storm Watch.*From tonight to Friday\./);
  await p.click('.pick[data-back]'); await p.h1('Kirkwood');
});
run('the map tab opens on your ski areas, with the whole West one tap away', async open => {
  const p = await open('#vermont', { prefs: { region: 'vermont' } }); await services(p); await p.locator('.row').first().waitFor(); await p.click('nav a[href="#map"]'); await p.click('[data-layer=snow]'); await p.locator('.mtop button').first().waitFor();
  const names = () => p.textContent('.mtop'), here = await names(); await p.click('[data-west]'); await p.waitForFunction(x => document.querySelector('.mtop').textContent !== x, here); assert.doesNotMatch(here, /Palisades|Alta/);
});
run('a much stronger Weather Service gust shows beside the average, and says which was closer', async open => {
  const p = await open('#kirkwood'); await p.h1('Kirkwood'); const f = await p.evaluate(() => fetch('data/hours-tahoe.json').then(r => r.json())), w = f.areas.kirkwood; w.nws = { ...w.nws, gust: Array.from({ length: f.hours }, () => 150) };
  await p.context().route('**/data/hours-tahoe.json', r => r.fulfill({ json: f })); await p.reload(); await p.locator('#p-weather .ws', { hasText: 'NWS 150' }).first().waitFor();
  const t = await p.textContent('#p-weather'); assert.match(t, /\d+ mph NWS 150/); assert.match(t, /average of the models was usually closer/); assert.doesNotMatch(t, /\$\{/);
});
run('strong gusts by day say that lifts may go on hold, where that was checked', async open => {
  const p = await open(); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.gust = r.wx.gust.map((_, k) => k === 2 ? 40 : k === 5 ? 90 : 20); r.wx.even = [...r.wx.gust]; });
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: f })); await p.goto(base + '#kirkwood'); await p.reload(); await p.h1('Kirkwood');
  assert.match(await p.textContent('[data-row=holds]'), /Possible \w+$/); assert.match(await p.textContent('#p-weather'), /40 mph/);
  await unfold(p, 'holds'); await p.locator('#p-holds >> text=lifts may go on hold').waitFor(); await p.locator('#p-holds >> text=/: no holds expected/').waitFor(); await p.locator('#p-holds >> text=We cannot say which lifts').waitFor();
  await p.goto(base + `#kirkwood/${day(1)}`); await p.getByText('went on hold about 6 times in 10').waitFor(); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await p.goto(base + `#kirkwood/${day(2)}`); await p.h1('Kirkwood'); assert.match(await p.textContent('.hero'), /gusts 90 mph/); assert.equal(await p.getByText('Lifts may go on hold').count(), 0); // that gust comes at night
  await p.goto(base + `#homewood/${day(1)}`); await p.h1('Homewood'); assert.equal(await p.getByText('Lifts may go on hold').count(), 0);
  await p.goto(base + '#homewood'); await p.h1('Homewood'); assert.equal(await p.locator('[data-row=holds]').count(), 0);
});
run('Palisades Tahoe gives the chance of a lift hold, by day and by lift', async open => {
  const p = await open(); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.gust = r.wx.gust.map(() => 45); r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 34 : 8); });
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: f })); await p.goto(base + '#palisades-tahoe'); await p.reload(); await p.h1('Palisades Tahoe');
  assert.match(await p.textContent('[data-row=holds]'), /Likely \w+: 15 of 19 lifts$/); assert.match(await p.textContent('#p-weather'), /45 mph/); await unfold(p, 'holds');
  assert.equal(await p.locator('#p-holds details.hd').count(), 1, 'calm days share one line'); await p.click('#p-holds details.hd summary'); await p.locator('#p-holds >> text=70% chance that two or more lifts').waitFor();
  assert.equal(await p.locator('#p-holds .lift:visible').count(), 6); await p.click('#p-holds >> text=/^\\d+ more lifts$/'); assert.equal(await p.locator('#p-holds .lift:visible').count(), 18); await p.locator('#p-holds >> text=/Unlikely, under 20%/').waitFor();
  await p.goto(base + `#palisades-tahoe/${day(1)}`); await p.getByText('70% chance that two or more lifts').waitFor(); await p.locator('.lift >> text=Emigrant').waitFor(); assert.equal(await p.getByText('Lifts may go on hold').count(), 0); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await p.goto(base + `#palisades-tahoe/${day(2)}`); await p.getByText(/(Under )?\d+% chance that two or more lifts/).waitFor(); assert.equal(await p.locator('.lift').count(), 0, 'a calm day has no bars');
  await p.goto(base + `#palisades-tahoe/${day(7)}`); await p.h1('Palisades Tahoe'); assert.equal(await p.getByText('Lift wind holds').count(), 0);
  await p.goto(base + `#kirkwood/${day(1)}`); await p.getByText('went on hold about 6 times in 10').waitFor();
  f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 21 : 8); }); await p.goto(base + '#palisades-tahoe'); await p.reload(); await p.h1('Palisades Tahoe');
  await unfold(p, 'holds'); assert.match(await p.textContent('#p-holds details.hd summary'), /Emigrant\s\d+%/, 'a few lifts are named');
});
run('Sugarloaf gives a chance for each lift, and says nothing when the forecast lacks the wind for it', async open => {
  const p = await open('#new-england', { prefs: { region: 'new-england' } }); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/new-england.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 40 : 8); });
  await p.context().route('**/data/new-england.json', r => r.fulfill({ json: f })); await p.goto(base + '#sugarloaf'); await p.reload(); await p.h1('Sugarloaf');
  assert.match(await p.textContent('[data-row=holds]'), /Likely \w+: Timberline/); await unfold(p, 'holds'); await p.click('#p-holds details.hd summary'); await p.locator('#p-holds >> text=even a short one').first().waitFor();
  f.resorts.forEach(r => { delete r.wx.steady; }); await p.reload(); await p.h1('Sugarloaf'); assert.equal(await p.locator('[data-row=holds]').count(), 0);
});
run('Whistler gives the chance that upper lifts stay closed, and never calls it a wind hold', async open => {
  const p = await open('#canada-bc', { prefs: { region: 'canada-bc' } }); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/canada-bc.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 25 : 6); });
  await p.context().route('**/data/canada-bc.json', r => r.fulfill({ json: f })); await p.goto(base + '#whistler-blackcomb'); await p.reload(); await p.h1('Whistler Blackcomb');
  assert.match(await p.textContent('[data-row=holds]'), /^Upper lifts closedLikely \w+: /); await unfold(p, 'holds'); await p.locator('#p-holds >> text=/no closures expected/').waitFor(); await p.click('#p-holds details.hd summary');
  await p.locator('#p-holds >> text=two or more upper lifts stay closed all day').waitFor(); assert.doesNotMatch(await p.textContent('#p-holds'), /on hold|wind hold/); assert.equal(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
  await p.goto(base + `#whistler-blackcomb/${day(1)}`); await p.getByRole('heading', { name: 'Upper lifts closed' }).waitFor();
});
run('a windy day still shows where no single lift stands out', async open => {
  const p = await open('#rockies', { prefs: { region: 'rockies' } }); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/rockies.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 23 : 8); });
  await p.context().route('**/data/rockies.json', r => r.fulfill({ json: f })); await p.goto(base + '#big-sky'); await p.reload(); await p.h1('Big Sky');
  assert.match(await p.textContent('[data-row=holds]'), /Possible \w+: (two or more lifts|Shedhorn 4)/); f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => k === 2 ? 30 : 8); }); await p.reload(); await p.h1('Big Sky');
  assert.match(await p.textContent('[data-row=holds]'), /Likely \w+: two or more lifts$/);
});
run('the closed lift hold row names other days only at 40% or more, and never hides a smaller chance', async open => {
  const p = await open(); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json())), row = async s => { f.resorts.forEach(r => { r.wx.steady = r.wx.gust.map((_, k) => s[k / 2] ?? 5); }); await p.goto(base + '#palisades-tahoe'); await p.reload(); await p.h1('Palisades Tahoe'); return p.textContent('[data-row=holds]'); };
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: f }));
  assert.match(await row([5, 34, 16, 34]), /Likely \w+: 15 of 19 lifts. Also \w+$/); await unfold(p, 'holds'); assert.equal(await p.locator('#p-holds details.hd').count(), 3, 'the smaller day is inside');
  assert.match(await row([5, 16, 16]), /Possible \w+: Emigrant$/);
});
run('with the lift hold row hidden, the list of days still warns', async open => {
  const p = await open('', { prefs: { page: { order: [], off: ['holds'] } } }); await p.locator('.row').first().waitFor(); const f = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json())); f.resorts.forEach(r => { r.wx.gust = r.wx.gust.map(() => 40); });
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: f })); await p.goto(base + '#kirkwood'); await p.reload(); await p.h1('Kirkwood'); assert.equal(await p.locator('[data-row=holds]').count(), 0); assert.match(await p.textContent('#p-weather .wx .bd >> nth=-1'), /Lifts may go on hold/);
});

run('new alerts come straight from the Weather Service, and the page says when it checked', async open => {
  const p = await open(); await p.locator('.row').first().waitFor(); const file = await p.evaluate(() => fetch('data/tahoe.json').then(r => r.json())), ends = new Date(Date.now() + 2 * 864e5).toISOString(); let down = true, asked = '';
  file.resorts.forEach(r => { r.zones = [r.id === 'kirkwood' ? 'CAZ133' : 'CAZ072', 'CAC003']; }); file.alerts = []; file.alertsAt = new Date(Date.now() - 5 * 36e5).toISOString();
  await p.context().route('**/data/tahoe.json', r => r.fulfill({ json: file }));
  await p.context().route('https://api.weather.gov/**', r => { asked = r.request().url(); return down ? r.abort() : r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: { features: [{ properties: { event: 'Winter Storm Warning', areaDesc: 'West Slope', description: 'Snow.', ends, geocode: { UGC: ['CAZ133'] } } }] } }); });
  await p.goto(base + '#kirkwood'); await p.reload(); await p.h1('Kirkwood'); await p.locator('.rh.to', { hasText: /No weather alerts here when last checked.*Checked 5 hours ago/ }).waitFor(); assert.equal(await p.locator('.warn').count(), 0);
  down = false; await p.reload(); await p.locator('.warn', { hasText: 'Winter Storm Warning' }).waitFor(); assert.match(asked, /zone=(CAZ\d{3},?)+$/); assert.match(await p.textContent('.rh.to'), /Checked just now/);
  await p.goto(base + '#heavenly'); await p.locator('.rh.to', { hasText: 'No weather alerts here right now' }).waitFor();
});
run('the map follows the region you looked at, and its wide view is your half of the country', async open => {
  const p = await open('#tahoe'); await services(p); await p.locator('.row').first().waitFor(); await p.goto(base + '#stowe'); await p.h1('Stowe'); await p.click('nav a[href="#map"]'); await p.locator('[data-west]', { hasText: 'Whole East' }).waitFor();
  await p.click('[data-layer=snow]'); await p.locator('.mtop button').first().waitFor(); assert.doesNotMatch(await p.textContent('.mtop'), /Palisades|Kirkwood/); assert.equal((await p.prefs())?.region ?? 'tahoe', 'tahoe');
});
run('back is named after the region it returns to', async open => {
  const p = await open('#regions', { prefs: { region: 'tahoe' } }); await p.fill('#find', 'vail'); await p.click('[data-go=vail]'); await p.h1('Vail');
  await p.click('nav a[href="#forecast"]'); await p.locator('.pick', { hasText: 'Colorado' }).waitFor(); await p.click('.row [data-go] >> nth=0'); await p.locator('[data-back]').waitFor(); assert.match(await p.textContent('[data-back]'), /Colorado/);
  await p.click('[data-back]'); await p.locator('.pick', { hasText: 'Colorado' }).waitFor();
});
run('a day gives its temperature and wind beside the snow, and Weekend picks a weekend day', async open => {
  const p = await open(`#kirkwood/${day(1)}`); await p.h1('Kirkwood'); assert.match(await p.textContent('.hero'), /°.* to .*°F, gusts \d+ mph/);
  await p.goto(base + '#tahoe'); await p.locator('.best').waitFor(); await p.click('[data-wknd]'); if (await p.locator('.best').count()) assert.match(await p.textContent('.best'), /weekend.*(Saturday|Sunday)/);
});
run('the snowpack section draws a station from bare ground, splits it at a day, and names only problems the center lists now', async open => {
  const clock = new Date(Date.parse(day(0) + 'T20:00Z')), at = h => new Date(clock.getTime() + h * 36e5).toISOString(), back = n => day(-n);
  const near = { 'donner-pass': [{ id: '1:CA:SNTL', miles: 3 }] }, stations = { '1:CA:SNTL': { name: 'Test Lab', elevation: 6900, depth: [8, 7, 6, 5, 4, 3, 2, 1].map(n => [back(n), n > 3 ? 20 : 45]), water: null, normal: null } };
  const live = zoneOf(3, at(20)); live.zones[1].from = at(-2); live.zones[1].detail = { now: null, next: null, parts: [], problems: [{ name: 'Persistent Slab', likely: 'possible', size: ['1', '2'], where: ['north upper'] }, { name: 'Odd <i>One</i>', likely: 'possible', size: [], where: [] }] };
  const p = await open('#donner-pass', { clock, data: { 'bc-california': { stations, near }, avalanche: live } }); await p.locator('#pack .pp').first().waitFor();
  assert.match(await p.textContent('#pack'), /45″ deep at Test Lab.*At least 25″.*At most 20″.*not a snow pit.*lists a buried weak layer.*does not say how deep/s); assert.doesNotMatch(await p.textContent('#pack'), /ground was last bare/);
  assert.equal(await p.locator('#pack .pp').count(), 2); assert.equal(await p.locator('#pack .pp svg').count(), 1, 'an unknown problem gets its name and no sketch'); assert.equal(await p.locator('#pack .pp i').count(), 0);
  await p.route(/awdbRestApi/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: r.request().url().includes('DAILY') ? [{ stationTriplet: '1:CA:SNTL', data: [{ stationElement: { elementCode: 'SNWD' }, values: Array.from({ length: 40 }, (_, i) => ({ date: back(40 - i), value: i < 10 ? 0 : i < 37 ? 20 : 45 })) }] }] : [] }));
  await p.reload(); await p.locator('#pack', { hasText: 'when the ground was last bare' }).waitFor();
  await p.$eval('#pkday', e => { e.value = 0; e.dispatchEvent(new Event('input', { bubbles: true })); }); assert.match(await p.textContent('#pkt'), /At least 45″.*ground was bare/s);
  for (const [name, z] of [['expired', zoneOf(3, at(-1))], ['no list', zoneOf(3, at(20))]]) { if (name === 'expired') z.zones[1].detail = live.zones[1].detail;
    const q = await open('#donner-pass', { clock, data: { 'bc-california': { stations, near }, avalanche: z } }); await q.locator('#pack .pkr').waitFor(); assert.doesNotMatch(await q.textContent('#pack'), /Persistent Slab|buried weak/, name); }
  const code = (k, f) => ({ stationElement: { elementCode: k }, values: Array.from({ length: 40 }, (_, i) => ({ date: back(40 - i), value: f(i) })) }), wet = i => .8 * (Math.min(i, 5) + Math.max(0, i - 35));
  await p.unroute(/awdbRestApi/); await p.route(/awdbRestApi/, r => r.fulfill({ headers: { 'access-control-allow-origin': '*' }, json: r.request().url().includes('DAILY') ? [{ stationTriplet: '1:CA:SNTL', data: [code('SNWD', i => i <= 5 ? i * 6 : i < 36 ? 26 : 26 + (i - 35) * 5), code('WTEQ', wet), code('PREC', wet), code('TMAX', i => i > 5 && i < 36 ? 50 : 28), code('TMIN', () => 20), code('TAVG', () => 28)] }] : [] }));
  await p.reload(); await p.locator('.est li').first().waitFor(); assert.match(await p.textContent('.est'), /not an observation.*melt-freeze crust.*may have formed.*Do not use this to decide.*trust the center/s); assert.equal(await p.getAttribute('.est a.get', 'href'), 'https://example.com/'); assert.doesNotMatch(await p.textContent('.est'), /undefined|NaN/);
  const none = await open('#donner-pass', { clock }); assert.match(await none.textContent('#pack'), /No station within 20 miles has reported its snow depth/); assert.equal(await none.locator('#pkday').count(), 0);
});
run('a ski area links to the people who write its forecast, and has no row where nobody does', async open => {
  const p = await open('#kirkwood'); await p.locator('[data-row=official]').waitFor();
  assert.match(await p.textContent('[data-row=official]'), /Other forecasts.*Tahoe Mountain Weather, Weather West/s);
  await unfold(p, 'people'); assert.equal(await p.getAttribute('#p-people .lk a', 'href'), 'https://www.tahoemountainweather.com/');
  await p.goto(base + '#aspen-mountain'); await p.h1('Aspen Mountain'); assert.match(await p.textContent('#p-people'), /Needs a paid subscription/);
  await p.goto(base + '#taos-ski-valley'); await p.h1('Taos Ski Valley'); await p.locator('[data-row=nws]').waitFor(); assert.equal(await p.locator('#p-people').count(), 0);
  await p.goto(base + '#donner-pass'); await p.h1('Donner Pass'); const more = p.locator('.fold details', { hasText: 'Read more' }); await more.locator('summary').click();
  assert.equal(await more.locator('a[href="https://www.tahoemountainweather.com/"]').count(), 1); assert.equal(await p.locator('[data-row=people]').count(), 0);
});
run('chain controls have a row at California ski areas only, and say so when Caltrans does not answer', async open => {
  const chain = { rows: [['I-80', 180, 'Donner Lake', 'R-0'], ['SR-267', 5, 'Northstar Rd', 'R-2'], ['SR-267', 2, 'Truckee Airport Rd', 'R-0']] }, p = await open('#northstar', { chain }), row = p.locator('[data-row=roads]');
  await row.locator('text=SR-267: chains, or 4WD with snow tires (R-2)').waitFor(); assert.match(await row.textContent(), /Confirm with Caltrans$/);
  await unfold(p, 'storm'); await p.locator('.when').waitFor(); assert.doesNotMatch(await p.textContent('#p-storm'), /does not cover roads/);
  await unfold(p, 'roads'); await p.click('#p-roads summary >> text=SR-267 checkpoint at R-0'); assert.ok(await p.locator('#p-roads >> text=Truckee Airport Rd').isVisible());
  // A newer answer is drawn in place, and what was open stays open.
  chain.rows[1][3] = 'RC'; await p.evaluate(() => { Roads.GOT[3].tried = 0; document.dispatchEvent(new Event('visibilitychange')); }); await row.locator('text=closed at Northstar Rd').waitFor();
  assert.ok(await p.locator('#p-roads >> text=Truckee Airport Rd').isVisible()); assert.equal(chain.asked, 2);
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await p.goto(base + '#alta'); await p.h1('Alta'); assert.equal(await p.locator('[data-row=roads]').count(), 0); assert.equal(chain.asked, 2);
  await p.goto(base + '#donner-pass'); await p.h1('Donner Pass'); assert.equal(await p.locator('[data-row=roads]').count(), 0);
  const q = await open('#northstar'); await q.locator('[data-row=roads] >> text=Could not be loaded. Check Caltrans').waitFor(); await unfold(q, 'roads');
  assert.ok(await q.locator('#p-roads a[href="https://quickmap.dot.ca.gov/"]').first().isVisible()); assert.doesNotMatch(await q.textContent('#p-roads'), /\bR-[123]\b|“/);
});
run('with the chain control row hidden, the storm section still says who knows the roads', async open => {
  const p = await open('#northstar', { prefs: { page: { order: [], off: ['roads'] } } }); await p.locator('#p-storm .when').waitFor(); assert.equal(await p.locator('[data-row=roads]').count(), 0);
  await unfold(p, 'storm'); await p.locator('#p-storm >> text=This site does not cover roads').waitFor();
});
run('the cog is in the same corner of every page, and what moved behind it is on no other page', async open => {
  const p = await open('', { prefs: { fav: ['alta', 'donner-pass'] } }); await p.h1('Most at');
  for (const h of ['forecast', 'kirkwood', `kirkwood/${day(1)}`, 'favorites', 'regions', 'backcountry', 'bc-california', 'donner-pass', 'outlook', 'compare/alta,vail', 'sources', 'map', 'backcountry/map']) {
    await p.goto(base + '#' + h); await p.waitForTimeout(150); const b = await p.locator('#cog').boundingBox();
    assert.equal(await p.locator('#cog').count(), 1, h); assert.ok(b.width >= 44 && b.height >= 44, h); assert.equal(Math.round(b.x + b.width), 374, h); assert.ok(b.y < 90, `${h} at ${b.y}`);
    assert.equal(await p.locator('[data-units], [data-account], [href="alerts.html"], [href="account.html"], [href^="widget/"], [data-set=start], [href^="#settings/"]').count(), 0, h);
    assert.equal(await p.locator('footer a').count(), 1, h);
  }
});
run('Done leads back to the page and the control you came from', async open => {
  const p = await open('#alta', { prefs: { region: 'tahoe' } }); await p.h1('Alta'); await customize(p, 'forecast'); assert.match(await p.textContent('#app'), /Ski areas in Utah/); await done(p); await p.h1('Alta');
  assert.equal(await p.evaluate(() => document.activeElement.id), 'cog'); assert.equal((await p.prefs())?.region ?? 'tahoe', 'tahoe');
  await settings(p); await p.click('[href="#sources"]'); await p.h1('How this forecast is made'); assert.match(await p.textContent('[data-back]'), /Settings/); await p.click('#cog'); await p.h1('Settings'); await p.click('[data-done]'); await p.h1('Alta');
  const q = await open('#settings/areas'); await q.h1('Ski area pages'); await q.click('[data-edit]'); await q.h1('Settings'); await q.click('[data-done]'); await q.h1('Most at');
});
run('every Customize screen has an address, and a wrong one shows the settings', async open => {
  const p = await open('#settings/nothing', { prefs: { fav: ['alta'] } }); await p.h1('Settings');
  for (const [k, title] of [['forecast', 'Forecast page'], ['areas', 'Ski area pages'], ['favorites', 'Favorites'], ['regions', 'Regions'], ['backcountry', 'Backcountry']]) { await p.goto(base + '#settings/' + k); await p.h1(title); assert.ok(await p.locator('.drag li').count(), k); }
  await p.click('nav a[href="#regions"]'); await p.h1('Find a ski area'); await p.reload(); await p.h1('Find a ski area');
});
run('the widget is folded away, and its link knows the ski area you came from', async open => {
  const p = await open('#kirkwood'); await p.h1('Kirkwood'); await settings(p); assert.equal(await p.locator('#widget .get').isVisible(), false); await p.click('#widget summary'); assert.equal(await p.locator('#widget .get').isVisible(), true);
  assert.equal(await p.getAttribute('#widget .get', 'href'), 'widget/?area=kirkwood'); await p.click('[data-units=metric]'); assert.equal(await p.locator('#widget .get').isVisible(), true);
  await p.click('[href="#settings/areas"]'); await p.h1('Ski area pages'); await p.click('[data-edit]'); await p.h1('Settings'); assert.equal(await p.locator('#widget .get').isVisible(), true, 'open while you look around the settings');
  await done(p); await p.h1('Kirkwood'); await settings(p); assert.equal(await p.locator('#widget .get').isVisible(), false, 'closed the next time');
  const q = await open('#kirkwood', { prefs: { fav: ['alta'] } }); await q.h1('Kirkwood'); await settings(q); assert.equal(await q.getAttribute('#widget .get', 'href'), 'widget/');
});
run('the settings open and save when no forecast can be loaded', async open => {
  const p = await open('', { data: { regions: 500, tahoe: 500 } }); await p.h1('could not be loaded'); await settings(p); await p.click('[data-done]'); await p.h1('could not be loaded'); await settings(p); await p.click('[data-units=metric]'); await p.locator('[data-units=metric][aria-pressed=true]').waitFor(); await p.click('[data-set=start][data-v=fav]'); await p.locator('[data-v=fav][aria-pressed=true]').waitFor(); assert.equal((await p.prefs()).start, 'fav');
  await p.reload(); await p.h1('Settings'); await p.waitForTimeout(1200); await p.h1('Settings');
});
run('the account and alerts pages lead back to the settings, and from there to the page', async open => {
  const p = await open('#kirkwood'); await p.h1('Kirkwood'); await settings(p); await p.click('[data-account]'); await p.locator('text=Back to settings').waitFor(); await p.click('a[href="./#settings"]'); await p.h1('Settings'); await p.click('[data-done]'); await p.h1('Kirkwood');
  await settings(p); await p.goto(base + 'alerts.html'); await p.locator('#back', { hasText: 'Back to settings' }).waitFor(); await p.click('#back'); await p.h1('Settings'); await p.click('[data-done]'); await p.h1('Kirkwood');
  const q = await open('#kirkwood'); await q.h1('Kirkwood'); await q.click('[data-row=sure]'); await q.locator('#p-sure').waitFor(); await settings(q); await q.goto(base + 'account.html'); await q.click('a[href="./#settings"]'); await q.h1('Settings'); await q.click('[data-done]'); await q.h1('Kirkwood'); await q.locator('#p-sure').waitFor();
});
run('moving a row says where it is now', async open => {
  const p = await open('#settings/areas'); await p.h1('Ski area pages'); await p.click('li[data-id=roads] .grip'); await p.click('li[data-id=roads] [data-move="-1"]'); assert.equal(await p.textContent('#count'), 'Chain controls, 6 of 12');
  for (let i = 0; i < 5; i++) await p.click('li[data-id=roads] [data-move="-1"]'); assert.equal(await p.textContent('#count'), 'Chain controls, 1 of 12'); assert.equal(await p.evaluate(() => document.activeElement.className), 'grip', 'the next tap does not move it back');
});
run('a tap on the handle opens the arrows and changes no order', async open => {
  const p = await open('#settings/forecast'); await p.h1('Forecast page'); const g = p.locator('li[data-id=kirkwood] .grip'); assert.equal(await g.getAttribute('aria-expanded'), 'false'); await g.click();
  assert.equal(await g.getAttribute('aria-expanded'), 'true'); assert.equal((await p.prefs())?.mine?.tahoe, undefined); assert.notEqual((await p.prefs())?.sort, 'mine');
  await g.click(); assert.equal(await g.getAttribute('aria-expanded'), 'false'); await p.waitForTimeout(700);
  await p.evaluate(() => document.querySelector('li[data-id=kirkwood] .grip').click()); assert.equal(await g.getAttribute('aria-expanded'), 'true', 'a click with no pointer works too');
});
run('Customize opened straight from a page closes back to it', async open => {
  const p = await open('#regions', { prefs: { regions: { order: [], off: ['utah', 'tahoe'] } } }); await p.h1('Find a ski area'); await p.click('[data-pass=ikon]'); await p.click('a[href="#settings/regions"]'); await p.h1('Regions');
  assert.equal(await p.textContent('[data-edit]'), 'Done'); await p.click('[data-edit]'); await p.h1('Find a ski area');
  await customize(p, 'regions'); assert.match(await p.textContent('[data-edit]'), /Settings/);
});
run('the forecast settings follow the backcountry region on screen', async open => {
  const p = await open('#bc-california'); await p.h1('Most at'); await customize(p, 'forecast'); assert.match(await p.textContent('#app'), /Ski areas in California/); await done(p); assert.equal(await p.evaluate(() => location.hash), '#bc-california');
});
run('a new order for your favorites shows on the Favorites page', async open => {
  const p = await open('#favorites', { prefs: { fav: ['alta', 'kirkwood'] } }); await p.h1('Most at'); await p.selectOption('#fsort', 'name'); await customize(p, 'favorites');
  await p.click('li[data-id=kirkwood] .grip'); await p.click('li[data-id=kirkwood] [data-move="-1"]'); await done(p); await p.h1('Most at'); assert.equal(await p.inputValue('#fsort'), 'mine'); assert.match(await p.locator('.list .go').first().textContent(), /Kirkwood/);
});
run('no tab is lit in the settings', async open => {
  const p = await open('#kirkwood'); await p.h1('Kirkwood'); assert.equal(await p.locator('nav [aria-current]').count(), 1); await settings(p); assert.equal(await p.locator('nav [aria-current]').count(), 0);
  await p.click('[href="#settings/areas"]'); await p.h1('Ski area pages'); assert.equal(await p.locator('nav [aria-current]').count(), 0);
});
run('a number says how it was worked out, in a brief that closes the usual ways', async open => {
  const p = await open('#kirkwood', { prefs: { fav: ['kirkwood', 'vail'] } }), up = () => p.locator('#how[open]').count(), title = () => p.textContent('#howt');
  await p.h1('Kirkwood'); await p.click('.hero .how'); assert.equal(await title(), 'Snow totals'); assert.match(await p.textContent('#how'), /the 2 weather models/);
  await p.click('#how [data-how=agree]'); assert.equal(await title(), 'How much the models agree');
  await p.keyboard.press('Escape'); assert.equal(await up(), 0); assert.equal(await p.evaluate(() => document.activeElement.dataset.how), 'total');
  await p.click('#p-weather [data-how=best]'); assert.equal(await title(), 'Best day to ski'); assert.equal(new URL(p.url()).hash, '#kirkwood'); await p.click('#how [data-close]'); assert.equal(await up(), 0);
  await unfold(p, 'weather'); await p.click('#p-weather [data-how=weather]'); await p.mouse.click(200, 20); assert.equal(await up(), 0);
  // On a page that mixes regions the brief speaks of all of them, and its link closes it.
  await p.click('nav a[href="#favorites"]'); await p.locator('.row').nth(1).waitFor(); await p.click('.hero .how'); assert.match(await p.textContent('#how'), /up to 11 weather models/);
  await p.click('#how a[href="#sources"]'); await p.h1('How this forecast is made'); assert.equal(await up(), 0);
  await p.click('.pill[data-how=holds]'); await p.goBack(); await p.locator('.row').nth(1).waitFor(); assert.equal(await up(), 0);
});
