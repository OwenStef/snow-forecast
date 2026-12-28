// The avalanche center whose zone holds a point, and the problems in its own forecast. That forecast is the one to use.
// Needs ../avalanche.js on the page. problems() in view.mjs turns `problems` into the list people read.
const inside = (rings, x, y) => rings.reduce((on, r) => { for (let i = 0, j = r.length - 1; i < r.length; j = i++) if (r[i][1] > y !== r[j][1] > y && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; }, false);
// { center, link, problems: { center, link, list: [{ name, likely, where: [[band, sides]] }] } or null }, or null where no center covers the
// point. It throws when the list of centers can't be read.
export async function center(lat, lon) {
  const d = await (await fetch('https://api.avalanche.org/v2/public/products/map-layer')).json();
  const f = d.features.find(f => (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates).some(p => inside(p, lon, lat))); if (!f) return null;
  const V = globalThis.Avalanche, z = V?.zone(f), out = { center: f.properties.center, link: f.properties.link || f.properties.center_link, problems: null }; if (!z || !V.live(z)) return out;
  try { const more = V.detail(z, await (await fetch(V.productUrl(z.id, f.id))).json()); if (more?.problems.length) out.problems = { center: z.center, link: z.link, list: more.problems.map(p => ({ name: p.name, likely: p.likely, where: V.where(p.where) })) }; } catch {}
  return out;
}
