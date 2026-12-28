# Correcting storm odds: rules fixed before any correction was scored

Written December 27, 2026. Already seen before this was written: the odds as they are, over the whole autumn at snow stations
(low chances came true too often). Last winter, new-snow gauges and every corrected score had not been seen.

**Data.** Every ECMWF and GFS ensemble run from 00Z, western US.
- Fit: October 1 to November 20, 2026, days 2 and 5.
- Check 1: November 23 to December 22, 2026, days 2 and 5. Days 1, 3 and 7 are looked at too.
- Check 2: winter 2025-26, every 4th day, days 2 and 5. The site's average as issued doesn't exist for then, so the runs are used without the
  centering step.
- Measured: gain in snow water at SNOTEL (0.1, 0.6, 1.2 in), and new snow in inches at valley gauges (1, 6, 12 in, the site's own amounts).

**Candidates** (each run stays centered on the site's average, then is allowed to be off by some amount)
1. By a share of its total (one number). 2. By a fixed amount plus a share of the limit (two numbers). 3. Number 1 plus one factor on the totals.
Fitted to both kinds of measurement together, counted equally, by squared error of the chance. The simplest one within 0.5% of the best is used.

**Pass: all of these**
1. Squared error of the chance is at least 1% lower in check 1, at both kinds of gauge, and the 90% range from resampling days is below zero for the two together.
2. The same direction in check 2, at both kinds.
3. Where the site says 5 to 40%, the gap between said and happened shrinks at both kinds of gauge, in both checks.
4. No amount (1, 6, 12 in) gets worse by more than 1% in either check, both kinds together.
5. When nearly no run has snow, the chance shown stays under 5%.
Fewer than 10 days with 6 in or more measured at 3 or more stations in a check means "can't tell", and the odds stay as they are.
