// SNOWPACK calls about twice as much of the snow facets as people digging pits do. This step reads its numbers for each layer
// (grain size, roundness, density, hardness, age, where it sits) and gives the grain type an observer would most likely write.
// It also gives the hardness and grain size an observer would write, because the model's own hardness is far off: 1.1 steps between
// fist, four finger and so on, against 0.7 with this step and 0.8 for a real pit nearby.
// It was fitted on real pits. WEIGHTS has one row per number, a column for each class (a softmax), then hardness and log of size in mm.
// Fit it again if the model changes.
import { kind } from './layers.mjs';
import { KIND, spot } from './far.mjs';
import { order } from './order.mjs';
import { place as where } from './places.mjs';
const CLASSES = 'NRXFDSCM', DAY = 864e5, { log1p, log, min, max, abs } = Math, clamp = (x, a, b) => min(b, max(a, x));
// Observers mark a crust in only about 1 in 10 of the places where the model has one, and theirs are a few cm thick where the model's can
// fill half the pit. So each block of model crust that this step gives at least this chance keeps one crust this thick [cm], where the
// chance is best, and the rest gets its next best grain type. Real crusts are about pencil hard. The chance asked for gives each side about
// as many pits with a crust as real ones have. Canada and places beyond run with more heat from the sky (sky() in weather.mjs), which makes
// more crusts, so they ask for more. In southern Canada that is .015 less facing away from the sun and as much more facing it.
const CRUST = .05, CANADA = .09, SHADY = .015, FAR = .1, THICK = 3, FIRM = 3.5;
// place.air, from beyond() in far.mjs, asks for the grain types learned far from the western US. place.rows
// has the ones for the Alps.
// profile = one entry of read() in model.mjs. place = { lat, lon, elev, aspect in degrees, or null on flat ground }. Adds profile.kinds and
// replaces hard and gs. grain keeps the model's grain size, which weak() was tested with.
export function observe(p, place) {
  const n = p?.h?.length ?? 0; if (n < 3) return p;
  const H = p.h[n - 1], top = p.h.map(x => H - x), bot = p.h.map((_, i) => H - (i ? p.h[i - 1] : 0)), hard = p.hard.slice(0, n).map(abs), T = p.T.slice(-n), age = p.age, own = p.g.slice(0, n).map(kind);
  const d = new Date(p.t), first = place.lat < 0 ? 3 : 9, y = d.getUTCFullYear() - (d.getUTCMonth() < first), s = clamp((p.t - Date.UTC(y, first, 1)) / DAY / 100, .6, 2.1), a = place.aspect * Math.PI / 180, flat = place.aspect == null;
  // Outside the places and months it learned from, it uses the nearest it knows.
  const free = (p.t - Date.UTC(y, first, 1)) / DAY / 100, lon = (clamp(place.lon, -123, -104) + 112) / 6, lat = (clamp(abs(place.lat), 35, 49) - 42) / 4, north = flat ? 0 : Math.cos(a) * (place.lat < 0 ? -1 : 1), // toward the shady side
    east = flat ? 0 : Math.sin(a), high = (clamp(place.elev, 1200, 3900) - 2800) / 500;
  const most = (v, i, j, none) => { let m = -Infinity; for (let k = max(0, i); k < min(n, j); k++) m = max(m, v[k]); return m === -Infinity ? none : m; }, at = i => clamp(i, 0, n - 1);
  const rows = place.rows ?? KIND, least = place.air ? FAR : where(place.lat, place.lon) === 'us' ? CRUST : CANADA - SHADY * north;
  let water = 0, slab = 0, thick = 0; const kinds = new Array(n), firm = new Array(n), wide = new Array(n), crust = new Array(n), odds = new Array(n);
  for (let i = n - 1; i >= 0; i--) {
    const th = bot[i] - top[i], over = thick ? slab / thick : 1, z = (top[i] + bot[i]) / 2 / H, size = log(max(p.gs[i], .1)), old = log1p(max(age[i], 0)); water += p.rho[i] * th / 1e4;
    let gap = -Infinity, soft = 9, big = 0, small = 9; // days without snow just above, then the softest snow and the grain sizes within 5 cm
    for (const k of [-1, 0, 1]) gap = max(gap, age[at(i - k)] - age[at(i + 1 - k)]);
    for (let k = 0; k < n; k++) if (abs(top[k] - top[i]) <= 5) { soft = min(soft, hard[k]); big = max(big, p.gs[k]); small = min(small, p.gs[k]); }
    const dry = log1p(max(gap, 0)), load = log1p(water), up = most(hard, i + 1, i + 6, 1), down = most(hard, i - 5, i, 3), sp = p.sp[i], rho = p.rho[i] / 200, h = hard[i];
    const x = [1, z, z * z, z ** 3, log1p(z * H / 20), log1p((1 - z) * H / 20), s, z * s, north, z * north, east, lon, z * lon, lat, z * lat, high,
      ...[...CLASSES].map(c => +(own[i] === c)), dry, load, load ** 2, soft / 3, log(max(big, .1)) - log(max(small, .1)), over / 3, (over - h) / 3, dry * size, dry * load,
      sp, sp ** 2, size, size ** 2, rho, rho ** 2, h / 3, old / 3, (old / 3) ** 2, T[i] / 10, up / 3, down / 3, (up - h) / 3, sp * size, old * size / 3];
    const away = place.air && [...x.slice(0, 6), free, z * free, ...x.slice(8, 11), ...spot(z, H, place.air), ...x.slice(16)];
    const says = c => WEIGHTS[0][c] + x.reduce((sum, v, k) => sum + v * WEIGHTS[k + 1][c], 0), score = [...CLASSES].map((_, c) => away ? away.reduce((sum, v, k) => sum + v * rows[k + 1][c], rows[0][c]) : says(c)), m = max(...score), e = score.map(v => Math.exp(v - m)), all = e.reduce((q, v) => q + v, 0);
    crust[i] = own[i] === 'C' && e[6] / all >= least ? e[6] / all : 0; e[6] = -1; kinds[i] = CLASSES[e.indexOf(max(...e))]; odds[i] = e;
    firm[i] = clamp(says(8), .7, 6); wide[i] = clamp(Math.exp(says(9)), .1, 10);
    slab += hard[i] * (th + 1e-6); thick += th + 1e-6;
  }
  for (let i = 0, k; i < n; i = k + 1) { // a block of crust from layer i up to layer k
    k = i; if (!crust[i]) continue; while (crust[k + 1]) k++;
    let a = i; for (let j = i; j <= k; j++) if (crust[j] > crust[a]) a = j;
    let b = a; while (bot[a] - top[b] < THICK && (a > i || b < k)) a > i ? a-- : b++;
    for (let j = a; j <= b; j++) { kinds[j] = 'C'; firm[j] = max(firm[j], FIRM); }
  }
  order(kinds, odds, top, bot, age, place.air ? 0 : 1); // facets beside crusts are less common outside the western US
  return Object.assign(p, { kinds, hard: firm, gs: wide, grain: p.gs.slice(0, n) });
}
const WEIGHTS = [
  [3.908, 1.5573, 0.14674, 1.7948, -2.6152, -1.9077, -0.38417, -2.4998, 1.0988, -0.31645],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [-0.84606, 0.044784, 0.12691, -0.017404, 1.1309, -0.28588, -0.066636, -0.086586, 1.1484, -0.12621],
  [-0.54998, -0.47679, -0.2364, -0.065626, 0.99133, -0.18659, 0.32306, 0.20101, -0.86271, 0.82085],
  [-0.31886, -0.72701, -0.31771, -0.064198, 0.70732, -0.15393, 0.51964, 0.35475, -0.70153, 0.0741],
  [-0.17673, -0.10767, 0.027858, 0.15311, 0.14814, -0.053981, 0.049247, -0.039985, 0.1963, -0.058269],
  [0.29955, -0.049063, -0.19599, -0.26433, -0.31937, 0.12096, 0.23029, 0.17794, -0.14092, 0.21362],
  [0.25238, 0.33598, 0.072859, -0.644, 0.20348, -0.21835, -0.15022, 0.14787, 0.26474, -0.39137],
  [-0.32214, -0.025965, -0.011035, 0.45691, 0.79201, -0.15004, -0.48114, -0.2586, -0.33951, 0.5133],
  [0.01609, 0.089233, 0.066932, -0.058449, -0.15899, 0.19265, -0.22426, 0.076786, 0.059449, -0.033065],
  [-0.13308, 0.063545, -0.078782, -0.05077, 0.012175, 0.23323, -0.22685, 0.18053, -0.040636, -0.060205],
  [0.014223, 0.16258, 0.037685, 0.0028951, -0.15477, -0.0040657, 0.017985, -0.076537, 0.10903, -0.084492],
  [0.066242, -0.02424, 0.14608, 0.041204, 0.21574, -0.096363, -0.077281, -0.27138, 0.040364, -0.066122],
  [-0.58611, -0.32096, -0.044541, 0.35217, 0.81271, -0.19119, 0.40129, -0.42337, -0.16299, 0.20155],
  [0.076116, -0.11074, -0.032976, -0.037938, 0.070366, 0.22709, -0.081747, -0.11017, 0.02845, 0.10392],
  [-0.10008, 0.032835, 0.028211, -0.10775, -0.13423, 0.33363, 0.091527, -0.14415, 0.073553, -0.094078],
  [0.015844, 0.11128, -0.02164, 0.058934, 0.14415, -0.15312, -0.046579, -0.10888, 0.10387, -0.017676],
  [0.14723, -0.17961, -0.17449, 0.04128, -0.047825, 0.21773, -0.052128, 0.04781, -0.17329, 0.089312],
  [-0.099987, -0.077604, -0.1231, -0.12036, 0.30355, 0.16395, 0.13786, -0.18431, 0.12541, -0.032748],
  [-0.10655, -0.014754, 0.13719, 0.084484, -0.0072127, -0.12003, -0.081344, 0.10822, 0.015568, -0.0040737],
  [-0.14145, 0.097746, 0.13273, 0.086453, -0.030888, -0.07639, -0.069519, 0.0013238, 0.031076, -0.0099735],
  [-0.10644, 0.12484, 0.053573, -0.078077, 0.15649, -0.095308, 0.047382, -0.10246, 0.058104, -0.040879],
  [0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0, 0.0],
  [0.21205, -0.05711, 0.01566, -0.026289, -0.018343, -0.068555, 0.11032, -0.16774, -0.035609, -0.030542],
  [0.47072, 0.41639, -0.55929, -0.72535, -0.61241, -0.056965, 0.30929, 0.75762, 0.44515, -0.07303],
  [0.081269, -0.022881, 0.00012824, 0.024372, 0.016873, -0.030778, -0.03944, -0.029543, 0.025135, 0.02513],
  [-0.29062, 0.27286, 0.013314, -0.2546, 0.060882, 0.089487, 0.016028, 0.09265, 0.86214, -0.23556],
  [-0.0029739, 0.12157, -0.13036, -0.086821, -0.14696, 0.1842, 0.027174, 0.034166, -0.28644, -0.078543],
  [-0.19392, 0.23395, -0.039546, -0.11369, -0.31633, 0.075099, 0.10961, 0.24483, 0.20219, -0.047269],
  [-0.085703, -0.071159, 0.033693, 0.045337, 0.059639, 0.20567, -0.063808, -0.12367, 0.0012114, 0.012362],
  [-0.55443, 0.44487, 0.21835, -0.27748, -0.598, 0.16494, 0.28714, 0.3146, 0.37408, -0.073212],
  [-0.00030896, 0.13313, 0.1048, -0.049192, -0.14617, 0.067407, 0.02619, -0.13585, 0.021844, -0.029028],
  [0.14156, 0.085866, 0.0064859, -0.080967, -0.13122, -0.12434, -0.024095, 0.12671, 0.01213, -0.033739],
  [-0.041926, 0.14669, 0.0357, -0.053011, -0.013443, -0.0022071, -0.052986, -0.018821, 0.0044211, -0.044073],
  [0.1756, 0.12411, -0.019849, -0.22792, -0.28195, 0.010557, 0.091025, 0.12843, -0.20967, -0.26736],
  [0.099089, -0.074194, -0.17398, -0.032371, -0.14843, -0.0080031, 0.21327, 0.12462, 0.11751, 0.19585],
  [-0.24929, -0.14784, -0.024443, 0.074999, 0.27632, -0.090922, 0.11406, 0.047124, 0.15616, -0.23553],
  [0.09597, -0.10244, -0.020964, -0.053463, 0.040236, 0.01782, 0.12405, -0.10121, -0.011099, -0.031875],
  [-0.39379, 0.12597, 0.21041, -0.19145, 0.16778, -0.080851, 0.0679, 0.094034, 0.45848, -0.089562],
  [-0.059189, -0.010879, -0.028957, -0.0024088, 0.035929, 0.008634, 0.024127, 0.032743, -0.068285, 0.029553],
  [-0.12109, 0.012983, -0.018622, -0.029537, -0.038217, -0.0066195, 0.046221, 0.15488, 0.065353, 0.0036012],
  [-1.1714, -0.2332, 0.81146, 0.62205, 0.57118, -0.16146, -0.32947, -0.10915, -0.084673, -0.22353],
  [-0.64497, -0.3821, 0.33862, 0.47301, 0.39076, -0.054837, -0.069919, -0.05057, -0.25949, 0.56014],
  [-0.0055871, 0.14216, -0.069024, -0.23879, 0.39557, -0.46078, 0.21579, 0.020666, 0.0077919, -0.045406],
  [-0.075658, 0.014204, -0.025998, -0.026305, -0.04737, -0.028144, 0.074531, 0.11474, 0.058221, -0.0053851],
  [-0.2889, -0.083229, -0.046881, 0.0083108, 0.04956, -0.072834, 0.26486, 0.16911, 0.061622, 0.019349],
  [0.095021, 0.00745, -0.026967, 0.00045356, -0.038015, -0.064309, 0.095887, -0.069521, 2.373e-05, -0.023501],
  [-0.10947, -0.044319, 0.22876, 0.015275, 0.16392, -0.15393, -0.13982, 0.039587, 0.20311, -0.096993],
  [-0.020901, -0.47859, -0.33724, 0.11001, 0.3984, -0.091424, 0.38833, 0.031421, -0.38483, 0.42692],
];
