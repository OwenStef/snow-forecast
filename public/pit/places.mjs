// Where the map offers a pit, and how the model did there. Each place outside the lower 48 was scored once, on up to 80 real pits picked at
// random (README, Modeled snow pits). maps.js has the same limits in canPit(). A test keeps the two alike.
export const PLACES = {
  us: { miss: '3 of 10' },
  interior: { name: 'interior British Columbia', miss: 'about half of the', north: 53.6, depth: '27%', types: '60%', first: '51%', guess: '26%', note: 'It was usually too shallow.' },
  rockies: { name: 'the Canadian Rockies', miss: 'about a third of the', north: 51.8, depth: '27%', types: '67%', first: '65%', guess: '44%', note: 'It was usually too shallow.' },
  coast: { name: 'coastal and northern British Columbia', miss: 'about 6 of 10', depth: '30%', types: '54%', first: '38%', guess: '45%', bad: true, note: '' },
  alaska: { name: 'Alaska', miss: 'more than half of the', depth: '43%', types: '49%', first: '45%', guess: '42%', bad: true, note: 'It was usually much too deep. Since then we check it against the snow at the nearest SNOTEL station. In 47 other pits near a station that took the typical miss from 30% to 27%, and near Haines it can still be twice too deep.' },
};
export function place(lat, lon) {
  if (lat > 50 && lat < 72 && lon > -170 && lon < -141 || lat > 54.5 && lat <= 60 && lon >= -141 && lon < -129) return 'alaska';
  if (lat > 49 && lat <= 60 && lon < -112 && lon > -141) return lon < -121 ? 'coast' : lon < -116.9 ? 'interior' : 'rockies';
  return lat > 31 && lat <= 49 && lon > -126 && lon < -102 ? 'us' : null;
}
export const here = (id, lat) => { const p = PLACES[id]; return p?.name ? `<h2>How it does in ${p.name}</h2><p>${p.bad ? `<b>Its weak layers here were no better than a guess.</b> ` : ''}On up to 80 real pits here, the first weak layer it listed was one the observer marked ${p.first} of the time. Always guessing 60% of the way down got ${p.guess}. Snow depth missed by ${p.depth} in a typical pit. ${p.note} Layer types matched ${p.types} of the time.${id === 'alaska' ? '' : ' No SNOTEL stations are used in most of this area, only weather models.'}${p.north && lat > p.north ? ' <b>We had no pits this far north to test it on.</b>' : ''}</p><p class="s">The numbers below are for the western US.</p>` : ''; };
