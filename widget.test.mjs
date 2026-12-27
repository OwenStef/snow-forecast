// Runs both iPhone widgets against made-up forecasts, with stand-ins for Scriptable and for the Claude app.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { REGIONS as EVERY } from './places.mjs';
import { index, region } from './samples.mjs';
import './public/extras.js';
// Both widgets leave out backcountry spots
const REGIONS = EVERY.filter(g => !g.touring);
const read = path => readFileSync(new URL('public/widget/' + path, import.meta.url), 'utf8');

const answer = (url, options) => {
  if (url.includes('firestore')) { const fav = options?.stars?.(url.split('/').pop()); return fav ? { fields: { fav: { stringValue: JSON.stringify(fav) } } } : null; }
  const id = url.split('/').pop().replace('.json', '');
  if (id === 'names') { if (options?.names === null) throw Error('no names'); return globalThis.Extras.NAMES; }
  return id === 'regions' ? index() : region(id, options?.[id] ?? options?.all);
};
// Scriptable: any name works, keeps what is written to it and collects the text of the widget
const script = new (Object.getPrototypeOf(async () => {}).constructor)('env', `with(env){${read('snow-forecast.js').replace('const LINK = ""', 'const LINK = args.link ?? ""').replace('const AREA = ""', 'const AREA = args.area ?? ""').replace(/\bconst (AREA|SITE|INK|area|family|inches)\b/g, 'var $1')}\n}`);
async function scriptable(parameter, { family = 'medium', options, online = true, disk = {}, locale = 'en_US', link, area } = {}) {
  const words = [], links = [];
  const thing = () => new Proxy(function () {}, { get: (t, k) => k in t && k !== 'name' ? t[k] : k === 'addText' ? s => (words.push(s), thing()) : k === Symbol.toPrimitive ? () => 1 : k === 'then' ? undefined : thing(), set: (t, k, v) => (k === 'url' && links.push(v), true), apply: thing, construct: thing });
  const env = { console: { error() {} }, UUID: { string: () => 'ABCDEF01-2345-6789-ABCD-EF0123456789' }, args: { widgetParameter: parameter, link, area }, config: { widgetFamily: family, runsInWidget: true }, Device: { locale: () => locale, screenSize: () => ({ width: 402, height: 874 }) }, Script: { setWidget() {}, complete() {} },
    FileManager: { local: () => ({ joinPath: (a, b) => a + b, cacheDirectory: () => '', documentsDirectory: () => '', writeString: (p, s) => { disk[p] = s; }, fileExists: p => p in disk, readString: p => disk[p] }) },
    Request: class { constructor(url) { this.url = url; } async loadJSON() { if (!online) throw Error('offline'); const a = answer(this.url, options); this.response = { statusCode: a ? 200 : 404 }; return a ?? {}; } } };
  for (const k of ['Color', 'Font', 'Point', 'Path', 'DrawContext', 'ListWidget', 'Rect']) env[k] = thing();
  env.Size = class { constructor(width, height) { Object.assign(this, { width, height }); } };
  await script(env);
  return { words, text: words.join(' | '), link: links.at(-1), disk };
}
// The Claude widget: nodes become plain objects
const node = type => (...a) => ({ type, a });
const claude = { Intl, console, widget: null, ...Object.fromEntries(['VStack', 'HStack', 'ZStack', 'Text', 'Icon', 'Rectangle', 'RoundedRectangle', 'Path', 'Button', 'Link', 'List', 'Header', 'Spacer'].map(k => [k, node(k)])) };
let served;
const kept = {};
claude.storage = { get: async (k, d) => kept[k] ?? d, set: async (k, v) => { kept[k] = v; } };
claude.fetch = async (url, init) => {
  if (url.endsWith(':batchGet')) { const d = answer('firestore/' + JSON.parse(init.body).documents[0].split('/').pop(), served); return { ok: true, status: 200, json: async () => [d ? { found: d } : { missing: 'x' }] }; }
  return { ok: true, status: 200, json: async () => answer(url, served) };
};
const code = read('claude-request.txt').match(/```js\n([\s\S]*?)\n```/)[1];
vm.runInNewContext(code, claude);
const words = n => Array.isArray(n) ? n.flatMap(words) : n?.type ? n.a.flatMap(words) : typeof n === 'string' ? [n] : [];
async function app(location, { family = 'medium', options, now = Date.now(), system = 'us' } = {}) {
  served = options;
  const [width, height] = { small: [162, 162], medium: [342, 162], large: [342, 358] }[family];
  const ctx = { settings: { location }, state: { f: null }, now, locale: 'en-US', timeZone: 'America/Boise', units: { system, temperature: 'fahrenheit' }, family, width, height };
  await claude.widget.load(ctx);
  return { ctx, f: ctx.state.f, text: words(claude.widget.render(ctx)).join(' | ') };
}

test('both widgets find every ski area by its own name', async () => {
  for (const g of REGIONS) for (const r of g.resorts) {
    const s = await scriptable(r.name), c = await app(r.name), id = r.id;
    assert.equal(s.link, `https://owenstef.github.io/snow-forecast/#${id}`, r.name);
    assert.deepEqual([...c.f.areas.map(a => a[0])], [id], r.name);
  }
});
test('names as people type them', async () => {
  for (const [typed, id] of [['mount rose', 'mt-rose'], ['Sierra at Tahoe', 'sierra-at-tahoe'], ['MONT SAINTE ANNE', 'mont-sainte-anne'], ['Mt Washington', 'mount-washington'], ['Mont Trémblant', 'mont-tremblant'], ['baker', 'mt-baker'], [' Alta, ', 'alta'], ['Vail, Colorado', 'vail'], ['Vail CO', 'vail'], ['Heavenly Ski Resort', 'heavenly'], ['Telluride, Colorado, USA', 'telluride'], ['Crystal Mountain', 'crystal-mountain'], ['Zermatt, Switzerland', 'zermatt']]) {
    assert.equal((await scriptable(typed)).link.split('#')[1], id, typed);
    assert.deepEqual([...(await app(typed)).f.areas.map(a => a[0])], [id], typed);
  }
});
test('typed names can be nearby towns and old names, and the widgets work without that list', async () => {
  const ski = new Set(REGIONS.flatMap(g => g.resorts.map(r => r.id))), show = async (typed, options) => [await scriptable(typed, { family: 'large', options }), await app(typed, { family: 'large', options })];
  for (const [id, list] of Object.entries(globalThis.Extras.NAMES)) if (ski.has(id)) for (const n of list) {
    const [s, c] = await show(n); assert.equal(s.link.split('#')[1], id, n); assert.deepEqual([...c.f.areas.map(a => a[0])], [id], n);
  }
  const [s, c] = await show('Girdwood, Alta'); assert.match(s.text, /Alyeska.*Alta/); assert.match(c.text, /Alyeska.*Alta/);
  for (const { text } of await show('Alta, Girdwood', { names: null })) assert.match(text, /Not found: Girdwood/);
});
test('only favorites show, and with none there is a prompt', async () => {
  for (const family of ['small', 'medium', 'large']) for (const { text } of [await app('', { family }), await scriptable(null, { family })]) {
    assert.match(text, /Show your favorites/); for (const g of REGIONS) for (const r of g.resorts) assert.ok(!text.includes(r.name), r.name);
  }
  for (const { text } of [await app('Alta', { family: 'large' }), await scriptable('Alta', { family: 'large' })]) assert.doesNotMatch(text, /Snowbird|Kirkwood/);
  for (const { text } of [await app('Alta, Vail, Utah', { family: 'large' }), await scriptable('Alta, Vail, Utah', { family: 'large' })]) {
    assert.match(text, /Alta.*Vail/); assert.doesNotMatch(text, /Snowbird|Not found/);
  }
});
test('favorites keep their order, however they are separated', async () => {
  for (const typed of ['Alta, Kirkwood, Vail', 'Alta; Kirkwood / Vail', 'Alta, Kirkwood and Vail', 'alta,,alta, kirkwood , vail,']) {
    assert.deepEqual([...(await app(typed)).f.areas.map(a => a[0])], ['alta', 'kirkwood', 'vail'], typed);
    assert.equal(JSON.parse(Object.values((await scriptable(typed)).disk)[0]).areas.map(a => a.id).join(), 'alta,kirkwood,vail', typed);
  }
});
test('a name that is not found is named', async () => {
  assert.match((await app('Alta, Kirkwod')).text, /Not found: Kirkwod/);
  assert.match((await scriptable('Alta, Kirkwod')).text, /Not found: Kirkwod/);
  for (const typed of ['xyzzy', 'Colorado', 'Ski areas']) for (const { text } of [await app(typed, { family: 'large' }), await scriptable(typed, { family: 'large' })]) {
    assert.match(text, /Show your favorites/, typed); assert.doesNotMatch(text, /Kirkwood|Next 5 days/, typed);
  }
});
test('an old forecast moves on with the calendar and says that it is old', async () => {
  const rising = { snow: n => n + 1 }, old = { all: { ...rising, first: -2 } }, ancient = { all: { ...rising, first: -5 } };
  for (const family of ['small', 'medium', 'large', 'accessoryRectangular']) assert.match((await scriptable('Alta', { family, options: old })).text, /2 days old/, family);
  assert.match((await scriptable('Alta', { options: ancient })).text, /too old/);
  assert.match((await app('Alta', { options: ancient })).text, /too old/);
  // One region that lags does not take the others with it
  const mixed = await app('Alta, Kirkwood', { options: { utah: { first: -5 } } });
  assert.match(mixed.text, /Kirkwood/); assert.match(mixed.text, /Too old: Alta/); assert.doesNotMatch(mixed.text, /Forecast too old/);
});
test('no snow, no connection and centimetres', async () => {
  const none = { all: { snow: () => 0 } };
  assert.match((await scriptable('Alta', { options: none })).text, /No snow expected/);
  assert.match((await app('Alta', { options: none })).text, /No snow expected/);
  const { disk } = await scriptable('Alta');
  assert.match((await scriptable('Alta', { online: false, disk })).text, /Alta/);
  assert.match((await scriptable('Alta', { online: false })).text, /No forecast yet/);
  assert.match((await scriptable('Alta', { locale: 'fr_CA' })).text, /cm/);
  assert.match((await app('Alta', { system: 'metric' })).text, /cm/);
});
test('one tap connects a widget to the stars on the site, with nothing typed', async () => {
  const link = w => JSON.stringify(claude.widget.render(w.ctx)).match(/#widget\/([a-z0-9]{24,40})"/)?.[1];
  const first = await app(''), code = link(first), s = await scriptable(null);
  assert.ok(code); assert.equal(link(await app('')), code, 'the code stays the same');
  assert.match(s.link, /#widget\/[a-z0-9]{24,40}$/);
  const options = { stars: c => c === code || s.link.endsWith(c) ? ['vail', 'gone-area', 'alta'] : null };
  for (const typed of ['', 'Ski areas']) assert.deepEqual([...(await app(typed, { options })).f.areas.map(a => a[0])], ['vail', 'alta']);
  const t = await scriptable(null, { options, disk: s.disk, family: 'large' });
  assert.match(t.text, /Vail.*Alta/); assert.match((await scriptable(null, { disk: t.disk, online: false })).text, /Vail/);
  // Names typed for one widget still win, and no stars yet is said so
  assert.deepEqual([...(await app('Kirkwood', { options })).f.areas.map(a => a[0])], ['kirkwood']);
  for (const { text } of [await app('', { options: { stars: () => [] } }), await scriptable(null, { options: { stars: () => [] } })]) assert.match(text, /No favorites yet/);
});
test('a copied Scriptable widget is connected, and has the names in case that fails', async () => {
  const o = { link: 'a'.repeat(26), area: 'Alta, Vail' };
  assert.match((await scriptable(null, { ...o, options: { stars: () => ['kirkwood'] } })).text, /Kirkwood/);
  assert.match((await scriptable(null, o)).text, /Alta/);
  assert.match((await scriptable(null, { area: 'Alta', options: { stars: () => ['kirkwood'] } })).text, /Alta/);
});
