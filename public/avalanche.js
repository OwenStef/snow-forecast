// Avalanche danger from avalanche.org, exactly as each center rates it. Shared by the refresh and the page.
// Its public service covers the danger level, dates, travel advice and link. Elevation detail and avalanche problems stay
// on the centers' own pages, because that service does not offer them for other sites. It also asks that ratings are
// shown and expired on time. Terms: https://github.com/NationalAvalancheCenter/Avalanche.org-Public-API-Docs
// Nothing here works out a danger level. A missing rating stays missing.
(() => {
const LEVELS = [null, 'low', 'moderate', 'considerable', 'high', 'extreme'];
const utc = s => s ? new Date(/Z|[+-]\d\d:\d\d$/.test(s) ? s : s + 'Z').toISOString() : null; // their times are UTC, with or without saying so
const mapUrl = center => `https://api.avalanche.org/v2/public/products/map-layer${center ? '/' + center : ''}`;
// f = one zone on avalanche.org's map.
function zone(f) {
  const p = f.properties, level = Math.max(0, LEVELS.indexOf(p.danger));
  return {
    name: p.name === 'CAIC zone' ? 'CAIC forecast zone' : p.name, center: p.center, id: p.center_id, level, link: p.link || p.center_link, // Colorado's zones have no names
    advice: level ? p.travel_advice : null, from: utc(p.start_date), until: utc(p.end_date), notice: p.warning?.product || null,
  };
}
// A rating without an end date counts for a day, so that one saved for use without signal cannot stay on.
const live = (z, now = Date.now()) => z.level > 0 && (z.until ? Date.parse(z.until) : z.from ? Date.parse(z.from) + 864e5 : 0) > now;
// The day a forecast is for is the one in the middle of its hours: some centers publish the evening before.
const day = z => z.from && z.until ? (Date.parse(z.from) + Date.parse(z.until)) / 2 : null;
// Whether a rating is for a date in the center's own time: it has to hold at noon there. One for today says nothing about Wednesday.
const covers = (z, date, tz) => {
  if (!(z.level > 0 && z.from)) return false;
  const at = t => new Date(t).toLocaleString('sv-SE', { timeZone: tz }).slice(0, 16), noon = date + ' 12:00';
  return at(z.from) <= noon && at(z.until ?? Date.parse(z.from) + 864e5) > noon;
};

// A European zone can carry tomorrow's rating. It takes over when it starts, also without signal.
const turn = (z, now = Date.now()) => z?.next && Date.parse(z.next.from) <= now ? { ...z, ...z.next, next: undefined } : z;

globalThis.Avalanche = { LEVELS, mapUrl, zone, live, day, covers, turn };
})();
