// How the model did against real pits. Run the test again and change these numbers whenever the model or its inputs change.
const ROWS = [
  ['Snow depth, typical miss', '18%', '28%', '18%'],
  ['Grain types that match', '55%', '55%', '64%'],
  ['Weak layer found within 4″ or 10% of the depth', '74%', '74%', '90%'],
  ['Crust in the top 3 feet, yes or no', '61%', '55%', '67%'],
  ['Facets or depth hoar at the base, yes or no', '57%', '66%', '76%'],
];
export const TESTED = `<h2 id="tested">How it did against real pits</h2>
<p><b>It gets the snow depth about right. It does not find weak layers better than a simple guess.</b> We compared it with 600 real pits in the western US, from winters and places that were not used to set it up. It stopped early on 12 of them.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Model</th><th scope="col">Simple guess</th><th scope="col">Real pit nearby</th></tr></thead><tbody>${ROWS.map(([a, ...b]) => `<tr><th scope="row">${a}</th>${b.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="s">The simple guess is a pit from another winter for the first two rows, always naming half and 80% of the way down for weak layers, and always saying yes for the last two. A real pit nearby was dug within 3 days and 3 miles on the same aspect.</p>
<ul><li><b>North aspects:</b> the model for the right aspect fit better than the one for the opposite aspect in 79% of pits.</li><li><b>South aspects:</b> only 29%. It melts sunny slopes too much, so trust those least.</li><li><b>False alarms:</b> about 1 in 4 weak layers it lists was not in the pit.</li><li><b>Buried surface hoar:</b> it named none of the 48 in the test.</li></ul>`;
