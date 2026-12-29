// The opening view of a trail map: the mountain as a picture in winter, like the painted map a ski area hands out, that turns under a finger.
// Heights are Mapterhorn's, trees come from trees/ID.webp (research/ski-maps/scripts/trees.py) and the runs from runs/ID.json. It needs WebGL 2.
import { load } from './pit/shade.mjs?v=2';
export const CREDIT = 'Trees: <a href="https://esa-worldcover.org">© ESA WorldCover project 2021 / Contains modified Copernicus Sentinel data (2021) processed by ESA WorldCover consortium</a>';
const TALL = 1.25, G = 640, WORLD = 40075016.68, D = Math.PI / 180, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), soft = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
let boxes; const box = id => (boxes ??= fetch('trees/boxes.json?v=1').then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).catch(e => { boxes = null; throw e; })).then(b => b[id]);
export const flat = ([la, lo]) => [(lo + 180) / 360, .5 - Math.log(Math.tan(Math.PI / 4 + la * D / 2)) / 2 / Math.PI];

// The camera looks along the compass direction `yaw`, down by `tip`, at a spot `far` meters ahead. Meters east, north and up from the middle of the box.
export function camera({ yaw, tip, far, at, wide, high }) {
  const s = Math.sin(yaw), c = Math.cos(yaw), S = Math.sin(tip), C = Math.cos(tip), F = [s * C, c * C, -S], R = [c, -s, 0], U = [s * S, c * S, C], eye = at.map((v, i) => v - F[i] * far), k = 1 / Math.tan(15 * D), near = far * .08, end = far * 5;
  return { F, R, U, eye, P: [k * Math.min(high / wide, 1), k * Math.min(1, wide / high), (end + near) / (end - near), 2 * end * near / (end - near)], see(p) { const x = p[0] - eye[0], y = p[1] - eye[1], z = p[2] - eye[2], w = F[0] * x + F[1] * y + F[2] * z; return [(1 + (R[0] * x + R[1] * y) * this.P[0] / w) * wide / 2, (1 - (U[0] * x + U[1] * y + U[2] * z) * this.P[1] / w) * high / 2, w]; } };
}
// The direction to look from which the most of the runs can be seen, best from below. up(x, y) is the height of the ground.
export function front(points, fall, up, side) {
  let best = 0, most = -1; const T = Math.tan(30 * D);
  for (let i = 0; i < 24; i++) {
    const a = i * 15 * D, s = Math.sin(a), c = Math.cos(a); let n = 0;
    for (const [x, y, z] of points) { let ok = 1; for (let d = side / 60; d < side * .5; d *= 1.18) if (up(x - s * d, y - c * d) > z + 15 + d * T) { ok = 0; break; } n += ok; }
    const v = n / points.length - .35 * (fall[0] * s + fall[1] * c); if (v > most) { most = v; best = a; }
  }
  return best;
}

const HEAD = `#version 300 es
precision highp float;`, SEE = `uniform vec3 F,R,U,eye;uniform vec4 P;uniform float side;out float fade;out float haze;
vec4 see(vec3 p,float lift){vec3 q=p-eye;float w=dot(F,q),v=max(w-lift,w*.5);fade=1.-smoothstep(.37,.495,length(p.xy)/side);haze=clamp((w-length(eye)*.95)/side*.55,0.,.6);return vec4(dot(R,q)*P.x,dot(U,q)*P.y,(P.z*v-P.w)/v*w,w);}`,
  TONE = `in float fade;in float haze;uniform vec3 dusk,air;out vec4 o;void tone(vec3 c,float a){a*=fade;o=vec4(mix(c*dusk,air,haze)*a,a);}`;
const GROUND = [`${HEAD}${SEE}in vec3 p;out vec2 uv;void main(){uv=vec2(p.x/side+.5,.5-p.y/side);gl_Position=see(p,0.);}`, `${HEAD}${TONE}in vec2 uv;uniform sampler2D T;void main(){tone(texture(T,uv).rgb,1.);}`];
const TREES = [`${HEAD}${SEE}in vec3 p;in vec2 k;uniform float size,tall;out vec2 q;void main(){float h=size*(.75+.5*k.x);gl_Position=see(p+vec3(0,0,h*.46),0.);gl_PointSize=h*P.y*tall*.5/gl_Position.w;q=k;}`,
  `${HEAD}${TONE}in vec2 q;void main(){vec2 c=gl_PointCoord;float x=c.x-.5,t=c.y*3.6,r=fract(t),b=(.05+.33*c.y)*(.62+.38*r);if(c.y>.97)discard;float a=smoothstep(b+.03,b-.03,abs(x));if(a<.2)discard;float lit=.5-x/b*.5;vec3 g=mix(vec3(.10,.25,.26),vec3(.27,.47,.39),lit*q.y)+q.x*.035;float w=smoothstep(.55,.1,r)*smoothstep(.25,.8,lit)*(.35+.5*q.y);tone(mix(g,vec3(.93,.96,1.),w),a);}`];
// A line is two triangles for each step, made as wide as it should be on the screen
const LINES = [`${HEAD}${SEE}in vec3 a,b;in vec2 c;in vec4 ink;in float run;uniform vec2 px;uniform float wide,lift;out vec4 k;out float along;out float off;void main(){vec4 A=see(a,lift),B=see(b,lift);vec2 d=(B.xy/B.w-A.xy/A.w)*px;d=length(d)<.01?vec2(1,0):normalize(d);float w=ink.a*wide;vec4 q=c.x<.5?A:B;q.xy+=(vec2(-d.y,d.x)*c.y*w+d*(c.x*2.-1.)*w*.35)/px*q.w;gl_Position=q;k=ink;along=run;off=c.y;}`,
  `${HEAD}${TONE}in vec4 k;in float along;in float off;uniform float edge;uniform float step;void main(){vec3 c=k.rgb;if(edge>.5)c=vec3(1.);else if(along>=0.&&fract(along/step)>.72)c=vec3(1.);o=vec4(c,1.)*fade;}`];
const program = (g, [v, f]) => { const p = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, v], [g.FRAGMENT_SHADER, f]]) { const x = g.createShader(t); g.shaderSource(x, s); g.compileShader(x); g.attachShader(p, x); } g.linkProgram(p); if (!g.getProgramParameter(p, g.LINK_STATUS) && !g.isContextLost()) throw Error(g.getProgramInfoLog(p) || 'shader'); const u = {}; return { p, u: n => u[n] ??= g.getUniformLocation(p, n) }; };
const shape = (g, prog, data, parts, stride) => { const v = g.createVertexArray(); g.bindVertexArray(v); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW); let o = 0; for (const [n, k] of parts) { const l = g.getAttribLocation(prog.p, n); if (l >= 0) { g.enableVertexAttribArray(l); g.vertexAttribPointer(l, k, g.FLOAT, false, stride * 4, o * 4); } o += k; } return v; };

async function heights([x0, y0, s]) { // G by G heights in meters over the box
  const z = clamp(Math.floor(Math.log2(1100 / 512 / s)), 6, 14), n = 2 ** z * 512, X = Math.floor(x0 * n / 512), Y = Math.floor(y0 * n / 512), X1 = Math.floor((x0 + s) * n / 512), Y1 = Math.floor((y0 + s) * n / 512), T = new Map(), jobs = [];
  for (let y = Y; y <= Y1; y++) for (let x = X; x <= X1; x++) jobs.push(load(z, x, y).then(t => T.set(x + '/' + y, t))); await Promise.all(jobs);
  const at = (x, y) => { x = clamp(x, X * 512, X1 * 512 + 511); y = clamp(y, Y * 512, Y1 * 512 + 511); return T.get((x >> 9) + '/' + (y >> 9))[(y & 511) * 512 + (x & 511)]; }, H = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) { const x = (x0 + s * i / (G - 1)) * n - .5, y = (y0 + s * j / (G - 1)) * n - .5, a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; H[j * G + i] = (at(a, b) * (1 - u) + at(a + 1, b) * u) * (1 - v) + (at(a, b + 1) * (1 - u) + at(a + 1, b + 1) * u) * v; }
  return H;
}
const mask = (n, draw) => { const c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d', { willReadFrequently: true }); draw(x, n); return x.getImageData(0, 0, n, n).data; };
// The colors of the ground: snow in the sun and blue shade, darker under trees. sun is where the light comes from.
function paint(H, cell, sun, wood, park) {
  const p = new ImageData(G, G), L = new Float32Array(G * G), sx = Math.sin(sun), sy = -Math.cos(sun), slope = Math.tan(27 * D);
  for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) {
    const i = y * G + x, gx = (H[y * G + Math.min(G - 1, x + 1)] - H[y * G + Math.max(0, x - 1)]) / 2 / cell * TALL, gy = (H[Math.min(G - 1, y + 1) * G + x] - H[Math.max(0, y - 1) * G + x]) / 2 / cell * TALL; let l = (.5 - .86 * (gx * sx + gy * sy)) / Math.sqrt(1 + gx * gx + gy * gy), hid = 0;
    for (let d = 2; d < 150; d = d * 1.16 + .6) { const a = Math.round(x + sx * d), b = Math.round(y + sy * d); if (a < 0 || b < 0 || a >= G || b >= G) break; const over = (H[b * G + a] - H[i]) * TALL - d * cell * slope; if (over > 0) { hid = Math.max(hid, Math.min(1, over / (4 + d * cell * .06))); if (hid === 1) break; } }
    l = soft(.02, .86, l) * (1 - .55 * hid); L[i] = l; const w = wood[i * 4] / 255 * .62, q = park[i * 4 + 3] / 255, k = i * 4, c = [146 + 108 * l, 176 + 78 * l, 222 + 33 * l], t = [62 + 58 * l, 92 + 60 * l, 108 + 54 * l];
    for (let j = 0; j < 3; j++) p.data[k + j] = (c[j] + (t[j] - c[j]) * w) * (1 - q * .22) + park[k + j] * q * .22; p.data[k + 3] = 255;
  }
  return { p, L };
}

// runs and lifts as trail-map.mjs unpacks them: P = lines of [lat, lon]. o: id, runs, lifts, color(run), two(run), name(lift), tap(run, lift, x, y), dark(), lost()
export async function scene(host, o) {
  const B = await box(o.id); if (!B) throw Error('No trees'); const canvas = document.createElement('canvas'), g = canvas.getContext('webgl2', { antialias: true, alpha: true, premultipliedAlpha: true }); if (!g) throw Error('No WebGL');
  const drop = () => g.getExtension('WEBGL_lose_context')?.loseContext(), wood = new Image; wood.src = `trees/${o.id}.webp?v=1`;
  let H; try { [H] = await Promise.all([heights(B), wood.decode()]); } catch (e) { drop(); throw e; } if (!host.isConnected) { drop(); return null; }
  const side = B[2] * WORLD * Math.cos(Math.atan(Math.sinh(Math.PI * (1 - 2 * (B[1] + B[2] / 2))))), cell = side / (G - 1); let sum = 0; for (const h of H) sum += h; const mean = sum / H.length;
  const up = (x, y) => { const a = clamp((x / side + .5) * (G - 1), 0, G - 1.001), b = clamp((.5 - y / side) * (G - 1), 0, G - 1.001), i = a | 0, j = b | 0, u = a - i, v = b - j, k = j * G + i; return ((H[k] * (1 - u) + H[k + 1] * u) * (1 - v) + (H[k + G] * (1 - u) + H[k + G + 1] * u) * v - mean) * TALL; };
  const put = p => { const [x, y] = flat(p); return [((x - B[0]) / B[2] - .5) * side, (.5 - (y - B[1]) / B[2]) * side]; };
  // Lines follow the ground; a lift hangs above it
  const lay = (p, over) => { const q = p.map(put), out = []; for (let i = 0; i < q.length; i++) { const [x, y] = q[i], [a, b] = q[i + 1] ?? q[i], n = Math.max(1, Math.ceil(Math.hypot(a - x, b - y) / (side / 220))); for (let j = 0; j < (i === q.length - 1 ? 1 : n); j++) { const u = x + (a - x) * j / n, v = y + (b - y) * j / n; out.push([u, v, up(u, v) + over]); } } return out; };
  const runs = o.runs.map(r => ({ r, L: r.P.map(p => lay(p, 3)) })), lifts = o.lifts.map(l => ({ l, L: l.P.map(p => lay(p, 16)) })), lines = runs.filter(x => !x.r.area), spots = (lines.length ? lines : runs).flatMap(x => x.L.flat()), every = Math.max(1, Math.floor(spots.length / 260));
  let fx = 0, fy = 0; for (const { L } of lifts) for (const p of L) { const a = p[0], b = p.at(-1), s = a[2] > b[2] ? 1 : -1; fx += (b[0] - a[0]) * s; fy += (b[1] - a[1]) * s; } const fl = Math.hypot(fx, fy) || 1, home = front(spots.filter((_, i) => i % every === 0), [fx / fl, fy / fl], up, side), sun = home - 115 * D;
  const trace = (x, n, p) => { x.beginPath(); p.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo']((a / side + .5) * n, (.5 - b / side) * n)); }, gap = Math.max(20, side / 290);
  const trees = mask(G, (x, n) => { x.drawImage(wood, 0, 0, n, n); x.lineJoin = x.lineCap = 'round'; x.strokeStyle = x.fillStyle = '#000'; for (const { r, L } of runs) if (!r.gladed) for (const p of L) { trace(x, n, p); x.lineWidth = gap * 1.9 / side * n; r.area ? x.fill() : x.stroke(); } x.lineWidth = gap * .9 / side * n; for (const { L } of lifts) for (const p of L) { trace(x, n, p); x.stroke(); } });
  const park = mask(G, (x, n) => { for (const { r, L } of runs) if (r.area) for (const p of L) { trace(x, n, p); x.fillStyle = o.color(r); x.fill(); } }), { p: skin, L: light } = paint(H, cell, sun, trees, park);
  const pg = program(g, GROUND), pt = program(g, TREES), pl = program(g, LINES), N = 320, V = new Float32Array(N * N * 3), I = new Uint32Array((N - 1) * (N - 1) * 6);
  for (let j = 0, k = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = (i / (N - 1) - .5) * side, y = (.5 - j / (N - 1)) * side; V.set([x, y, up(x, y)], (j * N + i) * 3); if (i < N - 1 && j < N - 1) { const a = j * N + i; I.set([a, a + N, a + 1, a + 1, a + N, a + N + 1], k); k += 6; } }
  const land = shape(g, pg, V, [['p', 3]], 3); g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ELEMENT_ARRAY_BUFFER, I, g.STATIC_DRAW);
  g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, G, G, 0, g.RGBA, g.UNSIGNED_BYTE, skin.data); g.generateMipmap(g.TEXTURE_2D); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); for (const w of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, w, g.CLAMP_TO_EDGE); const any = g.getExtension('EXT_texture_filter_anisotropic'); if (any) g.texParameterf(g.TEXTURE_2D, any.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647, F = []; // the same forest every time
  for (let y = -side / 2; y < side / 2; y += gap) for (let x = -side / 2; x < side / 2; x += gap) { const a = x + (dice() - .5) * gap * 1.3, b = y + (dice() - .5) * gap * 1.3, s = dice(); if (Math.hypot(a, b) > side * .495) continue; const i = Math.round((a / side + .5) * (G - 1)), k = clamp(Math.round((.5 - b / side) * (G - 1)), 0, G - 1) * G + clamp(i, 0, G - 1); if (trees[k * 4] > 120) F.push(a, b, up(a, b), s, light[k]); }
  const forest = shape(g, pt, new Float32Array(F), [['p', 3], ['k', 2]], 5);
  const rgb = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), weave = (list, ink, wide, dash) => { const v = []; for (const x of list) { const c = ink(x), d = dash?.(x); for (const p of x.L) { let run = 0; for (let i = 0; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], s = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [e, f] of [[0, -1], [1, -1], [0, 1], [0, 1], [1, -1], [1, 1]]) v.push(...a, ...b, e, f, ...c, wide, d ? run + e * s : -1); run += s; } } } return { v: shape(g, pl, new Float32Array(v), [['a', 3], ['b', 3], ['c', 2], ['ink', 4], ['run', 1]], 13), n: v.length / 13 }; };
  const thin = clamp((8000 / side) ** .35, .55, 1), RUNS = weave(lines, x => rgb(o.color(x.r)), 1.5 * thin, x => o.two(x.r)), LIFTS = weave(lifts, () => rgb('#26313f'), .85 * thin);
  // The view that fits every run
  let wide = 1, high = 1, cam, view, first; const names = document.createElement('div'); names.className = 'snames'; const all = lifts.concat(lines).flatMap(x => x.L.flat()), few = all.filter((_, i) => i % Math.max(1, Math.floor(all.length / 500)) === 0);
  const fit = () => { let at = [0, 0, 0], far = side * 2; for (let i = 0; i < 14; i++) { const c = camera({ yaw: home, tip: 36 * D, far, at, wide, high }), S = few.map(c.see, c), x = S.map(p => p[0]), y = S.map(p => p[1]), l = Math.min(...x), r = Math.max(...x), t = Math.min(...y), b = Math.max(...y), k = 2 * far / c.P[0] / wide, dx = ((l + r) / 2 - wide / 2) * k, dy = ((t + b) / 2 - high * .55) * k; at = at.map((v, j) => v + c.R[j] * dx - (j < 2 ? [Math.sin(home), Math.cos(home)][j] * dy / Math.sin(36 * D) : 0)); far *= Math.max((r - l) / wide / .9, (b - t) / high / .72); } return { yaw: home, tip: 36 * D, far, at }; };
  const draw = () => {
    const night = o.dark(), r = canvas.width / wide; cam = camera({ ...view, wide, high }); g.viewport(0, 0, canvas.width, canvas.height); g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT); g.enable(g.DEPTH_TEST); g.disable(g.BLEND);
    const use = p => { g.useProgram(p.p); for (const k of ['F', 'R', 'U', 'eye']) g.uniform3fv(p.u(k), cam[k]); g.uniform4fv(p.u('P'), cam.P); g.uniform1f(p.u('side'), side); g.uniform3fv(p.u('dusk'), night ? [.5, .6, .82] : [1, 1, 1]); g.uniform3fv(p.u('air'), night ? [.2, .29, .43] : [.83, .9, .97]); };
    use(pg); g.bindVertexArray(land); g.drawElements(g.TRIANGLES, I.length, g.UNSIGNED_INT, 0);
    g.enable(g.SAMPLE_ALPHA_TO_COVERAGE); use(pt); g.uniform1f(pt.u('size'), gap * 1.75); g.uniform1f(pt.u('tall'), canvas.height); g.bindVertexArray(forest); g.drawArrays(g.POINTS, 0, F.length / 5); g.disable(g.SAMPLE_ALPHA_TO_COVERAGE);
    use(pl); g.uniform2f(pl.u('px'), canvas.width / 2, canvas.height / 2); g.uniform1f(pl.u('step'), side / 45); g.depthFunc(g.LEQUAL); const zoom = clamp((first.far / view.far) ** .5, 1, 2.2);
    g.depthMask(false); for (const [s, l] of [[RUNS, gap * 2.4], [LIFTS, gap * 3]]) { g.bindVertexArray(s.v); g.uniform1f(pl.u('lift'), l); for (const e of [1, 0]) { g.uniform1f(pl.u('edge'), e); g.uniform1f(pl.u('wide'), r * zoom * (e ? 1.7 : 1)); g.drawArrays(g.TRIANGLES, 0, s.n); } } g.depthMask(true);
  };
  const open = p => { const e = cam.eye, d = e.map((v, i) => v - p[i]), n = Math.hypot(...d); for (let t = gap * 3; t < Math.min(n, side); t *= 1.15) { const x = p[0] + d[0] * t / n, y = p[1] + d[1] * t / n; if (Math.abs(x) > side / 2 || Math.abs(y) > side / 2) break; if (up(x, y) > p[2] + d[2] * t / n + 12) return false; } return true; };
  const label = () => { const put = [], out = []; for (const { l, L } of [...lifts].filter(x => x.l.name && !/carpet/.test(x.l.type)).sort((a, b) => b.l.long - a.l.long)) { const p = L[0][L[0].length >> 1], [x, y] = cam.see(p), n = o.name(l), w = n.length * 6.3 + 10; if (x < w / 2 || x > wide - w / 2 || y < 12 || y > high - 12 || out.length > 11 * (first.far / view.far) || put.some(q => Math.abs(q[0] - x) < (q[2] + w) / 2 + 4 && Math.abs(q[1] - y) < 19) || !open(p)) continue; put.push([x, y, w]); const s = document.createElement('span'); s.textContent = n; s.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; out.push(s); } names.replaceChildren(...out); };
  let due = 0, glide = 0; const go = () => { due ||= requestAnimationFrame(() => { due = 0; draw(); label(); }); };
  const size = () => { const w = host.clientWidth, h = host.clientHeight; if (!w || !h || w === wide && h === high) return; wide = w; high = h; const r = Math.min(2.5, devicePixelRatio || 1); canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); const was = first, f = fit(); view = was ? { ...view, far: view.far * f.far / was.far } : { ...f, at: [...f.at] }; first = f; draw(); label(); };
  const hold = () => { cancelAnimationFrame(glide); view.far = clamp(view.far, first.far * .16, first.far * 1.25); view.tip = clamp(view.tip, 18 * D, 75 * D); view.at = view.at.map((v, i) => i < 2 ? clamp(v, -side * .36, side * .36) : v); go(); };
  // Moves what is looked at with the fingers, and closer around a point on the screen
  const shift = (dx, dy) => { const k = 2 * view.far / cam.P[0] / wide, s = Math.sin(view.yaw), c = Math.cos(view.yaw), t = dy * k / Math.sin(view.tip); view.at = [view.at[0] - c * dx * k + s * t, view.at[1] + s * dx * k + c * t, view.at[2]]; };
  const near = (f, x = wide / 2, y = high / 2) => { const was = view.far; view.far = clamp(was / f, first.far * .16, first.far * 1.25); const k = was / view.far; shift((wide / 2 - x) * (k - 1), (high / 2 - y) * (k - 1)); hold(); };
  const P = new Map(); let moved = 0; const mid = () => { const a = [...P.values()]; return a.length < 2 ? null : { x: (a[0][0] + a[1][0]) / 2, y: (a[0][1] + a[1][1]) / 2, d: Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) }; }, where = e => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  canvas.addEventListener('pointerdown', e => { if (!P.size) moved = 0; P.set(e.pointerId, where(e)); try { canvas.setPointerCapture(e.pointerId); } catch {} });
  canvas.addEventListener('pointermove', e => { const a = P.get(e.pointerId); if (!a) return; const b = where(e), was = mid(); P.set(e.pointerId, b); moved += Math.hypot(b[0] - a[0], b[1] - a[1]); if (moved > 6) o.tap(null); const m = mid(); if (m && was) { moved += 9; shift(m.x - was.x, m.y - was.y); near(m.d / Math.max(20, was.d), m.x, m.y); } else if (moved > 4) { view.yaw += (b[0] - a[0]) * .009; if (e.pointerType === 'mouse') view.tip += (b[1] - a[1]) * .005; hold(); } });
  const end = e => { if (!P.delete(e.pointerId) || P.size || e.type !== 'pointerup' || moved > 6) return; const [x, y] = where(e); let best = 18, hit = null; for (const s of lifts.concat(lines)) for (const p of s.L) { let q = null; for (const v of p) { const c = cam.see(v); if (q) { const dx = c[0] - q[0], dy = c[1] - q[1], t = clamp(((x - q[0]) * dx + (y - q[1]) * dy) / (dx * dx + dy * dy || 1)), d = Math.hypot(x - q[0] - t * dx, y - q[1] - t * dy); if (d < best && open(v)) { best = d; hit = s; } } q = c; } } o.tap(hit && (hit.r ?? hit.l), !!hit?.l, x, y); };
  for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, end);
  canvas.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); if (!gone) o.lost(); });
  canvas.tabIndex = 0; canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', 'The mountain in winter with its runs and lifts. The arrow keys turn it.');
  canvas.addEventListener('keydown', e => { const k = { ArrowLeft: [.15, 0], ArrowRight: [-.15, 0], ArrowUp: [0, -.08], ArrowDown: [0, .08] }[e.key]; if (!k) return; e.preventDefault(); view.yaw += k[0]; view.tip += k[1]; hold(); });
  let gone = false; host.replaceChildren(canvas, names); size(); const watch = new ResizeObserver(size); watch.observe(host); const shade = matchMedia('(prefers-color-scheme:dark)'); shade.addEventListener('change', go);
  if (!matchMedia('(prefers-reduced-motion:reduce)').matches) { const t0 = performance.now(), turn = t => { const k = clamp((t - t0) / 1500), e = (1 - k) ** 3; view.yaw = home - .5 * e; view.far = first.far * (1 + .12 * e); draw(); label(); if (k < 1 && !gone) glide = requestAnimationFrame(turn); }; glide = requestAnimationFrame(turn); }
  return { near, close() { gone = true; cancelAnimationFrame(glide); cancelAnimationFrame(due); watch.disconnect(); shade.removeEventListener('change', go); drop(); host.replaceChildren(); } };
}
export const CSS = `.scene{position:relative;height:clamp(330px,100cqw,min(62vh,520px));border-radius:18px;overflow:hidden;background:linear-gradient(light-dark(#7fb4e6,#0b1a33),light-dark(#d9e9f8,#33496b) 42%,light-dark(#f4f8fd,#3a5175))}.scene canvas{position:absolute;inset:0;width:100%;height:100%;touch-action:pan-y;cursor:grab;outline-offset:-3px}
.snames{position:absolute;inset:0;overflow:hidden;pointer-events:none}.snames span{position:absolute;left:0;top:0;white-space:nowrap;font:700 12px/1 Barlow,system-ui,sans-serif;color:light-dark(#14263d,#fff);text-shadow:0 0 2px light-dark(#fff,#0a1524),0 0 3px light-dark(#fff,#0a1524),0 0 5px light-dark(#fff,#0a1524)}`;
