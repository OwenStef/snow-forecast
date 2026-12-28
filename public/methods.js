// How each number on the site is worked out, in short briefs. A button with data-how="KEY" opens one: see method() in index.html.
// To add one, add it to LIST and put ${method('KEY')} at the end of the section's small print. Keep a brief under about 150 words, and
// change it together with the code it describes. Plain functions, shared by the page and the tests.
// Each brief gets c = { d, r, u, holds }: the region's forecast and the place on the screen (both missing on pages that mix regions), the
// page's own way of writing units, and Extras.HOLDS. It returns { lead, how: [], tested, misses, more: [] }; only lead is required.
(() => {
// How far each lift hold chance has been tested, by place. A new place in CHANCE (extras.js) needs a line here, and a test fails without one.
const HOLD_TESTS = {
  'palisades-tahoe': 'It was tested on 413 days in three winters, always on weeks left out of the tuning. Days given a 50 to 70% chance had holds on 35 of 47. Days given under 10% had them on 1 of 157.',
  sugarloaf: 'It was tested on 120 days since November 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 22 of 32. Days given under 10% had them on none of 19. In December 2026 it ran high: no day had two lifts held.',
  'sunday-river': 'It was tested on 108 days since November 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 6 of 10. Days given under 10% had them on 5 of 48. In December 2026 it ran high: 1 day in 20 had two lifts held.',
  stowe: 'It was tested on 147 days since November 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 7 of 10. Days given under 10% had them on 3 of 77.',
  stratton: 'It was tested on 152 days since November 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 13 of 20. Days given under 10% had them on 2 of 63.',
  'big-sky': 'It was tested on 121 days since January 2026, always on weeks left out of the tuning. Days given 50% or more had holds on 10 of 15. Days given under 10% had them on 4 of 46.',
  snowbird: 'It was tested on 142 days since January 2026, always on weeks left out of the tuning. Days given 50% or more had holds on 9 of 12. Days given under 10% had them on 8 of 94. In December 2026 it ran low: it said 4 such days and there were 7 out of 20.',
  'park-city': 'It was tested on 133 days since December 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 8 of 13. Days given under 10% had them on 4 of 49.',
  kirkwood: 'It was tested on 124 days since late December 2025, always on weeks left out of the tuning. Days given 50% or more had holds on 19 of 27. Days given under 10% had them on 4 of 59.',
  'whistler-blackcomb': 'It was tested on 594 days in winters 2016-17 to 2020-21 and since November 2025, always on weeks left out of the tuning. Days given 50% or more had two or more upper lifts closed on 19 of 30. Days given under 10% had that on 11 of 384. Last winter it ran low: it said about 10 such days and there were 17 out of 98.',
};
// Which models count more in the average, for the region on the screen.
function average(d) {
  if (d?.weighted) return 'Through day 4, the models that came closest at western snow stations count more: NBM most, then UK Met, ECMWF AI and HRRR. After that every model counts the same.';
  if (d?.leans) return `On day 1, the models that did best here count more: ${d.region === 'canada-bc' ? 'NBM most, then HRRR' : 'UK Met most'}. After that every model counts the same.`;
  return d ? 'Every model counts the same here.' : 'In the western US through day 4, and in British Columbia and Alaska on day 1, the models that did best there count more. Everywhere else they count the same.';
}
const tested = d => d?.weighted ? 'On two past winters at western snow stations, the first hours of this average missed the measured rain and snow water by about 5% less than counting every model the same. This fall, about 3 in 4 days with an inch or more forecast landed inside the range.'
  : d?.leans && d.region === 'canada-bc' ? 'Checked last winter and this fall at gauges in British Columbia, day 1 missed by 13 to 15% less than counting every model the same.'
  : d?.leans ? 'Checked last winter and this fall at Alaska stations, day 1 missed by 3 to 4% less than counting every model the same.'
  : d?.thaw && d.region === 'canada-east' ? 'At 57 stations in eastern Canada that measure new snow, this rule missed by about 9% less than the one before it, over three winters. Totals still ran about 5% high.'
  : d?.thaw ? 'At 450 people who measure new snow in the Northeast, Mid-Atlantic and Midwest, this rule missed by about 10% less than the one before it, over three winters and this fall. Totals still ran about 10% high.'
  : d?.abroad ? 'Forecasts here have not been checked against measured snow.' : '';
// Which models count more for gusts, highs and lows here. d.air = the last day each one is used. NBM and HRRR do not reach Alaska.
function better(d, u) {
  const air = d?.air, far = d?.region.includes('alaska');
  return !air ? [] : [
    air.gust ? `For gusts on days 1 to ${air.gust}, the models that came closest at western wind stations count more: ${far ? 'UK Met most' : 'NBM most, then HRRR and UK Met'}.` : '',
    air.high ? `Highs count ${far ? 'ICON' : 'NBM'} most through day ${air.high}, and get ${air.swing ? `a little more on days with a wide gap between high and low, because the models run too cold on sunny days. After day ${air.swing} every day gets ${u.add} more` : `${u.add} more, because the models run too cold by day`}.` : '',
    air.low ? `Lows count NBM most through day ${air.low}.` : ''];
}
const LIST = {
  total: { name: 'Snow totals', brief: ({ d, u }) => ({
    lead: `Each number is the average of ${d ? `the ${d.models.length} weather models` : 'up to 11 weather models'} we compare. The small range runs from the lowest model to the highest.`,
    how: [
      `Each model gives rain and snow water and temperature for every hour. We adjust the temperature to the height you picked, about ${u.warmer} for every ${u.climb}.`,
      `Below about ${u.temp(d?.thaw ? 32 : 33)} it all counts as snow, above about ${u.temp(d?.thaw ? 35.6 : 36.5)} as rain, and in between as some of each.`,
      `Colder snow is fluffier: about ${d?.thaw ? 9 : 10} times as deep as the water in it near freezing, up to 18 times at ${u.temp(6)} or colder.`,
      average(d),
      d?.scale && d.scale !== 1 ? `The models run too wet in Alaska, so rain and snow are cut to ${Math.round(d.scale * 100)}%.` : d ? '' : 'The models run too wet in Alaska, so rain and snow are cut to 70% there.',
      'A day runs from 6 AM to 6 AM. Today counts only what is still to come.',
    ],
    tested: tested(d), misses: 'New snow settles, and wind moves it, so what you measure can differ. A model that stops early is left out of the days it does not reach.', more: ['agree', 'chances'] }) },
  lists: { name: 'Snow in lists and on the map', brief: () => ({
    lead: 'These are the average of the weather models at mid-mountain, for the next 5 days or the day you pick on the map.',
    how: ['It is the same average as on each place’s own page. There you can also pick the base or the summit.', average()], more: ['total'] }) },
  best: { name: 'Best day to ski', brief: ({ u }) => ({
    lead: 'Each of the next 6 days gets a score, and the highest wins. Today is left out, because last night is already over.',
    how: [
      'New snow counts most: the night before in full, that day’s snow by half, and the day before by a quarter.',
      `Gusts over ${u.mph(30)} take points off, up to 70% at ${u.mph(60)}.`,
      `Rain at the height you picked takes off 70%. A high above ${u.temp(40)} takes off 30%, and one below ${u.temp(5)} takes off 15%.`,
      'Each day further out loses 3%, because it is less certain.',
    ], misses: 'It does not know about crowds, open lifts, or how the snow already on the ground skis.', more: ['total', 'holds'] }) },
  storm: { name: 'Storm times', brief: ({ u }) => ({
    lead: `A storm is ${u.inch(1)} or more of snow at the height you picked, in hours when at least half of the models have snow.`,
    how: [
      'The hours come from the same average as the snow totals, so they add up to about the same amount.',
      'A break of 6 hours or less does not end a storm. Rain at the base right before or after it counts as part of it.',
      '“Heaviest” is the time around the peak when snow falls at 70% or more of the fastest rate.',
      'Past a day and a half most models only give steps of 3 to 6 hours, so we name a part of the day and not an hour.',
    ],
    tested: 'For 244 storms at 46 airports, up to a day and a half ahead, the start was within 3 hours of the first snow report 76% of the time, and the stop 54%. No snow was reported near 16% of the storms we forecast.',
    misses: 'The airports sit lower than the ski areas, where times were not checked.', more: ['total', 'type', 'line'] }) },
  type: { name: 'Type of snow', brief: () => ({
    lead: 'We estimate how deep the snow will be for the water in it, from the temperature while it falls and how much water falls in 24 hours.',
    how: [
      'The scale was fitted on about 56,000 snowfalls from two winters where people measured both the snow and its water.',
      'Under 9 times as deep as its water is wet and heavy, 9 to 12 is dense powder, 12 to 15 is soft powder, and 15 or more is light and dry.',
      'The band on the scale holds the middle half of past snowfalls like this one. The dark line is the middle one.',
    ],
    tested: 'On a third winter, “wet, heavy” snow came out denser than typical 86% of the time in the West, and “light, dry” snow lighter 81% of the time.',
    misses: 'It does not change the snow totals. Most of the measurements came from below the summits. Snow that starts more than 5 days out gets no word.', more: ['storm', 'total'] }) },
  line: { name: 'Rain or snow line', brief: ({ d, u }) => { const us = !d || !d.abroad && !d.region.startsWith('canada'); return {
    lead: `The snow level is the height where falling snow turns to rain. We put it where the ${us ? 'air, corrected for humidity,' : 'air'} is about ${u.temp(33.8)}.`,
    how: [
      `We start from the average temperature of the models at mid-mountain and change it by about ${u.warmer} for every ${u.climb} up or down.`,
      us ? 'Dry air cools falling snow, so it reaches lower. The humidity comes from the Weather Service and covers about 7 days. After that, only the air temperature counts.' : '',
      `The colored rows use air temperature alone, like the snow totals: snow below about ${u.temp(d?.thaw ? 33 : 34)}, rain above about ${u.temp(d?.thaw ? 34.7 : 35.6)}, and mixed in between. So they can differ a little from the line.`,
      us ? 'The Weather Service’s own snow level is shown beside ours as a second opinion.' : '',
    ],
    misses: 'Cold air trapped in a valley can keep it snowing far below the line.', more: ['total', 'storm'] }; } },
  weather: { name: 'Temperature and wind', brief: ({ d, u }) => ({
    lead: d?.air ? 'Temperature and wind are the average of the models.' : 'Temperature and wind are the plain average of the models. Every model counts the same.',
    how: [
      `Lows and highs are adjusted to the height you picked, about ${u.warmer} for every ${u.climb}.`,
      'The gust is each model’s strongest one, averaged. It is one number for the whole mountain, so expect more on top.',
      ...better(d, u),
      !d || !d.abroad && !d.region.startsWith('canada') ? `Where the Weather Service expects gusts at least ${u.mph(10)} stronger, we show its number too. Words for the sky, such as “cloudy”, come from its cloud forecast for 6 AM to 6 PM.` : '',
    ],
    tested: d?.weighted ? 'At about 1,900 western stations in winter 2024-25, the first hours of this gust average missed by about 5% less than counting every model the same, and by 3% less near ski areas. This fall, day 1 lows at 840 snow stations missed by 10% less, and highs by 6% less.'
      : d?.air ? 'Checked at airports near ski areas, last winter and this fall, against counting every model the same. Nearly all of them are in valleys.' : '',
    misses: 'At windy stations in the West this fall, the average ran too low on the windiest days.', more: ['holds', 'line'] }) },
  holds: { name: 'Lift wind holds', brief: ({ r, u, holds = {}, chance, own = {} }) => {
    const at = r && holds[r.id], given = r && chance, shut = r?.id === 'whistler-blackcomb', snowy = ['snowbird', 'park-city', 'kirkwood'].includes(r?.id);
    if (given) return {
      lead: `The chance comes from our wind ${snowy ? 'and snow forecasts' : 'forecast'} and past lift records at ${r.name}.`,
      how: [
        'We average the forecast gusts from 6 AM to 6 PM, with every model counted the same, then look up how often lifts were ' + (shut ? 'closed' : 'held') + ' on past days with that much wind' + (snowy ? ' and new snow.' : '.'),
        snowy ? 'New snow is what we forecast at mid-mountain for the 24 hours before 6 AM. Here wind alone did not pass our test, but wind and new snow together did.' : '',
        'The chance also allows for how far off the wind forecast usually is. So it moves toward the middle for days further out.',
        r.id === 'park-city' ? 'No single lift there had enough holds yet for a chance of its own.' : 'Each lift has its own number, because some stand in more wind than others.',
        shut ? 'It counts days when a lift never opened, once it had opened for the season. The records do not say why, so snow, visibility and avalanche work are in there too.' : 'A hold counts if it came between 8 AM and 3:30 PM, even a short one.' + (snowy ? ' The records do not say why, so avalanche work and other delays are in there too.' : ''),
      ],
      tested: HOLD_TESTS[r.id], misses: 'Wind direction was tried and did not clearly make it better. It does not use live lift status, so ask the ski area before you drive.', more: ['weather'] };
    if (at) return {
      lead: `“Lifts may go on hold” shows when the plain average of the models has a daytime gust of ${u.mph(at)} or more at ${r.name}, up to 5 days ahead.`,
      how: ['That number was set for this ski area on last winter’s lift records. The gust we show counts some models more, so it can be a little different. The wind on the ridges is far stronger than it.', HOLD_TESTS[r.id] ? '' : 'There were too few records here to give a tested percentage.'],
      tested: 'Across five ski areas from December 8 to 27, 2026, it caught 15 of 21 days with two or more lifts on hold the day before, with 5 false alarms on 79 other days.',
      misses: 'It does not use live lift status, so ask the ski area before you drive.', more: ['weather'] };
    if (r && own[r.id]) return {
      lead: `${r.name} publishes the wind speeds at which it expects to hold or close lifts. We show which of them the forecast reaches.`,
      how: ['The gusts are the Weather Service’s, hour by hour from 6 AM to 6 PM, for as many days as it gives them.', 'Where a limit is for wind from one side only, the forecast wind has to come from that side in the same hour.'],
      misses: 'We have no lift records there, so we could not test the limits or give a chance. It does not use live lift status, so ask the ski area before you drive.', more: ['weather'] };
    return {
      lead: 'At Palisades Tahoe, Sugarloaf, Sunday River, Stowe, Stratton and Big Sky we give the chance that lifts go on wind hold, worked out from the gust forecast and past lift records. At Snowbird, Park City and Kirkwood the chance also counts new snow, and covers holds for any reason. At Whistler Blackcomb it is the chance that upper lifts stay closed all day.',
      how: ['At Mammoth, Heavenly and Deer Valley, “lifts may go on hold” shows when gusts pass a number set on each one’s own lift records.', 'At Monarch and Mt. Ashland we show the wind limits the ski area publishes itself.', `Everywhere else we have not tested a number. “Lifts may close” shows only for gusts of ${u.mph(55)} or more.`],
      misses: 'None of this uses live lift status.', more: ['weather'] }; } },
  ground: { name: 'Snow on the ground', brief: ({ d }) => d?.region === 'bc-new-england' ? {
    lead: 'These are depths that Weather Service observers measured. They are not a forecast.',
    how: ['For each spot we show up to three observers within 20 miles, the closest in distance and height first.', 'Observers report about once a day.'],
    misses: 'Most observers are in the valleys, so expect more snow up high.' } : {
    lead: 'These are readings from automatic government snow stations (SNOTEL). They are not a forecast.',
    how: [
      d?.touring ? 'We show up to three stations within 20 miles, the closest in distance and height first.' : 'A ski area gets the station within 15 miles that is closest in distance and height.',
      'The change is today’s depth minus the depth 1 or 7 days before. Snow settles, so the depth can drop while new snow falls.',
      'Water is the weight of the snow, as inches of water. “Normal” is the middle of past years for the same date.',
      d?.touring ? '' : 'In the chart of both winters, readings that jump far from the days around them are left out as faults.',
    ], misses: 'A station is one flat spot. It is not the resort’s own report.', more: ['fell'] } },
  fell: { name: 'What actually fell', brief: () => ({
    lead: 'Measured snow is how much the depth rose at the nearest snow station. Beside it is what we forecast for the same hours.',
    how: [
      'The rise is counted day by day. A day when the snow settled counts as none.',
      'Each reading is steadied with the hours beside it, and depths far off from those around them are dropped.',
      'Water comes from the station’s rain and snow gauge.',
      'The forecast is the last one saved before each day began, worked out for the station’s height and not the ski area’s.',
    ], misses: 'New snow settles while it falls, so measured snow can read low. Wind can add snow or take it away.', more: ['ground', 'total'] }) },
  changes: { name: 'What changed', brief: ({ u }) => ({
    lead: 'This compares the forecast now with the saved one closest to a day old, for the same dates and height.',
    how: ['Today is left out, because it shrinks as the day goes by.', `A change is pointed out when it is at least ${u.inch(2)} and at least a quarter of the larger number.`], more: ['total', 'agree'] }) },
  chances: { name: 'Chances of snow', brief: ({ u, runs }) => ({
    lead: `The European and US centers run their models many times with small differences${runs ? `, ${runs} runs in all` : ''}. The chance is the share of runs that reach each amount.`,
    how: ['Each run is turned into snow by the same rules as our totals.', 'Those runs see the mountains only roughly, so we scale them until their average matches ours.', 'Chances are rounded to the nearest 5%, and fetched once a day.'],
    tested: `Checked last winter and this fall, low chances were too low at mountain stations: ${u.inch(1)} or more, given about 20%, happened 33 to 45% of the time. At valley gauges it happened 11 to 19% of the time.`,
    misses: 'We could not find one correction that fixes both, so treat the chances as a guide.', more: ['total', 'agree'] }) },
  agree: { name: 'How much the models agree', brief: ({ u }) => ({
    lead: 'Each dot is one model’s total for days 1 to 5. Only models that reach all five days are drawn.',
    how: [
      `“Mostly agree” means the lowest and highest are less than ${u.inch(3)} apart, or less than 60% of the average.`,
      '“Differ on how much” means they are less than 1.3 times the average apart. Anything wider is “far apart”.',
    ], misses: 'Models can agree and still all be wrong.', more: ['compare', 'chances'] }) },
  compare: { name: 'Every forecast compared', brief: ({ d }) => ({
    lead: 'Each row is one model, turned into snow by the same rules, so the rows can be compared fairly.',
    how: [average(d), 'The Weather Service row is its forecasters’ own snow amount. It is not part of our average.', 'A star marks a model that stops before the period ends.'], more: ['total', 'agree'] }) },
  day: { name: 'One day, hour by hour', brief: () => ({
    lead: 'The hours come from the same average of the models as the snow totals, and add up to about the same amount.',
    how: [
      'Snow starts and stops at the first and last hour with steady snow in at least half of the models.',
      '“Models with snow” is the share of models that have snow in that hour at mid-mountain.',
      'Day is 6 AM to 6 PM and night is 6 PM to 6 AM. The gust is each model’s strongest one, averaged.',
      '“Cold, clear night after a thaw” describes the weather only. Whether the snow refroze is not known.',
    ], misses: 'Past a day and a half most models only give steps of 3 to 6 hours, so hours are left out.', more: ['total', 'storm', 'line', 'weather'] }) },
  night: { name: 'Last night at the stations', brief: () => ({
    lead: 'These are readings from up to three snow stations near the spot, from 6 PM to 6 AM. They are not a forecast.',
    how: ['New snow is the rise in depth. If the snow settled, it counts as none.', 'Wind is the average of the hourly readings, and the gust is the strongest one.', 'A station that reported less than half the night is left out.', 'Our forecast beside it is the last one saved before that day began, for the nearest station’s height.'],
    misses: 'Stations often sit in sheltered spots, so ridges can have far more wind.', more: ['fell', 'ground'] }) },
  today: { name: 'Today by the hour', brief: () => ({
    lead: 'Snow and temperature are the average of the models at the height you picked. Wind and sky come from the Weather Service where it covers the hour.',
    how: ['The gust is the strongest in each 3 hours.', 'Sun times are worked out for a flat horizon, to within a couple of minutes. First and last light are when the sun is 6 degrees below it.'],
    misses: 'Ridges can be windier, and mountains can hide the sun.', more: ['total', 'line'] }) },
  pack: { name: 'Snowpack drawing', brief: () => ({
    lead: 'The drawing uses only the depth measured at one station.',
    how: ['Snow that was there on a day can only settle or melt after it. So whatever lies above the lowest depth since that day must be newer.', 'That gives the least that can be new and the most that can be old. The real split is somewhere beyond it.', 'A single reading far off from the days on both sides is dropped as a fault.'],
    misses: 'It cannot see layers, wind or how weak the snow is. Your slope will differ.', more: ['layers', 'ground'] }) },
  layers: { name: 'Estimated layers', brief: ({ u }) => ({
    lead: 'A computer looks for old snow surfaces that later storms buried, from the daily weather at one station. Nobody looked at the snow.',
    how: [
      'A surface counts after 3 or more dry days, or after rain, once new snow covers it.',
      `Two or more days of ${u.temp(40)} or warmer with nights below freezing suggest a crust. So does rain.`,
      'Three or more days that were cold for the depth, or swung widely from day to night, suggest weak, sugary snow.',
      'The depth comes from settling each day’s snow until the layers add up to the measured depth.',
    ],
    tested: 'On December 27, 2026, it found 4 of 7 dated layers that forecasters had described near its stations.',
    misses: 'It says nothing about whether a slope is safe. Go by the avalanche center.', more: ['pack'] }) },
};
// The brief as HTML. esc makes text safe, because a place's name can hold any character.
function draw(key, c, esc) {
  const b = LIST[key].brief(c), p = (t, s) => s ? `<p><b>${t}</b> ${esc(s)}</p>` : '', how = (b.how ?? []).filter(Boolean);
  return `<p>${esc(b.lead)}</p>${how.length ? `<ul>${how.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${p('How it has done:', b.tested)}${p('Keep in mind:', b.misses)}
 <p class="lk">${(b.more ?? []).map(k => `<button data-how="${k}">${LIST[k].name}</button>`).join('')}<a href="#sources">All methods and sources</a></p>`;
}
globalThis.Methods = { LIST, HOLD_TESTS, draw };
})();
