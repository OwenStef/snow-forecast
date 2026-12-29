"""python3 lifts.py RULEBOOK_DIR WB_DIR WX PITS OUT.parquet -- round 3: lifts and gates over steep ground in older winters, one row per lift and storm day."""
import os, sys, pandas as pd
from feats import storms
rb, wb, wx, pits, out = sys.argv[1:]
d = pd.read_csv(f'{rb}/results/baseline_lift_days.csv.gz', low_memory=False); UP = ['KT-22','Headwall','Siberia','Granite Chief','Silverado','Olympic Lady','Emigrant','Summit','Sherwood','Lakeview','Scott','Alpine Bowl']
d = d[d.lift.isin(UP) & (d.in_season == 1) & ((d.scheduled == True) | (d.held == 1) | (d.closed_all == 1))]
d['y'] = (((d.held == 1) & (d.held_mech != 1)) | (d.closed_all == 1)).astype(float); d['wind'] = d.held_wind
O = {'palisades': d.rename(columns={'date': 'day'})[['day','lift','y','wind']]}
p = pd.read_csv(f'{wb}/Data/PowDayHistoryClean.csv'); p['day'] = p.time.str[:10]; p = p[p.lift.isin(['Peak','Harmony','Symphony','7th Heaven','Glacier','Crystal','Showcase',"Spanky's Ladder",'Flute Bowl','Blackcomb Glacier'])]
p['season'] = pd.to_datetime(p.day).dt.year + (pd.to_datetime(p.day).dt.month > 8); first = p[p.day_status == 1].groupby(['season','lift']).day.min().rename('first'); p = p.join(first, on=['season','lift']); p = p[p.day > p['first']]; p['y'] = 1. - p.day_status; p['wind'] = 0
O['whistlerblackcomb'] = p[['day','lift','y','wind']]; R = []
for a in sorted(os.listdir(wx)):
    r, win = a[:-5].rsplit('-', 1); by = dict(tuple(O[r].groupby('day')))
    for _, _, rows in storms(f'{wx}/{a}', f'{pits}/{a}'):
        for row in rows:
            q = by.get(row['day'])
            if q is None or not ('12-05' <= row['day'][5:] or row['day'][5:] <= '03-31'): continue
            for l, y, w in q[['lift','y','wind']].values: R.append({**row, 'set': r, 'area': f'{r[:4]} {l}', 'winter': win, 'y': y, 'wind': w, 'w': 1/len(q)})
x = pd.DataFrame(R); x.to_parquet(out); print(x.shape, x.groupby(['set','winter']).agg(storms=('storm','nunique'), days=('day','nunique'), closed=('y','mean')).round(2).to_string()); print(x.groupby('area').y.agg(['size','mean']).round(2).to_string())
b = pd.cut(x['size'], [0,25,40,60,100,400]); print('\nshare closed by day of storm and its size in cm'); print(x.pivot_table(index=['set', b], columns='k', values='y', observed=True).round(2).to_string())
