// Avalanche forecasts from avalanche.org, exactly as each center rates them. Shared by the refresh and the page.
// Nothing here works out a danger level. A missing rating stays missing.
(() => {
const API = 'https://api.avalanche.org/v2/public/';
const LEVELS = [null, 'low', 'moderate', 'considerable', 'high', 'extreme'];
const utc = s => s ? new Date(/Z|[+-]\d\d:\d\d$/.test(s) ? s : s + 'Z').toISOString() : null; // their times are UTC, with or without saying so
const productUrl = (center, zone) => `${API}product?type=forecast&center_id=${center}&zone_id=${zone}`;
const centerUrl = center => `${API}products/map-layer/${center}`;

// f = the zone on avalanche.org's map, product = the center's full forecast (some centers do not share it).
function zone(f, product) {
  const p = f.properties, level = LEVELS.indexOf(p.danger);
  const out = {
    name: p.name === 'CAIC zone' ? 'CAIC forecast zone' : p.name, center: p.center, id: p.center_id, level: level > 0 ? level : 0, link: p.link || p.center_link,
    advice: level > 0 ? p.travel_advice : null, from: utc(p.start_date), until: utc(p.end_date), off: !!p.off_season, notice: p.warning?.product || null,
  };
  // Details are used only when they belong to the forecast on the map.
  if (level < 1 || product?.product_type !== 'forecast' || utc(product.published_time) !== out.from) return out;
  if (p.name === 'CAIC zone') out.covers = [...new Set(product.forecast_zone?.map(z => z.name))].sort(); // Colorado's zones have no names of their own
  const bands = d => d && [d.upper, d.middle, d.lower].every(x => x >= 1 && x <= 5) ? [d.upper, d.middle, d.lower] : null;
  out.now = bands(product.danger?.find(d => d.valid_day === 'current')); out.next = bands(product.danger?.find(d => d.valid_day === 'tomorrow'));
  out.problems = (product.forecast_avalanche_problems || []).sort((a, b) => a.rank - b.rank).map(x => ({ name: x.name, likely: x.likelihood, size: x.size, where: x.location }));
  return out;
}
const live = (z, now = Date.now()) => z.level > 0 && (!z.until || Date.parse(z.until) > now);
// The day a forecast is for is the one in the middle of its hours: some centers publish the evening before.
const day = z => z.from && z.until ? (Date.parse(z.from) + Date.parse(z.until)) / 2 : null;
// ['north upper', 'east upper'] becomes [['Above treeline', ['N', 'E']]].
const SIDES = ['north', 'northeast', 'east', 'southeast', 'south', 'southwest', 'west', 'northwest'], SHORT = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const BANDS = [['upper', 'Above treeline'], ['middle', 'Near treeline'], ['lower', 'Below treeline']];
const where = list => BANDS.map(([b, label]) => [label, SIDES.flatMap((s, i) => list?.includes(`${s} ${b}`) ? SHORT[i] : [])]).filter(x => x[1].length);

globalThis.Avalanche = { LEVELS, BANDS, productUrl, centerUrl, zone, live, day, where };
})();
