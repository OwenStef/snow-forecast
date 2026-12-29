"""python3 look.py TRAILS TRAILS_TABLE LIFTS_TABLE PITS -- plain counts: how long steep ground stays shut by storm size, and the modeled depth when trails first opened."""
import sys, json, numpy as np, pandas as pd
x = pd.read_parquet(sys.argv[2]); x['n'] = x.n_black.fillna(0)+x.n_double.fillna(0); x['c'] = 1-(x.o_black.fillna(0)+x.o_double.fillna(0))/x.n; x = x[(x.n >= 5) & ((x.day.str[5:] >= '12-15') | (x.day.str[5:] <= '04-05') | (x.winter == 'b'))]
B = lambda s: pd.cut(s, [0,30,60,100,400], labels=['6-12 in','12-24 in','24-40 in','over 40 in'])
print('Steep trails (black and up) open just before the storm, share shut, by day from the morning the storm starts. Every area with records.'); print(x.assign(b=B(x['size'])).pivot_table(index='b', columns='k', values='c', observed=True).round(2).to_string()); print(x.assign(b=B(x['size'])).groupby('b', observed=True).storm.nunique().to_dict())
T = x[x.area.isin(['palisades','kirkwood','heavenly','northstar'])]; print('\nTahoe storms of 24 in or more:'); 
for s, q in T[T['size'] >= 60].groupby('storm'): print(f"  {s:28s} {q['size'].iloc[0]/2.54:3.0f} in  shut by day:", ' '.join(f'{int(k)}:{c:.0%}' for k, c in zip(q.k, q.c)))
l = pd.read_parquet(sys.argv[3]); l['b'] = B(l['size']); print('\nOlder winters, lifts and bowls shut (Palisades: held at any time that day, wind included. Whistler: never opened)'); print(l.pivot_table(index=['set','b'], columns='k', values='y', observed=True).round(2).to_string())
w = l[l.set == 'whistlerblackcomb']; print('\nWhistler, storms over 24 in, shut by day'); print(w[w['size'] >= 60].pivot_table(index='area', columns='k', values='y', observed=True).round(2).to_string())
d = pd.read_parquet(sys.argv[1]); R = []
for a in ['kirkwood','palisades','mammoth','snowbird','crystal','bigsky','parkcity','jacksonhole','vail','breckenridge','keystone','copper','crestedbutte','whistlerblackcomb','heavenly','northstar']:
    P = {pd.Timestamp(p['t'], unit='ms').strftime('%Y-%m-%d'): p['H'] for p in json.load(open(f'{sys.argv[4]}/{a}-a.json'))['pit']}; q = d[(d.resort == a) & (d.day > '2025-11-01') & (d.day < '2026-04-01')]; f = q['diff'].astype(str)
    for lab, words in (('easier', ['Blue','Intermediate','Difficult','Green','Easy']), ('steep', ['Black','DoubleBlack','Double Black','Very Difficult','Expert','Extreme Terrain'])):
        o = q[f.isin(words)]; start = o.day.min(); fo = o[o.open].groupby(['area','trail'], observed=True).day.min(); fo = fo[fo > start]
        if len(fo) >= 8: h = fo.map(P).dropna(); R.append((a, lab, len(fo), fo.sort_values().iloc[len(fo)//2], h.quantile(.25), h.median(), h.quantile(.75)))
print('\nFirst openings, winter 2025-26: modeled depth (cm, unskied, 70% of the way up) on the day each trail first opened'); r = pd.DataFrame(R, columns='area kind trails middle_day q25 median q75'.split()); print(r.round(0).to_string(index=False))
