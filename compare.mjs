import { REGIONS, MODELS } from './places.mjs';
const V = ['temperature_2m', 'precipitation', 'wind_speed_10m', 'wind_gusts_10m'];
const ask = async (R, tz, models) => {
  const r = await fetch('https://api.open-meteo.com/v1/forecast?' + new URLSearchParams({ latitude: R.map(r => r.lat).join(), longitude: R.map(r => r.lon).join(), elevation: R.map(r => Math.round(r.mid * .3048)).join(), hourly: V.join(), models: models.join(), timezone: tz, wind_speed_unit: 'mph', forecast_days: '16' }));
  const j = await r.json(), h = n => +r.headers.get('x-ratelimit-' + n);
  return { status: r.status, reason: j.reason, left: h('remaining'), window: h('window'), cost: r.headers.get('x-ratelimit-cost'), list: Array.isArray(j) ? j : [j] };
};
const show = (n, x) => console.log(n, 'status', x.status, x.reason || '', '| left', x.left, 'window', x.window, 'cost', x.cost);
const ids = MODELS.map(m => m.id), T = REGIONS.find(g => g.id === 'tahoe'), R = T.resorts.slice(0, 5);
show('probe 1', await ask([R[0]], T.tz, ['gfs_global']));
show('probe 2', await ask([R[0]], T.tz, ['gfs_global']));
const all = await ask(R, T.tz, ids); show('combined, 5 places x 11 models', all);
show('probe 3', await ask([R[0]], T.tz, ['gfs_global']));
let n = 0, bad = 0;
for (const m of ids) {
  const one = await ask(R, T.tz, [m]); show('alone ' + m, one);
  one.list.forEach((p, i) => V.forEach(v => p.hourly?.[v]?.forEach((x, k) => { n++; if (x !== all.list[i].hourly?.[`${v}_${m}`]?.[k]) bad++; })));
}
console.log('compared', n, 'values, different', bad);
for (const id of ['alaska', 'canada-alberta', 'canada-east', 'canada-bc']) {
  const g = REGIONS.find(x => x.id === id), x = await ask(g.resorts, g.tz, ids); show(id, x);
  if (x.status === 200) console.log('  models with values:', ids.filter(m => x.list.some(p => p.hourly['precipitation_' + m]?.some(v => v != null))).join(' '));
}
