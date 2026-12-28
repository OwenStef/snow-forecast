# Snow type: test results, December 27, 2026 (current version, with the scale)

`Hours.snowType()` places the falling snow on a scale of inches of snow per inch of water, and names it: wet, heavy snow (under 9), dense powder (9 to 12), soft powder (12 to 15) or light, dry powder (15 or more). In the Sierra Nevada the first one is "Sierra cement". It changes no snow total. The scale comes from the temperature while it snows and the water in 24 hours, fitted on snowfalls in winters 2024-25 and 2025-26 whose snow and water were both measured (GHCN-Daily and CoCoRaHS). The band is the middle half of past snowfalls like it. Forecasts were from the first hours of each run.

| Winter 2023-24, not used to fit the scale | West | East and Midwest |
|---|---|---|
| Snowfalls inside the band, which should be half | 52% | 48% |
| Wet, heavy snow: denser than typical snow (12:1) | 86% | 89% |
| Light, dry powder: lighter than typical snow | 81% | 80% |

Blower (20:1 or lighter) is the light end of the scale, but no forecast is called blower, because no rule tried got it right most of the time: 36% in the West and 42% in the East at best. "Cascade concrete" fell short in a first test, and nothing in the data shows graupel. The words show only where they were tested: the US without Alaska. Most observers were lower than ski area summits (the median western one is at 5,900 ft), and NBM and HRRR, which count most on the site, were not in the test. ECMWF forecasts from November and December 2026 still held up in the West 3 and 5 days ahead (wet 80% and 77%, light 77% and 77%), though the band held 42 to 43% of snowfalls and not half. Snow that starts more than 5 days out gets no word.

The totals use `snowRatio()`, which gives 10 or more in cold snow however wet the storm is, so in big, wet storms they run deeper than this scale would. New snow also settles before observers measure it.

`Hours.coldClear()` is true for a cold, clear night after a thaw. In February to April 2026, 73% of those nights were measured below freezing and clear at 46 western airports, against 31% of all nights after a thaw. Whether the snow refroze was not measured, so never write that it did.


Rules fixed before scoring: `PROTOCOL.md`. Scripts are in the same folder.

---

# Earlier version, words only (replaced)

Words come from the air temperature at that height while snow falls. Snow totals are unchanged.

| Winter 2023-24, scored once, not used to choose the words | West (8,299 snowfalls) | East and Midwest (5,148) |
|---|---|---|
| Wet, heavy snow: denser than typical (12:1) | 90% | 95% |
| Light, dry powder: lighter than typical | 86% | 81% |
| Middle inches of snow per inch of water: wet, dense, soft, light | 6.5, 11.3, 14.1, 16.7 | 5.7, 10.7, 13.6, 18.5 |

- **First version failed.** It claimed exact density classes and missed its own bar on winter 2025-26 (West light 59%, East wet 50%, East light 54%, needed over 60%). The temperatures stayed; the claim was loosened, then tested on 2023-24. See PROTOCOL.md.
- **Days ahead (ECMWF alone, West, Nov-Dec 2026):** 3 days: wet 91%, light 87%. 5 days: wet 76%, light 84%. Small samples (67 to 137 per word).
- **Blower (20:1 or lighter):** 33% (West) and 45% (East) of the light, dry days. Not used.
- **Sierra cement:** 64% of wet days in California and Nevada were truly heavy (under 9:1), 80 days. Used only in the Sierra Nevada.
- **Cascade concrete:** 58% on 33 days, needed 60%. Not used.
- **Graupel:** nothing in the saved forecast data identifies it. Not used.
- **Humidity and wind:** added almost nothing once temperature was known.
- **Cold, clear night after a thaw:** 73% of 212 such nights were measured below freezing and clear at 46 western airports, against 31% of all nights after a thaw (Feb 15 to Apr 30, 2026). One forecast model. Whether snow refroze was not measured.

Limits: most observers sit lower than ski area summits. NBM and HRRR, the models that count most on the site, were not in the test. Not tested in Alaska, Canada, Japan or Europe, so no words show there. A change during one storm was checked only between back-to-back days.
