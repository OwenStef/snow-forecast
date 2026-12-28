// Outside the lower 48 the snow and the people digging in it differ from the western US, where observer.mjs and surfaces.mjs learned.
// This holds what was learned again on 2,350 pits from Canada, Alaska, Europe and south of the equator: which grain type an observer would
// write there, and how likely a marked weak layer is near each depth. Fit both again after changing the model, layers.mjs or surfaces.mjs.
import { place } from './places.mjs';
const { log, log1p, min, max, abs, exp } = Math, clamp = (x, a, b) => min(b, max(a, x));
// How warm the air has been: the mean of the last 60 days over 10, and the mean of the hours above freezing over the last 30 days [C]. Where
// it has been warm, observers write melted grains and the model does not. raw is the hourly weather, elev the point's own height.
export function air(raw, elev, now = raw.t.at(-1)) {
  const n = raw.t.filter(t => t <= now).length, t = raw.ta.slice(0, n).map(x => x - 6.5 * (elev - raw.elev) / 1000), last = days => t.slice(-24 * days), sum = a => a.reduce((x, y) => x + y, 0);
  return { warm: sum(last(60)) / max(1, last(60).length) / 10, thaw: sum(last(30).map(x => max(0, x))) / 720 };
}
// The five numbers that stand in for place in observer.mjs, for a layer at the share z of the depth H.
export const spot = (z, H, { warm, thaw }) => [log1p(H / 50), warm, z * warm, thaw];
// What observe() needs besides the place itself: far where weak layers are picked as learned here, air where grain types are too. The
// observers of southern Canada write like those in the western US, so grain types there stay as learned in the US.
export function beyond(lat, lon, raw, elev, now) {
  const at = place(lat, lon); if (at === 'us') return {};
  return { far: true, ...(at && at !== 'alaska' ? {} : { air: air(raw, elev, now) }) };
}
// What decides how likely a marked weak layer is within reach of x [cm down]. found = surfaces with { at, score }, list = layers(p).
export function near(x, H, list, found, { lat, aspect, t }) {
  const reach = max(10, .1 * H), z = x / H, best = max(...found.map(s => s.score)), all = found.reduce((a, s) => a + exp(s.score - best), 0), close = found.filter(s => abs(s.at - x) <= reach);
  const kinds = Object.fromEntries([...'NRXFDSCM'].map(k => [k, 0])); let total = 0, soft = 9, firm = 0;
  for (const l of list) {
    const part = min(l.bottom, x + reach) - max(l.top, x - reach); if (part > 0) { kinds[l.kind] += part; total += part; soft = min(soft, l.hard); }
    if (min(l.bottom, x) - max(l.top, x - .13 * H) > 0) firm = max(firm, l.hard);
  }
  const north = aspect == null ? 0 : Math.cos(aspect * Math.PI / 180) * (lat < 0 ? -1 : 1), month = new Date(t).getUTCMonth(), late = clamp(lat < 0 ? month - 5 : (month + 1) % 12 > 8 ? 0 : (month + 1) % 12, 0, 4) / 4, deep = log(H / 100);
  return [z, z * z, z ** 3, log1p(x / 20), log1p((H - x) / 20), close.reduce((a, s) => a + exp(s.score - best), 0) / (all || 1), close.length ? max(...close.map(s => s.score)) - best : -6,
    ...Object.values(kinds).map(v => v / (total || 1)), soft / 3, firm / 3, (firm - soft) / 3, deep, z * deep, north, z * north, late, z * late];
}
export const chance = x => 1 / (1 + exp(-x.reduce((a, v, i) => a + v * NEAR[i + 1], NEAR[0])));
export const NEAR = [0.2957, -0.1952, -0.8291, -0.7012, 0.2147, 0.05961, 0.621, 0.1007, -0.7411, -0.02624, -0.06834, 0.5252, 1.255, 0, 0.8895, -0.5791, -0.3867, -0.1608, 0.04788, -0.01067, -0.5087, 0.01843, -0.04763, -0.246, -0.06499];
// One row per number in observer.mjs, with spot() in place of longitude, latitude and height, and a column for each class.
export const KIND = [
  [2.905, 2.143, -0.4373, 0.3855, -3.41, -1.839, 0.2101, 0.04233],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [-0.6202, 0.04763, 0.117, 0.3648, 0.5811, -0.2892, -0.1432, -0.05794],
  [-0.558, -0.2441, -0.1573, 0.1264, 0.6485, -0.1208, 0.08413, 0.221],
  [-0.3094, -0.3525, -0.2462, 0.04922, 0.7223, -0.06405, -0.006413, 0.2071],
  [0.1075, 0.05108, 0.1637, 0.1698, 0.0208, -0.1667, -0.09844, -0.2478],
  [0.2323, -0.03065, -0.03464, -0.1389, -0.1378, 0.001522, 0.06123, 0.04687],
  [-0.4141, -0.1173, -0.3161, -0.02164, 0.4343, 0.0261, 0.08701, 0.3218],
  [0.04091, -0.112, 0.0359, 0.1065, 0.3024, -0.1762, 0.122, -0.3195],
  [0.00188, -0.04679, 0.1214, 0.2187, 0.05757, -0.06556, -0.1383, -0.1489],
  [-0.2083, 0.008974, -0.01005, 0.04785, -0.04153, -0.114, 0.08518, 0.2318],
  [-0.02768, 0.1708, -0.07866, 0.05526, -0.09081, -0.03551, 0.02398, -0.01733],
  [0.3865, -0.1042, 0.08586, -0.04825, -0.2557, -0.1022, 0.09387, -0.05592],
  [-0.05384, 0.09688, -0.2941, -0.3423, -0.1527, -0.006821, 0.04124, 0.7115],
  [0.3933, 0.09384, -0.1498, -0.4086, -0.4222, 0.2118, -0.1542, 0.436],
  [0.003456, 0.1287, 0.3294, -0.4132, -0.4662, -0.005039, 0.1692, 0.2537],
  [0.2113, -0.1824, -0.1444, 0.08393, -0.124, 0.1939, 0.07097, -0.1093],
  [0.1971, 0.08233, 0.009563, -0.09272, -0.1541, -0.05308, -0.01711, 0.02795],
  [-0.1151, 0.1776, -0.02324, -0.02265, 0.2907, -0.0836, -0.1308, -0.09289],
  [-0.04385, 0.03157, 0.1406, 0.02794, 0.2183, -0.09888, -0.1417, -0.134],
  [-0.4122, 0.04265, -0.05139, 0.1529, 0.2379, 0.02615, 0.07952, -0.07554],
  [0, 0, 0, 0, 0, 0, 0, 0],
  [0.2662, -0.003504, -0.03384, 0.0772, -0.1133, 0.03422, -0.06408, -0.1629],
  [-0.2302, -0.0106, 0.04731, -0.2573, -0.2505, -0.05919, 0.2029, 0.5576],
  [0.02001, -0.06004, 0.0006544, -0.03662, 0.0027, 0.03684, 0.02536, 0.0111],
  [-0.2062, 0.3221, 0.08978, -0.2432, -0.01802, -0.1041, -0.009097, 0.1687],
  [0.09685, 0.01957, -0.007696, -0.1557, -0.1159, -0.01386, 0.0305, 0.1462],
  [0.162, -0.1325, -0.1449, -0.1046, -0.114, -0.01677, 0.2096, 0.1411],
  [-0.05958, -0.08366, 0.07906, 0.1356, 0.257, 0.009818, -0.2434, -0.09483],
  [-0.5488, 0.22, -0.1324, 0.06084, -0.02823, -0.1785, 0.2798, 0.3273],
  [-0.1174, 0.1786, -0.07948, 0.03243, -0.1284, -0.08151, 0.03029, 0.1655],
  [0.004945, 0.06229, 0.00525, 0.07223, 0.06235, 0.01737, -0.1823, -0.04217],
  [0.04601, 0.08842, -0.01364, -0.003391, -0.06096, -0.02606, 0.00821, -0.03859],
  [0.3347, -0.03766, 0.02717, -0.04086, -0.2954, -0.08537, 0.02112, 0.07627],
  [0.172, 0.01509, -0.1312, 0.0005788, -0.2243, -0.06278, -0.04672, 0.2774],
  [-0.3097, -0.07896, 0.003927, 0.09691, 0.1893, 0.02416, -0.01284, 0.08723],
  [0.056, 0.0475, 0.2096, -0.2889, 0.1967, 0.02187, -0.1366, -0.1062],
  [-0.2612, 0.0553, 0.02836, 0.06495, 0.07095, -0.1042, 0.01292, 0.1329],
  [0.0547, -0.03415, -0.01672, -0.02157, 0.01383, -0.0059, 0.01343, -0.003632],
  [-0.1603, -0.01102, -0.00938, 0.006663, 0.06178, -0.02736, 0.09865, 0.04097],
  [-1.009, 0.2026, 0.5386, 0.1944, 0.4738, -0.1924, -0.2964, 0.08877],
  [-0.4392, -0.1721, 0.1688, 0.04638, 0.3035, -0.08474, -0.02925, 0.2066],
  [-0.1672, 0.03172, 0.04037, -0.2299, 0.1605, -0.4441, 0.2359, 0.3728],
  [-0.05031, -0.006462, -0.009629, 0.01146, 0.05258, -0.07856, 0.07914, 0.001784],
  [-0.2486, -0.1169, -0.09751, -0.05228, 0.07967, -0.05517, 0.3366, 0.1541],
  [0.4005, 0.01557, -0.003166, 0.02062, -0.02226, -0.2101, -0.05472, -0.1465],
  [0.1858, -0.05781, 0.08583, -0.1638, 0.3727, -0.01843, -0.01703, -0.3873],
  [0.0918, -0.4243, -0.2828, 0.01955, 0.2778, 0.02528, 0.24, 0.05267],
];
