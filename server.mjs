// Serves the page and refreshes the forecasts when they are over 3 hours old. Only regions someone opens are fetched.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { networkInterfaces } from 'node:os';
import { avalanche } from './avalanche.mjs';
import { build, get, shared, summary, REGIONS } from './engine.mjs';
import { spotsFile } from './spots.mjs';
import { worldWarnings } from './world-warnings.mjs';
import './public/extras.js';
const PORT = +process.env.PORT || 8080, MAX_AGE = 3 * 3600e3, cache = {};
const list = () => JSON.stringify(REGIONS.map(g => summary(g, cache[g.id]?.data && JSON.parse(cache[g.id].data))));
const fresh = region => {
  const c = cache[region.id] ??= { at: 0 };
  if (Date.now() - c.at < MAX_AGE) return c.data;
  c.busy ??= build(region, shared(), console.error).then(({ hours, evening, ...d }) => { c.at = Date.now(); c.hours = JSON.stringify(hours); return c.data = JSON.stringify(d); }).finally(() => { c.busy = null; });
  if (!c.data) return c.busy;
  c.busy.catch(console.error); // show the old one now, the new one next time
  return c.data;
};
let zones = { at: 0 }, winter = { at: 0 };
const warnings = async () => {
  if (Date.now() - winter.at > MAX_AGE) winter = { at: Date.now(), data: JSON.stringify(await worldWarnings(get)) };
  return winter.data;
};
const danger = async () => {
  if (Date.now() - zones.at > MAX_AGE / 3) zones = { at: Date.now(), data: JSON.stringify(await avalanche(REGIONS, shared())) };
  return zones.data;
};
createServer(async (q, s) => {
  const path = q.url.split('?')[0];
  try {
    const region = REGIONS.find(g => path === `/data/${g.id}.json`), hourly = REGIONS.find(g => path === `/data/hours-${g.id}.json`), json = { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' };
    if (path === '/data/regions.json') s.writeHead(200, json).end(list());
    else if (path === '/data/names.json') s.writeHead(200, json).end(JSON.stringify(globalThis.Extras.NAMES));
    else if (path === '/data/avalanche.json') s.writeHead(200, json).end(await danger());
    else if (path === '/data/warnings.json') s.writeHead(200, json).end(await warnings());
    else if (path === '/data/spots.json') s.writeHead(200, json).end(JSON.stringify(spotsFile(REGIONS)));
    else if (region) { const body = await fresh(region); s.writeHead(200, json).end(body); }
    else if (hourly) { await fresh(hourly); s.writeHead(200, json).end(cache[hourly.id].hours); }
    else if (path === '/' || path === '/index.html') s.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(await readFile(new URL('./public/index.html', import.meta.url)));
    else if (['/extras.js', '/passes.js', '/cats.js', '/avalanche.js', '/hours.js', '/account.js', '/alerts.js', '/fell.js', '/season.js', '/roads.js', '/morning.js', '/snowpack.js', '/forecasters.js', '/methods.js', '/widget-link.js', '/leaflet.js', '/maps.js', '/map-sources.js', '/sw.js'].includes(path)) s.writeHead(200, { 'Content-Type': 'text/javascript' }).end(await readFile(new URL('./public' + path, import.meta.url)));
    else if (path === '/pit') s.writeHead(301, { Location: '/pit/' }).end();
    else if (/^\/pit\/([\w-]+\.\w+)?$/.test(path)) { const file = path === '/pit/' ? '/pit/index.html' : path, body = await readFile(new URL('./public' + file, import.meta.url)).catch(() => null); body ? s.writeHead(200, { 'Content-Type': { html: 'text/html; charset=utf-8', css: 'text/css', mjs: 'text/javascript', json: 'application/json', wasm: 'application/wasm' }[file.split('.').pop()] ?? 'text/plain; charset=utf-8' }).end(body) : s.writeHead(404).end('Not found'); }
    else if (path === '/leaflet.css' || path === '/maps.css') s.writeHead(200, { 'Content-Type': 'text/css' }).end(await readFile(new URL('./public' + path, import.meta.url)));
    else if (path === '/map-lines.json') s.writeHead(200, { 'Content-Type': 'application/json' }).end(await readFile(new URL('./public/map-lines.json', import.meta.url)));
    else if (path === '/manifest.json') s.writeHead(200, { 'Content-Type': 'application/json' }).end(await readFile(new URL('./public/manifest.json', import.meta.url)));
    else if (path === '/icon.png') s.writeHead(200, { 'Content-Type': 'image/png' }).end(await readFile(new URL('./public/icon.png', import.meta.url)));
    else s.writeHead(404).end('Not found');
  } catch (e) { console.error(e); s.writeHead(502).end('Forecasts could not be loaded'); }
}).listen(PORT, () => {
  console.log(`On this computer: http://localhost:${PORT}`);
  for (const n of Object.values(networkInterfaces()).flat()) if (n.family === 'IPv4' && !n.internal) console.log(`On your phone, same Wi-Fi: http://${n.address}:${PORT}`);
});
