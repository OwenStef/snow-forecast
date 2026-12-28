# When is snow drifting? Rules fixed before scoring, December 28, 2026
**Data.** Col du Lac Blanc, France, 2,720 m: measured drifting snow (Col station, Dec to Mar, 10 minutes) with air temperature and snow depth from the Lac Blanc station nearby. Hours with 4+ valid readings.
**Drifting hour.** Mean flux from 0.2 to 1.2 m above the snow of 1 g/m2/s or more. Also shown at 0.3 and 3, because falling snow alone can register at low values.
**Fit** on winters before July 2016. **Score once** on winters 2016-17 to 2021-22.
**Rules.** A: wind over one cut. B: wind cut that depends on temperature (Li and Pomeroy's shape). C: wind cut that is lower when 5 cm or more of new depth came in the past 72 hours, and higher when the air has been above freezing since. D: logistic on all of these.
**Score.** Skill at calling drifting hours (hits / (hits + misses + false alarms)), with whole winters resampled for the range. A richer rule is kept only if it beats A by 0.02 or more and the range excludes zero.
**Second place.** Gotschnagrat, Switzerland, Feb to Mar 2019: rule A's cut, unchanged.
**Not a forecast test.** This uses measured wind. Forecast wind at ridges is less certain.

# Can weather-model wind tell which slopes are wind loaded? Rules fixed before scoring
**Data.** SnowPilot pits where the observer filled in wind loading (yes, previous or no). The 1,147 locked pits were left out by the snow pit thread before this file was made. US and Canada, December to April, winters 2017-18 on, aspect given, slope 20 degrees or more. 1,500 drawn at random, at most 3 per place (0.1 degree) and winter. Observers dig where they expect loading, so shares are not shares of all slopes.
**Wind.** Hourly 10 m wind from Open-Meteo's archive at the pit, for the 72 hours up to noon local time on the pit day.
**Lee.** The slope faces within 60 degrees of where the wind blows to. Windward: within 60 degrees of where it comes from. Side: the rest. Direction is the mean weighted by wind speed to the fourth power, because the measured drifting snow above rises about that fast.
**Question 1.** Is "yes" more common on lee slopes than windward ones, and does the gap grow with wind? Ranges by resampling places.
**Question 2.** Rank pits ("yes" against "no") by: wind speed alone; lee alone; drift load (sum of speed to the fourth power times the cosine toward lee, never below zero). Score is the chance that a "yes" pit ranks above a "no" pit (0.5 is a coin toss). Useful on the site only at 0.70 or more.

# Third test: does measured ridge wind tell which slopes are loaded? Rules fixed before scoring
**Ridge station.** Of the 2,112 western stations in `terrain-wind/`, those standing above at least 80% of the ground within 1 km and within 5 km.
**Pits.** Western US, December to April, winters 2013-14 on, aspect given, slope 20 degrees or more, none locked, nearest ridge station with readings within 25 km. At most 3 per place and winter. This includes some pits from the second test, but no station wind was looked at then.
**Wind.** Station readings for the 72 hours up to noon on the pit day, at least 48 hours of speed and direction.
**Score, as before.** Drift load (speed to the fourth power times the cosine toward lee, summed) ranks "yes" above "no" pits. **Passes at 0.70 or more.** Beside it, on the same pits: weather-model wind, wind speed alone and lee alone.
**One richer version.** A straight-line (logistic) mix of drift load, lee, new snow and temperature over the 72 hours (from the weather archive), fitted on winters up to 2020-21 and scored on 2021-22 on. Same bar.
**Also shown.** Stations within 8 and 16 km, and those within 300 m of the pit's height. These are for reading, not for picking a winner.
**The note itself.** It would name lee slopes when station wind reached 23 mph for an hour or more. Reported: share of "yes" on slopes it would name, and on all others.
