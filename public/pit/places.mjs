// Where the map offers a pit, and how the model did there. Each place outside the lower 48 was scored once, on up to 149 real pits picked at
// random and kept aside (README, Snowpack tab). maps.js has the same limits in canPit(). A test keeps the two alike.
// first = pits whose first weak layer was one the observer marked, out of marked pits. guess = the same for always naming the one depth,
// share down, that did best on other pits from there. bad = no better than that guess.
export const PLACES = {
  us: { miss: '3 of 10' },
  interior: { name: 'interior British Columbia', miss: 'about half of the', north: 53.6, depth: '27%', types: '62%', first: '52%', marked: 52, guess: '42%', share: 35, note: 'It was usually too shallow.' },
  rockies: { name: 'the Canadian Rockies', miss: 'about a third of the', north: 51.8, depth: '32%', types: '67%', first: '65%', marked: 49, guess: '67%', share: 50, bad: true, note: 'It was usually too shallow.' },
  coast: { name: 'coastal and northern British Columbia', miss: 'about 6 of 10', depth: '32%', types: '56%', first: '38%', marked: 24, guess: '50%', share: 35, bad: true, note: '' },
  alaska: { name: 'Alaska', miss: 'about a quarter of the', depth: '24%', types: '55%', first: '74%', marked: 34, guess: '26%', share: 50, note: 'Near Haines it was much too deep in earlier tests.' },
  nordic: { name: 'Scandinavia', miss: 'about half of the', depth: '31%', types: '53%', first: '50%', marked: 44, guess: '61%', share: 35, bad: true, note: 'It was usually too shallow.' },
  alps: { name: 'the Alps', pits: 149, miss: 'about a third of the', depth: '22%', types: '54%', first: '68%', marked: 37, guess: '70%', share: 30, bad: true, note: 'All of these pits were in Austria and Italy. It is much less tested in Switzerland and France.' },
  tatras: { name: 'the Tatras', pits: 80, miss: 'about a quarter of the', depth: '19%', types: '54%', first: '77%', marked: 13, guess: '62%', share: 30, note: '' },
  pyrenees: { name: 'the Pyrenees', pits: 54, miss: 'about half of the', depth: '22%', types: '52%', first: '54%', marked: 13, guess: '54%', share: 35, bad: true, note: '' },
  south: { name: 'New Zealand, Australia and the southern Andes', miss: 'about half of the', depth: '33%', types: '54%', first: '48%', marked: 29, guess: '31%', share: 50, note: 'It was usually too shallow.' },
};
// How to say where it works.
export const WHERE = 'the western US, western Canada, Alaska, Scandinavia, the Alps, the Pyrenees, the Tatras, New Zealand, Australia and the southern Andes';
export function place(lat, lon) {
  if (lat < -30 && lat > -56 && lon > -74 && lon < -68 || lat < -35 && lat > -38.5 && lon > 146 && lon < 149.5 || lat < -38 && lat > -47.5 && lon > 166 && lon < 179) return 'south';
  // The Alps without the plains and hills south of them, then the Tatras and the Pyrenees.
  if (lat > 43.7 && lat < 48.2 && lon > 5.2 && lon < 16.3 && (lat > 45.3 || lon < 8.2) && (lat > 45.8 || lon < 12.6)) return 'alps';
  if (lat > 48.7 && lat < 49.5 && lon > 18.6 && lon < 20.8) return 'tatras';
  if (lat > 42.1 && lat < 43.2 && lon > -1.6 && lon < 3) return 'pyrenees';
  if (lat > 58 && lat < 71.5 && lon > 4.5 && lon < 31.5) return 'nordic';
  if (lat > 50 && lat < 72 && lon > -170 && lon < -141 || lat > 54.5 && lat <= 60 && lon >= -141 && lon < -129) return 'alaska';
  if (lat > 49 && lat <= 60 && lon < -112 && lon > -141) return lon < -121 ? 'coast' : lon < -116.9 ? 'interior' : 'rockies';
  return lat > 31 && lat <= 49 && lon > -126 && lon < -102 ? 'us' : null;
}
export const abroad = id => /nordic|south|alps|tatras|pyrenees/.test(id ?? '');
export const since = lat => lat < 0 ? 'April 1' : 'October 1';
export const here = (id, lat) => { const p = PLACES[id]; return p?.name ? `<h2>How it does in ${p.name}</h2><p>${p.bad ? `<b>Its weak layers here were no better than a guess.</b> ` : ''}We scored it on ${p.pits ?? 'about 85'} real pits here that it had not seen. In the ${p.marked} pits where the observer marked a weak layer, the first one it listed was right ${p.first} of the time. Always naming the depth ${p.share}% of the way down got ${p.guess}. Snow depth missed by ${p.depth} in a typical pit. ${p.note} Layer types matched ${p.types} of the time.${id === 'alaska' ? '' : ' No SNOTEL stations are used in most of this area, only weather models.'}${p.north && lat > p.north ? ' <b>We had no pits this far north to test it on.</b>' : ''}</p><p class="s">The numbers below are for the western US.</p>` : ''; };
