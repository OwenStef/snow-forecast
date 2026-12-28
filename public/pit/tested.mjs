// How the model did against real pits. Run the test again and change these numbers whenever the model or its inputs change.
const ROWS = [
  ['Snow depth, typical miss', '19%', '28%', '16%'],
  ['Layer types that match', '64%', '55%', '67%'],
  ['Crust in the top 3 feet, yes or no', '64%', '56%', '66%'],
  ['Facets or depth hoar at the base, yes or no', '73%', '66%', '76%'],
  ['Weak layer found within 4″ or 10% of the depth', '66%', '77%', '83%'],
];
export const TESTED = `<h2 id="tested">How it did against real pits</h2>
<p><b>It gets the depth and the types of layers nearly as well as another real pit nearby. It finds the weak layer that matters less often than a simple guess does.</b> We compared it with 500 real pits in the western US, from winters and places that were not used to set it up. It stopped early on 13 of them.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Model</th><th scope="col">Simple guess</th><th scope="col">Real pit nearby</th></tr></thead><tbody>${ROWS.map(([a, ...b]) => `<tr><th scope="row">${a}</th>${b.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="s">The simple guess is a pit from another winter for the first two rows, always yes for the next two, and always half and 80% of the way down for weak layers. A real pit nearby was dug within 3 days and 3 miles on the same aspect.</p>
<ul><li><b>North and east aspects:</b> these are its best. On north, the model for the right aspect fit better than the one for the opposite aspect in 81% of pits.</li><li><b>South aspects:</b> only 30%. It changes sunny slopes too much, so trust those least.</li><li><b>False alarms:</b> about 1 in 5 weak layers it lists was not in the pit.</li><li><b>Buried surface hoar:</b> it named none of the 42 in the test.</li><li><b>Washington, Oregon and California:</b> it found only 3 of 30 weak layers, and missed the depth by 28%.</li></ul>`;
