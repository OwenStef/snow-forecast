// Reads a lossless WebP picture into its exact red, green, blue and alpha values, without a canvas. To stop tracking, Safari, Brave and others can change
// colors a page reads back from a canvas, and one step of red in a height tile is 256 m. Written from the format's specification, RFC 9649.
const NEAR = '01 10 11 -11 02 20 12 -12 21 -21 22 -22 03 30 13 -13 31 -31 23 -23 32 -32 04 40 14 -14 41 -41 33 -33 24 -24 42 -42 05 34 -34 43 -43 50 15 -15 51 -51 25 -25 52 -52 44 -44 35 -35 53 -53 06 60 16 -16 61 -61 26 -26 62 -62 45 -45 54 -54 36 -36 63 -63 07 70 17 -17 55 -55 71 -71 46 -46 64 -64 27 -27 72 -72 37 -37 73 -73 56 -56 65 -65 80 47 -47 74 -74 81 82 66 -66 83 57 -57 75 -75 84 67 -67 76 -76 85 77 -77 86 87'.split(' ').map(s => { const y = +s.slice(-1), x = +s.slice(-2, -1); return [s[0] === '-' ? -x : x, y]; });
const ORDER = [17, 18, 0, 1, 2, 3, 4, 5, 16, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15], ROOT = 9;
export function webp(file) {
  const u = new Uint8Array(file), bad = () => { throw new Error('This is not a lossless WebP picture.'); }, word = i => u[i] | u[i + 1] << 8 | u[i + 2] << 16 | u[i + 3] << 24, name = i => String.fromCharCode(...u.subarray(i, i + 4));
  if (name(0) !== 'RIFF' || name(8) !== 'WEBP') bad();
  let p = 12; while (name(p) !== 'VP8L') { p += 8 + word(p + 4) + (word(p + 4) & 1); if (!(p < u.length)) bad(); }
  const end = p + 8 + word(p + 4); p += 8; if (end > u.length || u[p++] !== 0x2f) bad();
  let hold = 0, have = 0;
  const fill = n => { while (have < n) { hold |= (p < end ? u[p] : p > end + 8 ? bad() : 0) << have; p++; have += 8; } }; // n is 24 at most
  const bits = n => { if (!n) return 0; fill(n); const v = hold & (1 << n) - 1; hold >>>= n; have -= n; return v; };

  // A prefix code from the length of each symbol: a table for the first bits, and a slower walk for the few longer ones.
  const code = lengths => {
    const count = new Uint16Array(16), next = new Uint16Array(17), first = new Uint16Array(17); let used = 0, only = 0;
    lengths.forEach((l, s) => { if (l) { count[l]++; used++; only = s; } }); if (used < 2) return { only };
    for (let l = 1, c = 0, i = 0; l < 16; l++) { c = c + (l > 1 ? count[l - 1] : 0) << 1; first[l] = c; next[l] = i; i += count[l]; }
    const at = next.slice(), sorted = new Uint16Array(used), table = new Int32Array(1 << ROOT).fill(-1), c = first.slice();
    lengths.forEach((l, s) => { if (!l) return; sorted[at[l]++] = s; const v = c[l]++; if (l <= ROOT) { let r = 0; for (let i = 0; i < l; i++) r |= (v >> i & 1) << l - 1 - i; for (; r < 1 << ROOT; r += 1 << l) table[r] = s << 4 | l; } });
    return { table, sorted, count, first, next };
  };
  const symbol = c => {
    if (c.only != null) return c.only; fill(15); const t = c.table[hold & (1 << ROOT) - 1]; if (t >= 0) { const l = t & 15; hold >>>= l; have -= l; return t >> 4; }
    for (let l = 1, v = 0; l < 16; l++) { v = v << 1 | hold >>> l - 1 & 1; const k = v - c.first[l]; if (k >= 0 && k < c.count[l]) { hold >>>= l; have -= l; return c.sorted[c.next[l] + k]; } } return bad();
  };
  const readCode = size => {
    const L = new Uint8Array(size); if (bits(1)) { const two = bits(1), a = bits(bits(1) ? 8 : 1), b = two ? bits(8) : 0; if (a < size) L[a] = 1; if (two && b < size) L[b] = 1; return code(L); }
    const K = new Uint8Array(19), n = 4 + bits(4); for (let i = 0; i < n; i++) K[ORDER[i]] = bits(3);
    let left = size; if (bits(1)) { const b = 2 + 2 * bits(3); left = 2 + bits(b); } const k = code(K); let was = 8;
    for (let i = 0; i < size && left--;) { const s = symbol(k); if (s < 16) { L[i++] = s; if (s) was = s; } else { let r = s === 16 ? 3 + bits(2) : s === 17 ? 3 + bits(3) : 11 + bits(7); if (i + r > size) bad(); for (; r--;) L[i++] = s === 16 ? was : 0; } }
    return code(L);
  };
  const long = s => { if (s < 4) return s + 1; const e = s - 2 >> 1; return (2 + (s & 1) << e) + bits(e) + 1; };
  const image = (w, h, top) => {
    const c = bits(1) ? bits(4) : 0, cache = c ? new Uint32Array(1 << c) : null; let map = null, wide = 0, step = 0, groups = 1;
    if (top && bits(1)) { step = bits(3) + 2; wide = Math.ceil(w / (1 << step)); map = image(wide, Math.ceil(h / (1 << step))).map(v => v >>> 8 & 65535); for (const v of map) if (v >= groups) groups = v + 1; }
    const G = Array.from({ length: groups }, () => [280 + (c ? 1 << c : 0), 256, 256, 256, 40].map(readCode)), o = new Uint32Array(w * h), mask = map ? (1 << step) - 1 : -1; let g = G[0];
    const keep = v => { if (c) cache[Math.imul(0x1e35a7bd, v) >>> 32 - c] = v; };
    for (let i = 0, x = 0, y = 0; i < o.length;) {
      if (map && !(x & mask)) g = G[map[(y >> step) * wide + (x >> step)]];
      const s = symbol(g[0]);
      if (s < 256) { const r = symbol(g[1]), b = symbol(g[2]), a = symbol(g[3]); keep(o[i++] = (a << 24 | r << 16 | s << 8 | b) >>> 0); if (++x === w) x = 0, y++; }
      else if (s < 280) {
        let n = long(s - 256), d = long(symbol(g[4])); if (d > 120) d -= 120; else { const [a, b] = NEAR[d - 1]; d = Math.max(1, a + b * w); }
        if (d > i || i + n > o.length) bad(); for (; n--; i++) { keep(o[i] = o[i - d]); if (++x === w) x = 0, y++; } if (map) g = G[map[Math.min(map.length - 1, (y >> step) * wide + (x >> step))]];
      } else { keep(o[i++] = cache[s - 280]); if (++x === w) x = 0, y++; }
    }
    return o;
  };

  const W = bits(14) + 1, H = bits(14) + 1; bits(4); let w = W; const undo = [];
  while (bits(1)) {
    const t = bits(2);
    if (t < 2) { const step = bits(3) + 2, wide = Math.ceil(w / (1 << step)), m = image(wide, Math.ceil(H / (1 << step))), at = w; undo.push(o => t ? recolor(o, at, m, step, wide) : predict(o, at, m, step, wide)); }
    else if (t === 2) undo.push(o => { for (let i = 0; i < o.length; i++) { const v = o[i], g = v >>> 8 & 255; o[i] = (v & 0xff00ff00 | (v & 0xff00ff) + (g << 16 | g) & 0xff00ff) >>> 0; } return o; });
    else {
      const n = bits(8) + 1, C = image(n, 1); for (let i = 1; i < n; i++) C[i] = add(C[i], C[i - 1]); const b = n <= 2 ? 3 : n <= 4 ? 2 : n <= 16 ? 1 : 0, at = w, thin = Math.ceil(w / (1 << b)), each = 8 >> b; w = thin;
      undo.push(o => { const q = new Uint32Array(at * H); for (let y = 0; y < H; y++) for (let x = 0; x < at; x++) q[y * at + x] = C[(o[y * thin + (x >> b)] >>> 8 & 255) >> (x & (1 << b) - 1) * each & (1 << each) - 1] ?? 0; return q; });
    }
  }
  let o = image(w, H, true); for (const f of undo.reverse()) o = f(o);
  const rgba = new Uint8Array(W * H * 4); for (let i = 0, k = 0; i < o.length; i++) { const v = o[i]; rgba[k++] = v >>> 16; rgba[k++] = v >>> 8; rgba[k++] = v; rgba[k++] = v >>> 24; }
  return { width: W, height: H, data: rgba };
}
const add = (a, b) => ((a & 0xff00ff00) + (b & 0xff00ff00) & 0xff00ff00 | (a & 0xff00ff) + (b & 0xff00ff) & 0xff00ff) >>> 0;
const half = (a, b) => (((a ^ b) & 0xfefefefe) >>> 1) + (a & b) >>> 0, clip = v => v < 0 ? 0 : v > 255 ? 255 : v;
const each = f => (a, b, c) => { let v = 0; for (let s = 0; s < 32; s += 8) v |= clip(f(a >>> s & 255, b >>> s & 255, c >>> s & 255)) << s; return v >>> 0; };
const full = each((a, b, c) => a + b - c), partly = each((a, b) => a + Math.trunc((a - b) / 2));
const nearer = (l, t, c) => { let d = 0; for (let s = 0; s < 32; s += 8) { const q = c >>> s & 255; d += Math.abs((t >>> s & 255) - q) - Math.abs((l >>> s & 255) - q); } return d < 0 ? l : t; };
function predict(o, w, m, step, wide) {
  for (let i = 0, y = 0; i < o.length; y++) for (let x = 0; x < w; x++, i++) {
    let v; if (!y) v = x ? o[i - 1] : 0xff000000; else if (!x) v = o[i - w]; else {
      const l = o[i - 1], t = o[i - w], r = o[i - w + 1], c = o[i - w - 1];
      switch (m[(y >> step) * wide + (x >> step)] >>> 8 & 15) {
        case 1: v = l; break; case 2: v = t; break; case 3: v = r; break; case 4: v = c; break; case 5: v = half(half(l, r), t); break; case 6: v = half(l, c); break; case 7: v = half(l, t); break;
        case 8: v = half(c, t); break; case 9: v = half(t, r); break; case 10: v = half(half(l, c), half(t, r)); break; case 11: v = nearer(l, t, c); break; case 12: v = full(l, t, c); break; case 13: v = partly(half(l, t), c, 0); break; default: v = 0xff000000;
      }
    }
    o[i] = add(o[i], v);
  }
  return o;
}
function recolor(o, w, m, step, wide) {
  const s = v => v << 24 >> 24;
  for (let i = 0, y = 0; i < o.length; y++) for (let x = 0; x < w; x++, i++) { const k = m[(y >> step) * wide + (x >> step)], v = o[i], g = s(v >>> 8), r = (v >>> 16) + (s(k) * g >> 5) & 255, b = v + (s(k >>> 8) * g >> 5) + (s(k >>> 16) * s(r) >> 5) & 255; o[i] = (v & 0xff00ff00 | r << 16 | b) >>> 0; }
  return o;
}
