"""python3 table.py TRAILS.parquet WX PITS OUT.parquet -- one row per area and day: weather, both snowpacks, and how many trails in play were open."""
import json, os, sys, numpy as np, pandas as pd
trails, wx, pits, out = sys.argv[1:]
H = 3600000; DAY = 24*H
D2 = {'DoubleBlack','Double Black','Extreme','Extremely Difficult','Extreme Terrain','extreme','extreme_terrain'}
D1 = {'Black','Advanced','Expert','Very Difficult','Black Diamond','expert','advanced','black'}
E1 = {'Blue','Intermediate','Difficult','Slightly Difficult','Green','Easy','Easiest','Novice','Advanced Intermediate','intermediate','novice','easiest'}
d = pd.read_parquet(trails); f = d['diff'].astype(str)
# Areas that use only one word for steep trails: Crystal calls its hardest trails Difficult.
d['cls'] = np.where(f.isin(D2), 'double', np.where(f.isin(D1), 'black', np.where(f.isin(E1), 'easier', 'other')))
d.loc[(d.resort == 'crystal') & (f == 'Difficult'), 'cls'] = 'black'
d.loc[(d.resort == 'mammoth') & (f == 'Difficult'), 'cls'] = 'black'
R = []
def new(p, ground):  # new snow over a hard base: how it stands
    h = np.array(p.get('h', [])); 
    if not len(h): return {}
    top = h[-1]; k = h > ground + .5
    o = dict(depth=max(0, top - ground))
    if k.sum() < 1 or not all(c in p for c in ('sn','sk','st','rho')): return {**o, 'sn': 6., 'sk': 6., 'rho': 450., 'soft': 0., 'st': 5.}
    deep = k & (top - h >= 10); rho = np.array(p['rho'])[k]; th = np.diff(np.r_[ground, h[k]])
    get = lambda c: np.where(np.array(p[c]) < 0, 6, np.array(p[c]))
    o['sn'] = float(min(get('sn')[deep], default=6)); o['sk'] = float(min(get('sk')[deep], default=6)); o['st'] = float(min(np.array(p['st'])[deep], default=5))
    o['rho'] = float((rho*th).sum()/th.sum()); o['soft'] = float(th[rho < 200].sum()); return o
for a in sorted(os.listdir(wx)):
    X = json.load(open(f'{wx}/{a}')); w = X['w']; P = json.load(open(f'{pits}/{a}')); r = X['id']; tz = X['tz']
    t = np.array(w['t']); ps = np.array(w['psum'], float); ph = np.array(w['ph'] if w['ph'] else np.zeros(len(t)), float); ta = np.array(w['ta']); g = np.array([np.nan if v is None else v for v in w['gust']], float)
    sn = ps*(1-ph); dens = np.clip(67.92 + 51.25*np.exp(ta/2.59), 50, 200); cm = sn/dens*100; rain = ps*ph
    q = d[(d.resort == r)]; wide = q[q.cls != 'other'].drop_duplicates(['day','area','trail']); piv = wide.pivot_table(index='day', columns=['cls','area','trail'], values='open', aggfunc='last', observed=True).astype(float)
    lo, hi = ('2025-10-01','2026-06-30') if a.endswith('-a.json') else ('2026-10-01','2026-12-31'); piv = piv[(piv.index >= lo) & (piv.index <= hi)]
    before = piv.shift(1).rolling(14, min_periods=5).sum()
    pit = {p['t']: p for p in P['pit']}; cur = {}
    for s in P['storms']:
        for p in s['days']:
            cur.setdefault(p['t'], (s['t0'], p)); cur[p['t']] = (s['t0'], p)
    for day in piv.index:
        T = int(pd.Timestamp(day).value//10**6) + (7 - tz)*H
        if T > t[-1] + DAY: continue
        W = lambda x, a, b: x[(t > T - a*H) & (t <= T - b*H)]
        row = dict(area=r, winter=a[-6], day=day, s1=W(cm,24,0).sum(), s2=W(cm,48,24).sum(), s3=W(cm,72,48).sum(), s7=W(cm,168,72).sum(), swe72=W(sn,72,0).sum(), rain=W(rain,48,0).sum(), today=W(cm,0,-9).sum(), temp=W(ta,24,0).mean(), warm=W(ta,24,0).mean()-W(ta,72,24).mean(), g1=np.nanmean(W(g,24,0)) if len(W(g,24,0)) else np.nan, gd=np.nanmean(W(g,-1,-9)) if len(W(g,-1,-9)) else np.nan, gm=np.nanmax(W(g,48,0)) if len(W(g,48,0)) else np.nan)
        key = next((k for k in (T, T-H, T+H) if k in pit), None)
        if key is not None:
            p = pit[key]; hh = np.array(p.get('h', [])); row['HS'] = p['H']
            if len(hh):
                deep = (hh[-1]-hh >= 10) & (hh[-1]-hh <= 120)
                for c in ('sn','sk') if 'sn' in p and 'sk' in p else (): v = np.array(p[c]); v = np.where(v < 0, 6, v); row['pit_'+c] = float(min(v[deep], default=6))
        key = next((k for k in (T, T-H, T+H) if k in cur), None)
        if key is not None: row.update({'new_'+k: v for k, v in new(cur[key][1], 100/np.cos(np.radians(35))).items()}); row['since'] = (T - cur[key][0])/DAY
        for c in ('double','black','easier'):
            if c in piv.columns.get_level_values(0):
                b = before.loc[day, c] >= 5; v = piv.loc[day, c][b]; row['n_'+c] = int(v.notna().sum()); row['o_'+c] = float(v.sum())
        R.append(row)
x = pd.DataFrame(R); x.to_parquet(out); print(x.shape); print(x.describe().T.to_string())
