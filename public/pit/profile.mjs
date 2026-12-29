// Draws a snow profile the way SWAG asks for (Snow, Weather, and Avalanches: Observation Guidelines, American Avalanche Association,
// "Graphical Snow Profile Representation"): heights to scale with 0 at the ground, hand hardness as bars from the right, snow temperature
// as a curve joined to the air above by a dashed line, symbols for the grains, and grain size and density in a table beside them. Units are
// cm, mm, kg/m3 and C for everyone. Hardness steps are equally wide, which SWAG allows where layers are soft. Our own drawings of the grain
// symbols, in the colors of the International Classification for Seasonal Snow on the Ground (ICSSG, 2009).
// code: [name, color, symbol in a 12 by 12 box]
const dot = 'fill="#0c2036" stroke="none"';
export const FORMS = {
  PP: ['New snow', '#00ff00', '<path d="M6 1v10M1 6h10"/>'], DF: ['Broken new snow', '#228b22', '<path d="M1.5 10.5l9-9"/>'],
  RG: ['Rounded grains', '#ffb6c1', `<circle cx="6" cy="6" r="3.6" ${dot}/>`], FC: ['Facets', '#add8e6', '<path d="M1.8 1.8h8.4v8.4H1.8z"/>'],
  FCxr: ['Rounding facets', '#add8e6', '<path d="M2 11V5a4 4 0 0 1 8 0v6zM2 6.5h8"/>'], DH: ['Depth hoar', '#0000ff', '<path d="M1.5 10.5L6 1.5l4.5 9"/>'],
  SH: ['Surface hoar', '#ff00ff', '<path d="M1.5 1.5L6 10.5l4.5-9"/>'], MF: ['Melt forms', '#ff0000', '<circle cx="6" cy="6" r="4.4"/>'],
  MFcr: ['Melt-freeze crust', '#ff0000', '<path d="M6 3.2A3.6 3.6 0 1 0 6 8.8A3.6 3.6 0 1 0 6 3.2"/><circle cx="3.2" cy="6" r="1.3"/>'], IF: ['Ice', '#00ffff', `<path d="M1 3.5h10v5H1z" ${dot}/>`],
};
// The main form, and a second one when it is a good part of the layer. pp and ice = the share SNOWPACK itself calls new snow and ice.
export function form({ kind, pp, ice }) {
  if (kind === 'N') return pp == null || pp >= .75 ? ['PP'] : pp >= .5 ? ['PP', 'DF'] : pp >= .25 ? ['DF', 'PP'] : ['DF'];
  return [kind === 'C' ? ice >= .5 ? 'IF' : 'MFcr' : { R: 'RG', X: 'FCxr', F: 'FC', D: 'DH', S: 'SH', M: 'MF' }[kind] ?? 'PP'];
}
export const color = l => FORMS[form(l)[0]][1];
const STEPS = ['F', '4F', '1F', 'P', 'K', 'I'], third = v => Math.round(Math.min(6, Math.max(1, v)) * 3) / 3;
// 2.3 is 4F+, 2.7 is 1F-: SWAG's plus and minus, the harder and softer side of a step.
export const hand = v => { const t = third(v), n = Math.round(t); return STEPS[n - 1] + (t - n > .1 ? '+' : n - t > .1 ? '−' : ''); };
// To the nearest half millimeter, and finer for fine grains.
export const grain = mm => mm < .2 ? '0.1' : mm < .4 ? '0.3' : (Math.max(1, Math.round(mm * 2)) / 2).toFixed(1);
export const water = pct => pct == null ? '' : pct < .1 ? 'D' : pct < 3 ? 'M' : pct < 8 ? 'W' : pct < 15 ? 'V' : 'S';
export const dense = v => v == null ? '' : String(Math.round(v / 10) * 10);
export const symbol = (code, x, y, size = 12) => `<g transform="translate(${x} ${y}) scale(${size / 12})" fill="none" stroke="#0c2036" stroke-width="1.5">${FORMS[code][2]}</g>`;
export const swatch = code => `<svg class="grain" viewBox="0 0 34 18" aria-hidden="true"><rect width="12" height="18" fill="${FORMS[code][1]}" stroke="#0c2036" stroke-width=".6"/>${symbol(code, 18, 3)}</svg>`;
// Rows of the table at least `least` high, each as close to its layer as the others let it be.
export function rows(tops, bottom, least) {
  const t = [...tops]; for (let i = 1; i < t.length; i++) t[i] = Math.max(t[i], t[i - 1] + least);
  for (let i = t.length - 1, end = bottom; i > 0; i--) end = t[i] = Math.min(t[i], end - least);
  return t;
}
const LEFT = 30, RIGHT = 196, TABLE = 212, W = 380, ROW = 16, HEAD = 62, AIR = 24;
const COLS = { water: 219, form: 244, size: 276, rho: 305, note: 352 };
// layers: from the top, in cm down. temps: [[cm above the ground, C]]. air [C]. head: lines of text over it. notes: [{ at, row, n, text }], the weak
// layers. mine: [{ at, text }], what the skier found.
export function profile({ layers: L, temps, air, head = [], notes = [], mine = [], label }) {
  const H = L.at(-1).bottom, h = Math.max(380, L.length * ROW), box = HEAD + 14, top = box + AIR, end = top + h, wide = RIGHT - LEFT, y = d => top + d / H * h, n = v => v.toFixed(1), len = v => third(v) / 6 * wide;
  const T = [...(temps ?? []).map(t => t[1]), ...(air == null ? [] : [air])], cold = Math.min(-1, ...T), step = cold >= -10 ? 2 : cold >= -30 ? 5 : 10, low = -Math.max(10, step === 5 ? 20 : 0, Math.ceil(-cold / step) * step), high = Math.max(0, Math.ceil(Math.max(0, ...T) / step) * step), tx = c => RIGHT - (high - c) / (high - low) * wide;
  let s = `<rect width="${W}" height="${end + 38}" rx="10" fill="#fff"/>`;
  head.forEach((t, i) => { s += `<text x="10" y="${18 + i * 15}"${i ? ' class="soft"' : ' class="bold"'}>${t}</text>`; });
  for (const l of L) s += `<rect x="${n(RIGHT - len(l.hard))}" y="${n(y(l.top))}" width="${n(len(l.hard))}" height="${n(Math.max(.8, y(l.bottom) - y(l.top)))}" fill="${color(l)}" stroke="#0c2036" stroke-width=".7"/>`;
  STEPS.forEach((c, i) => { const x = RIGHT - (i + 1) / 6 * wide; s += `<path d="M${n(x)} ${top}V${end}" stroke="#0c2036" stroke-opacity=".22" stroke-dasharray="1 3"/><text x="${n(x)}" y="${end + 14}" text-anchor="${i === 5 ? 'start' : 'middle'}">${c}</text>`; });
  for (let c = low; c <= high; c += step) s += `<path d="M${n(tx(c))} ${box}v4" stroke="#0c2036"/><text class="soft" x="${n(tx(c))}" y="${box - 4}" text-anchor="middle">${String(c).replace('-', '−')}${c === high ? '°C' : ''}</text>`;
  const every = [5, 10, 20, 25, 50, 100].find(v => H / v <= 10) ?? 200; for (let v = 0; v <= H; v += every) if (H - v > every * .35 || !v) s += `<path d="M${LEFT - 4} ${n(y(H - v))}h4" stroke="#0c2036"/><text x="${LEFT - 6}" y="${n(y(H - v) + 4)}" text-anchor="end">${v}</text>`;
  s += `<path d="M${LEFT - 4} ${top}h4" stroke="#0c2036"/><text class="bold" x="${LEFT - 6}" y="${top + 4}" text-anchor="end">${Math.round(H)}</text><text class="soft" x="${LEFT - 6}" y="${top - 9}" text-anchor="end">cm</text>`;
  s += `<path d="M${LEFT} ${top}H${RIGHT}" stroke="#0c2036"/><path d="M${LEFT} ${box}H${RIGHT}V${end}H${LEFT}z" fill="none" stroke="#0c2036"/>`;
  // The table: a line from each layer's edge to its row, then its numbers.
  const at = rows(L.map(l => y(l.top)), end, ROW);
  for (const [k, words] of Object.entries({ water: ['θ', ''], form: ['F', 'grain'], size: ['E', 'mm'], rho: ['ρ', 'kg/m³'], note: ['Buried', ''] })) s += `<text class="bold" x="${COLS[k]}" y="${top - 19}" text-anchor="middle">${words[0]}</text><text class="soft" x="${COLS[k]}" y="${top - 6}" text-anchor="middle">${words[1]}</text>`;
  L.forEach((l, i) => {
    const m = (at[i] + (at[i + 1] ?? end)) / 2, [a, b] = form(l), cell = (k, t, c = '') => t ? `<text${c} x="${COLS[k]}" y="${n(m + 4)}" text-anchor="middle">${t}</text>` : '';
    s += `<path d="M${RIGHT} ${n(y(l.top))}L${TABLE} ${n(at[i])}H${W - 6}" fill="none" stroke="#0c2036" stroke-opacity=".35" stroke-width=".7"/>${b ? symbol(a, COLS.form - 15, m - 5.5, 11) + `<text x="${COLS.form + 8}" y="${n(m + 4)}" text-anchor="middle">( &#160; )</text>` + symbol(b, COLS.form + 4, m - 4, 8) : symbol(a, COLS.form - 6, m - 6)}${cell('water', water(l.wet))}${cell('size', l.size == null ? '' : grain(l.size))}${cell('rho', dense(l.rho), ' class="bold"')}`;
    const own = notes.filter(o => o.row === i); s += cell('note', own.length > 1 ? own.map(o => o.n).join(', ') : own[0] && `${own[0].n}: ${own[0].text}`);
  });
  s += `<path d="M${RIGHT} ${end}H${W - 6}" stroke="#0c2036" stroke-opacity=".35" stroke-width=".7"/>`;
  const curve = (temps ?? []).map(([up, c]) => `${n(tx(c))} ${n(y(H - up))}`); // from the ground up
  if (curve.length > 1) for (const [w, c] of [[5, '#fff'], [2, '#0c2036']]) s += `<path d="M${curve.join('L')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`;
  if (air != null) { const x = tx(air), ay = box + 9; if (curve.length) s += `<path d="M${curve.at(-1)}L${n(x)} ${ay}" stroke="#0c2036" stroke-width="1.5" stroke-dasharray="3 3"/>`; s += `<circle cx="${n(x)}" cy="${ay}" r="3" fill="#0c2036"/>`; }
  for (const o of notes) s += `<path d="M${LEFT + 14} ${n(y(Math.min(o.at, H)))}H${RIGHT}" stroke="#0c2036" stroke-dasharray="5 3"/><circle cx="${LEFT + 10}" cy="${n(y(Math.min(o.at, H)))}" r="7.5" fill="#0c2036"/><text class="on" x="${LEFT + 10}" y="${n(y(Math.min(o.at, H)) + 4)}" text-anchor="middle">${o.n}</text>`;
  for (const o of mine) { const a = y(Math.min(o.at, H)); s += `<path d="M${LEFT} ${n(a)}H${RIGHT}" stroke="#cb2f22" stroke-width="2.5" stroke-dasharray="6 4"/><text class="own" x="${LEFT + 22}" y="${n(a - 5)}">${o.text}</text>`; }
  return `<svg class="profile" viewBox="0 0 ${W} ${end + 38}" role="img" aria-label="${label}">${s}<text class="soft" x="${RIGHT}" y="${end + 29}" text-anchor="end">Hand hardness</text></svg>`;
}
