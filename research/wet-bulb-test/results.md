# Wet bulb rain/snow test, December 27, 2026

**Verdict: the full rule does not pass section 8, item 4. The site was not changed.** Today's rule: half snow at 1.5 °C air temperature. Tested rule: half snow at 1.0 °C wet bulb, using each model's own humidity.

| Condition | Winter 2024-25 (tuning) | Winter 2025-26 (check) | Met? |
|---|---|---|---|
| Airports: more hours right | 85.9% to 87.9% | 87.4% to 88.1% | Yes |
| Airports: 5 of 6 months | 6 of 6 | 3 of 6 (6 of 6 without faulty stations) | No as planned |
| SNOTEL: smaller miss in snow share | 0.159 to 0.156 | 0.162 to 0.158 | Yes, by about 2% |
| SNOTEL: 5 of 6 months | 5 of 6 | 4 of 6 (March and April lose) | **No** |
| Snow share no further from observed, airports | 3.2 points low, becomes 2.1 high | 0.8 low, becomes 4.1 high | **No** |
| The same, SNOTEL | 8.7 high, becomes 8.9 | 8.3 high, becomes 8.2 | No, just barely |

- **Size:** 52,504 and 37,472 airport hours (observed -3 to 6 °C, rain or snow only, about 315 stations); 17,154 and 15,325 SNOTEL station days (0.3 in or more of water, about 815 stations). All 11 models, day 1 weights.
- **Faulty stations:** Beaver, Utah reported rain in dry weather for hundreds of hours and caused most of the airport month losses. It was found after the check winter was scored, so the planned result stands and the corrected one is shown beside it. Removing 12 suspect stations gives 87.5% to 88.9% in 2025-26, still with more drift (1.4 low, becomes 3.0 high).
- **Humidity from the Weather Service blend (NBM) only,** the closest to what the live site could use without extra calls: airports 85.9 to 88.4% and 87.4 to 88.9%, but no SNOTEL gain in the check winter (0.1616 to 0.1621).
- **Tuning** found nothing better than the proposed 1.0 °C wet bulb, or meaningfully better than 1.5 °C air.
- **November 1 to late December 2026,** an extra look: wet bulb was better at airports (88.6 to 89.5%) and SNOTEL (0.153 to 0.147), with less SNOTEL drift.

## Snow level line only
| | 2024-25 | 2025-26 | Months won |
|---|---|---|---|
| Today, air 1.0 °C | 83.1% | 85.5% | |
| Air 1.5 °C | 85.2% | 86.7% | 5 and 5 |
| Wet bulb 1.0 °C, each model's humidity | 87.5% | 87.6% | 6 and 5 |
| Wet bulb 1.0 °C, blend humidity | 87.1% | 87.8% | 6 and 5 |

The line was scored at airports only. SNOTEL cannot test it.

## Limits
- The free files hold only each model's first hours, so this tests the rule, not a 3-day forecast. ECMWF AI is missing before February 2025.
- SNOTEL is an imperfect judge: gauges under-catch snow and melt hides some gain, most in March and April. Other ways of cleaning it left the 2025-26 month count at 4 or 5 of 6, and counting days from 0.1 in up erased the gain that winter (0.1924 to 0.1928).
- NBM stood in for the Weather Service grid humidity, which has no archive here.

Definitions fixed before the check winter was scored: `PROTOCOL.md`. Scripts and full output are in the same folder.
