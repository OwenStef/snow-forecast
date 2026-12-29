"""python3 table.py TRAILS.parquet WX PITS OUT.parquet -- round 2: one row per storm, day and kind of trail, for trails that were open just before the storm."""
import os, sys, numpy as np, pandas as pd
from feats import storms
trails, wx, pits, out = sys.argv[1:]
D2 = {'DoubleBlack','Double Black','Extreme','Extremely Difficult','Extreme Terrain','extreme','extreme_terrain'}
D1 = {'Black','Advanced','Expert','Very Difficult','Black Diamond','expert','advanced','black'}
E1 = {'Blue','Intermediate','Difficult','Slightly Difficult','Green','Easy','Easiest','Novice','Advanced Intermediate','intermediate','novice','easiest'}
d = pd.read_parquet(trails); f = d['diff'].astype(str)
d['cls'] = np.where(f.isin(D2), 'double', np.where(f.isin(D1), 'black', np.where(f.isin(E1), 'easier', 'other'))); d.loc[d.resort.isin(['crystal','mammoth']) & (f == 'Difficult'), 'cls'] = 'black'
R = []
for a in sorted(os.listdir(wx)):
    r, win = a[:-5].rsplit('-', 1); q = d[(d.resort == r) & (d.cls != 'other')]; piv = q.pivot_table(index='day', columns=['cls','area','trail'], values='open', aggfunc='last', observed=True).astype(float)
    for first, back, rows in storms(f'{wx}/{a}', f'{pits}/{a}'):
        pre = piv[(piv.index < first) & (piv.index >= back)].tail(3)
        if len(pre) < 2: continue
        was = pre.sum() >= 2
        for row in rows:
            if row['day'] not in piv.index: continue
            row.update(area=r, winter=win)
            for c in ('double','black','easier'):
                if c in piv.columns.get_level_values(0): v = piv.loc[row['day'], c][was[c]]; row['n_'+c] = int(v.notna().sum()); row['o_'+c] = float(v.sum())
            R.append(row)
x = pd.DataFrame(R); x.to_parquet(out); print(x.shape, x.storm.nunique(), 'storms')
