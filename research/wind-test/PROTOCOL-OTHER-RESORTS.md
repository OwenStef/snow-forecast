# Other resorts, per-lift rules (written before scoring)
- Same wind source (HRRR hourly, 8 AM to noon local mean) and same scoring as PROTOCOL-SUGARLOAF.md. Upper-air level: 850 mb in the East, 700 mb in the West.
- Sunday River: held = "on hold" in any daytime snapshot (7 AM to 5 PM). Dropped: status detail "maintenance", and holds the resort's report calls mechanical or thunder. Ran = open in any daytime snapshot, or scheduled in the morning, with no hold.
- Western resorts: held = the hold flag in the lift-day table already used for the chance work; ran = in service without a hold.
- Pooled test: every lift with 5+ hold days, each lift with its own level, one shared effect for: speed; crosswind share |sin(wind - line)|; upwind shelter angle at the lift for that wind direction. Kept only if it beats speed alone in 90% of resort-week resamples, and also with whole resorts left out for the shared effect.
