# Storm Sense against PowderBench, December 28, 2026

Nothing was submitted. PowderBench (MIT, github.com/andrewnakas/powderbench) keeps every team's past forecasts, so ours was rebuilt for the same stations and days.

- **Ours:** the site's rule and weights (`places.mjs`, `engine.mjs`) on Open-Meteo's published model runs from 12Z the day before, which were out before PowderBench's 00Z deadline. Water at 85 stations matches the forecast the site saved for December 26 (r 0.97 to 0.99, `check-against-live-site.txt`).
- **Scores:** average miss over 24, 48 and 72 hours, on rows every compared team filled.
- **`results-depth-sensors.txt`:** 814 western SNOTEL stations, November 21 to December 25. Truth is the daily rise in snow depth, which settling makes smaller than new snow. Ours is 29% above it.
- **`results-ruler.txt`:** people who measure new snow, November 21 to December 18. This is the fair test of our inches.
- **`results-east-by-temperature.txt`:** where the excess outside the West comes from.

Limits: 5 weeks or less. The western weights were fitted partly on this fall, but equal weights score almost the same here. Storm days are few: 76 station days of 6 in or more in the West, 21 elsewhere. November 26 and 27 make up a large part of the excess in the East.

**Later the same day:** pull request 59 changed the snow rule in the Northeast, Mid-Atlantic and Midwest because of the eastern result. The scores here are from before it. To rerun, take the rule from the current `places.mjs` and `engine.mjs` (these scripts hold a copy of the old one), and use only storms after December 28, 2026, because the new rule was tested on this fall.
