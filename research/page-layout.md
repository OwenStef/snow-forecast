# A simpler ski area page, December 28, 2026

Caleb asked for this: too much information and too many dropdowns, make it more intuitive. Nothing was taken off the site. It was moved.

## What was measured

On a 390 by 844 phone, Palisades Tahoe during a storm.

| | Before | After |
|---|---|---|
| Rows to open | 13 | 6 |
| Shown without a tap | Best day card, day buttons | Storm with its chart, next 10 days with the best day marked, trail map |
| Numbers in the header | 3 totals and 3 ranges | 1 large total, its range, and 2 small totals |
| Height | 2.3 screens, nearly all closed rows | 4.2 screens, of which the map is about one |
| Region page: rows of controls | 2 | 1, with the height as a menu beside the sort order |

The page is longer than before. That was on purpose: scrolling past an answer is easier than guessing which of 13 rows holds it.

## What was tried or considered

- **Rows with short answers (used until now).** It was built to avoid a long page. With 13 of the same weight, nothing stood out, and several answers ran to 3 or 4 lines.
- **One "More detail" entry that holds the other rows.** Not built. It would put dropdowns inside a dropdown.
- **Tabs inside the page (forecast, map, detail).** Not built. The app already has 6 tabs, and a storm warning could sit on a tab nobody opens.
- **Two rows for weather and for day and night.** They showed the same days twice, a third time as day buttons, so they became one list.
- **On a wide screen, rows at the left with one section open beside them.** Replaced: it left the storm and the days on separate screens. Touring spots keep it.
- **A "Radar and more" button above the trail map.** Tried and dropped: the map has its own Full map button.
- **"No station reading here" as a row.** Dropped. A row that opens to nothing is noise.

## Traps found

- An opened card at the bottom of a wide screen showed nothing, because its section opened below the edge. The page now scrolls to it.
- The trail map pushed everything below it down when it loaded. Its room is now kept.
- Keeping titles beside a menu on one line made pages scroll sideways where a region's name is long.

## Not checked

A real iPhone, Safari, a screen reader, or real people. Simulated testers were skipped at Caleb's request. Touring spots (7 screens) and day pages (3 screens) are still long, and were left as they were.
