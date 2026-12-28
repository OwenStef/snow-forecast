# Open items

From the project's notes of December 27, 2026, checked against the code on December 28. **A list, not approved work.** Ask the project owner before building anything that changes the site's look, accounts, saved stars, web address or the data the widgets read. Tests still running are in [README.md](README.md).

## Could be built

- **Tests on pull requests.** No workflow runs `node --test` when a pull request opens. The browser tests also need Playwright.
- **More snow and rating sources:** [data-sources.md](data-sources.md).
- **Better forecasts:** [outside-projects.md](outside-projects.md).

## Touring spots

- **No checked parking point, so no Directions button:** Mount Tallac, Sonora Pass, Tioga Pass, Bishop Creek, Echo Peak, Virginia Lakes, Lamoille Canyon, June Lake, Onion Valley, Mount Adams South Climb, Bullion Basin, Anthony Lakes Backcountry, Santiam Pass, Chinook Pass, Banner Summit, Redfish Lake, Smoky Mountains, Lick Creek Summit, Saint Regis Basin, Roman Nose, Rabbit Ears Pass, San Francisco Peaks, Quandary Peak, Buffalo Mountain, Ophir, Independence Pass, Snodgrass Mountain, Togwotee Pass, Teton Canyon, Arctic Valley Backcountry, Bolton Valley Backcountry and Mount Mansfield West Side.
- **Leave Saint Regis Basin without directions** until Lookout Pass says where to park.
- **Most parking and access facts came from reading, not visits.** Recheck every rule and link each October and update `CHECKED` in `spots.mjs`.
- **Ask before adding a spot.** Some were left out on purpose, for access, safety or because locals asked.

## Known or possible bugs

- "The forecast could not be loaded" on a first try. Seen by simulated testers, never reproduced. The page now retries.
- European ratings often expire about when the next one is published, so the page can say Expired until the next refresh.
- Norway's ratings show as 1:00 AM to 12:59 AM, because the feed marks days in UTC.
- On December 27 the depth sensors nearest Hood Meadows, Silver Mountain, Vail, Copper, Washington Pass, Thompson Pass and Summit Lake were not working.

## Never tested

- Most pages on a real iPhone, and any page in real airplane mode, with large text or with a screen reader.
- Opening the right page by tapping an alert, and alerts on Android.
- The Scriptable widget on a real iPhone.
- Directions opening in Apple Maps.

## Risks

- Free hosting of Open-Meteo's files could end. The normal address covers only the older, slower schedule.
- The Weather Service's request limit isn't published. Each new US place adds about 3 requests a refresh.
- Safari can delete saved stars after 7 days without a visit, unless the site is on the Home Screen or the person has an account.
- `public/index.html` is large and most features touch it, so keep branches small and pull often.
- The repo has no license file, so what others may do with the code isn't stated.
