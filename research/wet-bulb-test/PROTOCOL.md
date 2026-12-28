Fixed before any 2025-26 score was computed.
Winters: Nov 1 - Apr 30. Tune 2024-25, check 2025-26 (scored once). Nov-Dec 2026 = bonus, not part of the pass test.
Airport hours: routine METAR (FM15), clean rain/drizzle only or snow only (mixed, freezing, pellets, unknown dropped), observed air temperature -3 to 6 C. Snow called when share >= 0.5.
SNOTEL days: PREC gain >= 0.3 in, observed share = WTEQ gain / PREC gain; drop days with WTEQ gain < 0 (melt) or share > 1.3 (gauge fault / undercatch), clip to 1.
Rules, model weights = the site's day 1 weights: AIR (today, 2.5..0.5), LINE (equal mean air T, 1.0), WET (proposal 2..0, each model's own humidity), WET-NBM (proposal, NBM's humidity depression only).
Tuned: centre and width for air and for wet bulb chosen on 2024-25 only, reported as a fairness check.
Pass (section 8 item 4): wet beats today in both winters; in >=5 of 6 months of each winter; on airports AND on SNOTEL; total snow bias no larger than today's.
Confidence: bootstrap over storm days (whole UTC days resampled), since neighbouring stations share storms.
