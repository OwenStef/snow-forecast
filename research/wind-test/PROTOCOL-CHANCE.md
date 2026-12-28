Written December 28, 2026 (UTC), before fitting anything to the new records.

Question: can the site give a chance of a wind hold for each day, by resort, that is honest and better than today's yes-or-no warning?

Outcome: 2 or more lifts on hold between 8 AM and 3:30 PM, as in today's warning. Resorts that name the cause count wind holds only. For Palisades before 2025-26: the parsed operations posts in evmonaha880/tahoe-lift-rulebook, wind holds plus holds with no stated cause.
Records: jacobschulman/ski-run-scraper (23 resorts, Nov 2025 on), tahoe-lift-rulebook (Palisades, 2018 on; used where our forecast archive reaches, winter 2023-24 on), and small December 2026 records for Winter Park, Mt. Bachelor, Telluride, Timberline and others, used only as a check.
Wind tried: average gust of our models (what the site shows), each model alone, spread between models, average wind speed, wind near 10,000 ft, direction, hours over 30 mph, Weather Service gust, speed and direction, and measured wind (as a ceiling only, since it can't be known ahead).
Methods: a smooth curve on gust for each resort, pulled toward the shared curve when a resort has few hold days; the same with each extra input; a tree method on everything.

Judging, never on days used for fitting:
1. Whole weeks left out in turn, all winters before December 2026.
2. Palisades: whole winters left out.
3. December 8 to 27, 2026, once, with forecasts really made 1 to 5 days ahead, using numbers fitted only on earlier winters.
Score: Brier (squared miss of the chance), compared with (a) today's warning turned into its own two rates, (b) the resort's usual rate. Uncertainty by resampling weeks. Also whether "40%" days really hold about 40% of the time.

An extra input is kept only if it lowers the left-out Brier score in at least 90% of week resamples. Otherwise the simplest version wins.
A resort gets a chance on the site only if all hold: 15 or more hold days on record; beats (a) or, where there is no warning now, (b), in at least 90% of resamples on left-out weeks; its chances add up to about the number of holds seen; and it isn't worse than (b) in December 2026.
Single lifts: same test, 15 or more hold days for that lift.
Further ahead: the forecast's own error at 1 to 5 days, measured on fall 2026 forecasts, is used to pull chances toward the middle.

Change made after a first run: for Palisades posts before 2025-26, only holds the post calls wind holds count. Where the posts and the lift status record overlap (83 days in 2025-26), that label made 11 mistakes (all misses) against 18 with unnamed holds included, so it is the closer match. This was decided from the two closure records, not from wind, but after seeing a first score.
