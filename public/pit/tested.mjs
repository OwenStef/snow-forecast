// How the model did against real pits. Run the test again and change these numbers whenever the model or its inputs change.
const ROWS = [
  ['Snow depth, typical miss', '18%', '28%', '18%'],
  ['Layer types that match', '64%', '55%', '66%'],
  ['Crust in the top 3 feet, yes or no', '62%', '54%', '70%'],
  ['Facets or depth hoar at the base, yes or no', '72%', '69%', '76%'],
  ['Weak layer found within 4″ or 10% of the depth', '78%', '78%', '88%'],
];
export const TESTED = `<h2 id="tested">How it did against real pits</h2>
<p><b>It gets the depth and the types of layers nearly as well as another real pit nearby. It finds the weak layer that matters about as often as a simple guess does, not better.</b> We compared it with 435 real pits in the western US, from winters and places that were not used to set it up. It stopped early on 11 of them.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Model</th><th scope="col">Simple guess</th><th scope="col">Real pit nearby</th></tr></thead><tbody>${ROWS.map(([a, ...b]) => `<tr><th scope="row">${a}</th>${b.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="s">The simple guess is a pit from another winter for the first two rows, always yes for the next two, and always half and 80% of the way down for weak layers. A real pit nearby was dug within 3 days and 3 miles on the same aspect.</p>
<ul><li><b>North aspects:</b> these are its best. The model for the right aspect fit better than the one for the opposite aspect in 80% of pits. This and the next number are from before we fixed the dates of snowfall on December 28.</li><li><b>South aspects:</b> only 32%. It changes sunny slopes too much, so trust those least.</li><li><b>False alarms:</b> about 4 in 10 weak layers it lists were not weak layers in the pit.</li><li><b>Buried surface hoar:</b> it never names it. In 16 of 24 cases it did list the old surface where the hoar was.</li><li><b>Washington, Oregon and California:</b> it does worst there. In 27 pits it missed the depth by 52%.</li></ul>`;
