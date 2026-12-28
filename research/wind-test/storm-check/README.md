# Score the December 28 to 30 storm: Weather Service gusts or our average

Written December 27, 2026. **Not run yet.** This is a test. It changes nothing on the site.

**When:** December 31 or later. There is no rush, because the measurements stay online.

**What you need:** this note, `forecasts-dec28-30.csv` and `score_storm.py`, in one folder. Python 3.9 or newer, no packages. Allow `mesonet.agron.iastate.edu` and `wcc.sc.egov.usda.gov` in network settings.

**Run:** `python3 score_storm.py forecasts-dec28-30.csv`

It takes about a minute and prints each station's measured top gust from 6 AM to 6 PM beside both forecasts, then the averages. If a line says "429", wait a few minutes and run it again.

## What was saved
Both forecasts as they stood about 12:30 PM Pacific on December 27, for 91 stations and 113 ski areas. `nws` is the Weather Service, `avg` is our average, and the other columns are the models in it.

## What to look for
1. **Exposed, Tahoe** (Homewood and Tahoe Donner): which has the smaller miss?
2. **NWS 55+ and ours under 55:** did the measured gust reach 55?
3. The Palisades Tahoe SNOTEL line. It is the closest station to the ski area's upper mountain, though trees may shelter it.

## What we already know
- Fall 2026, day before, Tahoe exposed stations: NWS typically missed by 5.7 mph, ours by 3.7, over 176 station-days.
- All 13 exposed stations in the West: 6.7 against 6.2.
- Both miss most 55 mph days: ours caught 6 of 27, NWS 4 of 27.
- Outside Tahoe last winter, NWS was closer on windy days.

Three days is a small sample. Add it to these results, and don't let it overturn them alone.

## Limits
- No station we may use sits on a Tahoe ridge top, so the largest NWS numbers there can't be checked this way. Don't use Synoptic, MesoWest or CDEC without permission.
- Exposed stations can ice up in a storm. The script skips days with too few readings or a sensor stuck at zero.

---

# Also: did lifts go on hold when our gust said so?

Last winter and this December, our average gust predicted lift holds at five resorts far better with a cutoff of about 28 to 36 mph than with today's 55. This week tests it again.

**When:** December 31 or later. **Extra file:** `score_lifts.py`. The three commands to run are at the top of it.

It compares Palisades Tahoe, Mammoth, Deer Valley, Heavenly and Kirkwood with a public archive of posted lift status. A hold day means 2 or more lifts held.

- **Expected:** holds on all three days at Palisades, Mammoth, Heavenly and Kirkwood, and none at Deer Valley.
- **Before this week, December 8 to 27:** 15 of 21 hold days caught, with 5 false alarms on 79 other days.
- **Worth noting:** which lifts were held, and the wind direction. Siberia Express at Palisades may be sensitive to east wind, but that rests on a few days.
- Use the archive only for testing. Don't put its data on the site.
