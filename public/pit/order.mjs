// Names all the layers of a pit together, so that each one makes sense next to its neighbors. Named one at a time, they came out in
// orders real snow does not have: week-old new snow under a crust, crusts with no facets beside them, depth hoar on top of facets.
// NEXT says how often each kind lies right under each other kind in 3,152 real pits. The names chosen are the ones that together fit
// best both what the model says of every layer and what usually lies under what.
const { log, max } = Math, KINDS = 'NRXFDSCM', CRUST = 6, FACETS = [2, 3, 4, 5];
// ln(share of the layers right under a row's kind that are the column's kind).
const NEXT = [
  [-8, -1.1, -2.2, -1.4, -5.3, -2.5, -1.5, -4], [-2.5, -7.8, -1.5, -1.1, -2.9, -3, -1.5, -3.4], [-4.8, -1.9, -7.5, -1, -1.9, -3.4, -1.4, -3.5], [-3.4, -2, -1.7, -8.1, -1.7, -4.4, -.9, -3.2],
  [-4.4, -3.9, -3.2, -2, -5.5, -4.8, -.3, -2.8], [-1.3, -1.4, -1.7, -1.7, -4.7, -6.5, -2.7, -4], [-2.5, -1.8, -1.8, -.8, -2.1, -5.3, -8.1, -3.7], [-2.5, -1.6, -2.1, -1.2, -2.2, -4.2, -1.9, -6],
];
// Facets often grow just above and below a crust. Where they are named next to one, they show at least
// this thick [cm]. Snow right under a crust is no longer new after 3 days, and no snow is after 14.
const SHOW = 2, UNDER = 3, NEW = 14;
// kinds = the name of each layer so far, from the ground up. Crusts (C) stay where they are. odds = for each layer the chance of each
// kind, in the order NRXFDSCM and up to a factor. top and bot [cm down], age [days]. extra = how much more facets get next to a crust [ln].
// Renames the rest in place.
export function order(kinds, odds, top, bot, age, extra = 1) {
  const n = kinds.length, from = []; let best = null;
  const rare = (i, c) => c === 0 && (age[i] > NEW || kinds[i + 1] === 'C' && age[i] > UNDER), beside = (a, b) => a === CRUST && FACETS.includes(b) || b === CRUST && FACETS.includes(a);
  for (let i = n - 1; i >= 0; i--) { // the best score of all layers down to this one, for each name this one could have
    const all = odds[i].reduce((q, v, c) => q + (c === CRUST ? 0 : v), 0), now = Array(8).fill(-Infinity), over = Array(8).fill(-1);
    for (let c = 0; c < 8; c++) {
      if ((c === CRUST) !== (kinds[i] === 'C')) continue;
      const fits = c === CRUST ? 0 : (bot[i] - top[i]) * log(max(odds[i][c] / all, 1e-6)) - (rare(i, c) ? 50 : 0);
      if (!best) now[c] = fits; else best.forEach((v, q) => { const sum = v + fits + (q === c ? 0 : NEXT[q][c] + (beside(q, c) ? extra : 0)); if (sum > now[c]) { now[c] = sum; over[c] = q; } });
    }
    best = now; from[i] = over;
  }
  for (let i = 0, c = best.indexOf(max(...best)); i < n; i++) { kinds[i] = KINDS[c]; c = from[i][c]; }
  const facets = i => 'XFDS'.includes(kinds[i] ?? '-');
  for (let i = 0; i < n; i++) for (const d of [1, -1]) if (kinds[i] === 'C' && facets(i + d)) {
    for (let k = i + d; kinds[k] && kinds[k] !== 'C' && (d > 0 ? bot[i + d] - bot[k] : top[k] - top[i + d]) < SHOW; k += d) if (!facets(k)) kinds[k] = kinds[i + d];
  }
}
