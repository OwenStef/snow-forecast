// How the model did against real pits. Run the test again and change these numbers whenever the model or its inputs change.
const ROWS = [
  ['Snow depth, typical miss', '21%', '30%', '18%'],
  ['Layer types that match', '59%', '53%', '67%'],
  ['Hardness, typical miss in steps (fist, four finger, one finger…)', '0.8', '1.0', '0.9'],
  ['Crust in the top 3 feet, yes or no', '66%', '56%', '62%'],
  ['Facets or depth hoar at the base, yes or no', '63%', '63%', '80%'],
  ['First weak layer listed is one the observer marked', '69%', '57%', '69%'],
  ['One of the three listed is', '94%', '94%', ''],
];
export const TESTED = `<h2 id="tested">How it did against real pits</h2>
<p><b>The first weak layer it lists is one the observer marked in 7 of 10 pits. In 3 of 10 it is not.</b> Naming three gets one right in 9 of 10, but three fixed depths do as well, so the help is in the order. We scored it once, on 1,145 real pits in the western US from winters and places not used to set it up.</p>
<table><thead><tr><th scope="col"></th><th scope="col">Model</th><th scope="col">Simple guess</th><th scope="col">Real pit nearby</th></tr></thead><tbody>${ROWS.map(([a, ...b]) => `<tr><th scope="row">${a}</th>${b.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table>
<p class="s">A weak layer counts when it is within 4″ or 10% of the depth. The simple guess is a pit from another winter, and for weak layers it is 60% of the way down, or 25, 50 and 75%. A real pit nearby was dug within 3 days and 3 miles on the same aspect. Only 289 pits had one, and there the model’s first pick was hardly better than the simple guess (69% and 66%). The first five rows use the 648 most complete pits.</p>
<ul><li><b>North aspects:</b> these are its best. The model for the right aspect fit better than the one for the opposite aspect in 82% of pits.</li><li><b>South aspects:</b> only 23%. It changes sunny slopes too much, so trust those least. Since this test we run southeast to southwest slopes at half their steepness. That fit 357 other pits a little better, 61% of layer types against 60%.</li><li><b>Pits with more than one weak layer:</b> the first pick finds 60% of all marked layers, and the three together 91%.</li><li><b>Depth:</b> it was too shallow by 17% in a typical pit. In Washington, Oregon and California the typical miss was 27%. Since this test we stretch thin snow by up to a third. At 171 places where people measured the depth by hand, that took the typical miss from 22% to 20%, and it is still a little too shallow.</li><li><b>False alarms:</b> about half of the weak layers it lists were not marked in the pit. It lists three on purpose, because missing one is worse.</li><li><b>Buried surface hoar:</b> it cannot name it. In 95 of 110 cases one of the three was at the old surface where the hoar was.</li></ul>`;
