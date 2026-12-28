// This winter's snowpack at a snow station, beside last winter and the normal. Plain functions, shared by the refresh, the page and the tests.
// file = data/season-REGION.json: { made, winter, places, stations }. A station's lists hold inches of water in the snow for each day
// from October 1 to June 30. February 29 is left out, so the same place in each list is the same date.
(() => {
const DAY = 864e5, START = Date.UTC(2001, 9, 1), DAYS = 273, MONTHS = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'];
const FIRSTS = [0, 31, 61, 92, 123, 151, 182, 212, 243]; // where each month begins
// The year a date's winter began in. From July to September that is the winter that just ended.
const winterOf = date => +date.slice(0, 4) - (+date.slice(5, 7) < 10);
const at = date => { const md = date.slice(5, 10); return md === '02-29' || md > '06-30' && md < '10-01' ? -1 : Math.round((Date.parse((md >= '10' ? 2001 : 2002) + '-' + md) - START) / DAY); };
const label = i => new Date(START + i * DAY).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' });
const middle = v => { const s = v.filter(x => x != null).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : null; };
// Snow water never changes by 8 inches in a few days, so a reading that far from the ones around it is a fault.
function clean(list) {
  const known = list.map((v, i) => [i, v]).filter(x => x[1] != null && x[1] >= 0), out = Array(list.length).fill(null);
  known.forEach(([i, v], k) => { if (Math.abs(v - middle(known.slice(Math.max(0, k - 3), k + 4).map(x => x[1]))) <= 8) out[i] = v; });
  return out;
}
const last = list => list.findLastIndex(v => v != null);
// One station's answer as three lists, or null when it has nothing for this winter.
function lists(values, winter) {
  const now = Array(DAYS).fill(null), before = Array(DAYS).fill(null), normal = Array(DAYS).fill(null);
  for (const v of values) {
    const i = at(v.date), y = winterOf(v.date);
    if (i < 0) continue;
    if (v.value != null) { if (y === winter) now[i] = v.value; else if (y === winter - 1) before[i] = v.value; }
    if (v.median != null) normal[i] = v.median;
  }
  const mine = clean(now), end = last(mine);
  return end < 0 ? null : { now: mine.slice(0, end + 1), last: clean(before), normal: normal.some(v => v != null) ? normal : null };
}
// How this winter compares, in words. Percentages of almost nothing say little, so small amounts get none.
function versus(a, b) {
  if (a == null || b == null) return null;
  if (Math.max(a, b) < 1 || Math.abs(a - b) < .3) return 'about the same as';
  if (b < 1) return 'more than';
  const p = Math.round((a / b - 1) * 100);
  return Math.abs(p) < 5 ? 'about the same as' : p >= 100 ? 'at least double' : `${Math.abs(p)}% ${p > 0 ? 'above' : 'below'}`;
}
function sentence(s) {
  const i = s.now.length - 1, a = versus(s.now[i], s.last[i]), b = versus(s.now[i], s.normal?.[i]);
  const parts = [a && `${a} last winter on this date`, b && `${b} normal`].filter(Boolean).join(', and ');
  return parts && `The water in the snow is ${parts}.`;
}
// Round steps for the scale, in the unit that is shown.
function ticks(top) {
  const step = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000].find(s => top / s <= 4) ?? 5000;
  return Array.from({ length: Math.max(1, Math.ceil(top / step - 1e-9)) + 1 }, (_, i) => i * step);
}
// A line broken where readings are missing.
function path(list, top, w, h) {
  let d = '', on = false;
  list.forEach((v, i) => { if (v == null) { on = false; return; } d += `${on ? 'L' : 'M'}${(i / (DAYS - 1) * w).toFixed(1)} ${(h - v / top * h).toFixed(1)}`; on = true; });
  return d;
}
// What each line reads on one day, as [key, name, value].
const rows = (s, winter, i) => [['now', `This winter`, s.now[i] ?? null], ['last', `Last winter`, s.last[i] ?? null], ...s.normal ? [['normal', 'Normal', s.normal[i] ?? null]] : []];
// f = how the page writes things: { water, ft, away, text, metric }.
function draw(file, id, f) {
  const p = file?.places[id], s = p && file.stations[p.station];
  if (!s) return '';
  const unit = f.metric ? 25.4 : 1, mx = Math.max(1, ...s.now, ...s.last, ...s.normal ?? []) * unit, T = ticks(mx), top = T.at(-1) / unit, W = 600, H = 200, i = s.now.length - 1;
  const y = v => (1 - v / T.at(-1)) * 100, x = i => i / (DAYS - 1) * 100, line = (k, list) => `<path class="${k}" d="${path(list, top, W, H)}" vector-effect="non-scaling-stroke"/>`;
  const old = Date.parse(file.made) - Date.parse(`${file.winter + (i >= 92)}-${new Date(START + i * DAY).toISOString().slice(5, 10)}`) > 4 * DAY, said = old ? '' : sentence(s);
  return `<h3>Beside last winter and normal</h3>${said ? `<p>${said}</p>` : ''}<div class="sea" data-season="${f.text(id)}">
 <div><b data-day>${label(i)}</b></div><div class="vs">${rows(s, file.winter, i).map(([k, name, v]) => `<div><span><i class="${k}"></i>${name}</span><b data-v="${k}">${f.water(v)}</b></div>`).join('')}</div>
 <div class="plot" role="img" aria-label="Water in the snow from October to June. ${f.text(rows(s, file.winter, i).map(([, n, v]) => `${n}: ${f.water(v)}`).join('. '))} on ${label(i)}. The table below has every month.">${T.map(t => `<u style="top:${y(t)}%"><em>${t}${t === T.at(-1) && !f.metric ? '″' : ''}</em></u>`).join('')}<div class="in"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true">${s.normal ? line('normal', s.normal) : ''}${line('last', s.last)}${line('now', s.now)}</svg><i class="dot" style="left:${x(i)}%;top:${y(s.now[i] * unit)}%"></i><i class="cur" style="left:${x(i)}%"></i></div></div>
 <div class="ax" aria-hidden="true">${FIRSTS.map((d, k) => `<span style="left:${x(d)}%">${MONTHS[k]}</span>`).join('')}</div></div>
<p class="s">Water in the snow at ${f.text(s.name)}, a government station at ${f.ft(+s.elevation)}, ${f.away(p.miles)}. It is not the resort's own report.${old ? ` The station has sent no reading since ${label(i)}.` : ''} ${s.normal ? 'Normal is the median: the middle of past years for each date.' : 'This station is too new to have a normal.'}</p>
<details><summary>Month by month</summary><table class="mon"><tr><th class="name">On</th>${rows(s, file.winter, 0).map(r => `<th>${r[1]}</th>`).join('')}</tr>${FIRSTS.slice(1).map(d => `<tr><td class="name">${label(d)}</td>${rows(s, file.winter, d).map(r => `<td>${f.water(r[2])}</td>`).join('')}</tr>`).join('')}</table></details>`;
}
// Shows the day under a finger or the pointer.
function point(el, clientX, file, f) {
  const s = file.stations[file.places[el.dataset.season].station], b = el.querySelector('.in').getBoundingClientRect(), i = Math.round(Math.min(1, Math.max(0, (clientX - b.left) / b.width)) * (DAYS - 1));
  el.querySelector('[data-day]').textContent = label(i); el.querySelector('.cur').style.left = i / (DAYS - 1) * 100 + '%';
  for (const [k, , v] of rows(s, file.winter, i)) el.querySelector(`[data-v=${k}]`).textContent = f.water(v);
}
globalThis.Season = { DAYS, winterOf, at, label, lists, versus, sentence, ticks, path, draw, point };
})();
