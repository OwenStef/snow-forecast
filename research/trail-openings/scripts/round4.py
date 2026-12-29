"""python3 round4.py TRAILS.parquet LIFTS_TABLE WX PITS AHEAD -- Palisades and Whistler: old winters teach, the winter since November 2025 checks, with weather as it was and as forecast a day before."""
import sys, json, numpy as np, pandas as pd
from scipy.optimize import minimize
from feats import storms, H
trails, lifts, wx, pits, ahead = sys.argv[1:]; L = lambda v: np.log1p(np.clip(np.asarray(v, float), 0, None)/10)
SETS = {'wind only': ['g1','gd'], 'snow and wind': ['s1','s2','s3','s4','g1','gd'], 'snow, wind, skied base': ['s1','s2','s3','s4','g1','gd','n1','n2','n3']}
def feats(z): return pd.DataFrame({'s1': L(z.s1), 's2': L(z.s2), 's3': L(z.s3), 's4': L(z.s4), 'g1': z.g1/20, 'gd': z.gd.fillna(z.g1)/20, 'n1': 1/z.new_sn.fillna(6).clip(.05, 6), 'n2': L(z.new_depth), 'n3': z.new_rho/200}, index=z.index)
def ahead_of(z, f):  # the last 24 hours and the coming day from the forecast made a day before
    j = json.load(open(f)); t = np.array(j['t']); p, T, g = (np.array([np.nan if v is None else v for v in j[k]], float) for k in 'pTg'); cm = p*np.clip((2-T)/2, 0, 1)/np.clip(67.92+51.25*np.exp(T/2.59), 50, 200)*100; tz = -8; z = z.copy()
    for i, r in z.iterrows():
        S = int(pd.Timestamp(r.day).value//10**6) + (7-tz)*H; a = (t > S-24*H) & (t <= S); b = (t > S+H) & (t <= S+9*H)
        if a.sum() < 20 or b.sum() < 6: z.loc[i, 'g1'] = np.nan; continue
        z.loc[i, ['s1','g1','gd']] = [np.nansum(cm[a]) if r.k else 0, np.nanmean(g[a]), np.nanmean(g[b])]
    return z[z.g1.notna()]
def fit(X, D, y, w, lam=1., la=2.):
    m, s = X.mean(0), X.std(0)+1e-9; Z = np.c_[np.ones(len(X)), (X-m)/s, D]; pen = np.r_[0, np.full(X.shape[1], lam), np.full(D.shape[1], la)]
    def f(b): e = Z@b; p = 1/(1+np.exp(-e)); return (w*(np.logaddexp(0, e)-y*e)).sum()+.5*(pen*b*b).sum(), Z.T@(w*(p-y))+pen*b
    b = minimize(f, np.zeros(Z.shape[1]), jac=True, method='L-BFGS-B').x; return lambda X, D: 1/(1+np.exp(-np.c_[np.ones(len(X)), (X-m)/s, D]@b))
def auc(p, y, w): # y is a share closed: pairs weighted by closed and open parts
    a, b = w*y, w*(1-y); o = np.argsort(p); cb = np.cumsum(b[o]); q = p[o]; lo = np.searchsorted(q, q, 'left'); hi = np.searchsorted(q, q, 'right'); c = np.r_[0, cb]; return float((a[o]*(c[lo]+(c[hi]-c[lo])/2)).sum()/(a.sum()*b.sum()))
z = pd.read_parquet(lifts); z['week'] = pd.to_datetime(z.day).dt.strftime('%G-%V'); d = pd.read_parquet(trails); rng = np.random.default_rng(0)
WB = {'Spankys Ladder': "whis Spanky's Ladder", 'Blackcomb Glacier': 'whis Blackcomb Glacier', 'Whistler Bowl': 'whis Peak', 'West Cirque': 'whis Peak', 'The Cirque': 'whis Peak', 'The Couloir': 'whis Peak'}
PT = {'KT Peak': 'pali KT-22', 'Granite Peak': 'pali Granite Chief', 'Emigrant Peak': 'pali Emigrant', 'Summit Peak': 'pali Summit', 'Sherwood Bowl': 'pali Sherwood', 'Scott/Lakeview Peak': 'pali Scott', 'Palisades Peak': 'pali Headwall'}
for r in ('palisades','whistlerblackcomb'):
    q = z[z.set == r].reset_index(drop=True); X = feats(q); A = sorted(q.area.unique()); D = lambda s: np.array([[float(a == b) for b in A] for a in s]); y, w = q.y.values, q.w.values; wk = q.week.values; uw = np.unique(wk)
    print(f'\n== {r}: old winters, {q.storm.nunique()} storms, each week left out'); P = {}
    for k, c in SETS.items():
        P[k] = np.full(len(q), np.nan)
        for u in uw: te = wk == u; P[k][te] = fit(X[c].values[~te], D(q.area[~te]), y[~te], w[~te])(X[c].values[te], D(q.area[te]))
    idx = np.searchsorted(uw, wk); S = {k: np.bincount(idx, w*(p-y)**2) for k, p in P.items()}; boot = rng.multinomial(len(uw), np.ones(len(uw))/len(uw), 4000)
    for k in SETS: print(f"{k:24s} miss {S[k].sum()/w.sum():.4f}  auc {auc(P[k], y, w):.3f}  better than wind only {((boot@(S[k]-S['wind only'])) < 0).mean():.0%}")
    b = pd.cut(P['snow and wind'], [0,.1,.2,.4,.6,.8,1]); print(pd.DataFrame(dict(b=b, p=P['snow and wind'], y=y)).groupby('b', observed=True).agg(n=('y','size'), said=('p','mean'), seen=('y','mean')).round(2).to_string())
    if r == 'palisades':
        u = q[(q.winter == '2024')]; v = ahead_of(u, f'{ahead}/palisades-2024.json'); tr = (q.winter != '2024').values; print('winter 2023-24, weights from the two winters before:', len(v), 'lift-days,', v.storm.nunique(), 'storms')
        for k, c in SETS.items():
            if k == 'snow, wind, skied base': continue
            m = fit(X[c].values[tr], D(q.area[tr]), y[tr], w[tr]); o = u.loc[v.index]; print(f"  {k:22s} as it was: miss {np.average((m(feats(o)[c].values, D(o.area))-o.y)**2, weights=o.w):.3f} auc {auc(m(feats(o)[c].values, D(o.area)), o.y.values, o.w.values):.3f}   a day ahead: miss {np.average((m(feats(v)[c].values, D(v.area))-v.y)**2, weights=v.w):.3f} auc {auc(m(feats(v)[c].values, D(v.area)), v.y.values, v.w.values):.3f}   (usual rate {np.average((np.average(y[tr], weights=w[tr])-o.y)**2, weights=o.w):.3f})")
    # The fresh winter, trails
    t = d[d.resort == r]; t = t[t.trail.isin(list(WB))] if r[0] == 'w' else t[t.area.isin(list(PT)) & t['diff'].isin(['Very Difficult','Expert','Extreme Terrain','Extremely Difficult','Advanced'])]
    t = t.assign(u=(t.trail.astype(str).map(WB) if r[0] == 'w' else t.area.astype(str).map(PT))); piv = t.pivot_table(index='day', columns=['u','trail'], values='open', aggfunc='last', observed=True).astype(float); R = []
    for win in 'ab':
        for first, back, rows in storms(f'{wx}/{r}-{win}.json', f'{pits}/{r}-{win}.json'):
            pre = piv[(piv.index < first) & (piv.index >= back)].tail(3)
            if len(pre) < 2: continue
            was = pre.sum() >= 2
            for row in rows:
                if row['day'] in piv.index and ('12-05' <= row['day'][5:] or row['day'][5:] <= '04-05'):
                    for u in piv.columns.get_level_values(0).unique():
                        v = piv.loc[row['day'], u][was[u]].dropna()
                        if len(v): R.append({**row, 'area': u, 'win': win, 'y': 1-v.mean(), 'w': len(v)})
    f = pd.DataFrame(R); f['w'] /= f.groupby('day').w.transform('sum'); g = pd.concat([ahead_of(f[f.win == i], f'{ahead}/{r}-{i}.json') for i in 'ab']); o = f.loc[g.index]
    print(f'since November 2025: {f.storm.nunique()} storms, {f.day.nunique()} days, {np.average(f.y, weights=f.w):.0%} of steep trails closed')
    st = o.storm.values; us = np.unique(st)
    for k, c in SETS.items():
        m = fit(X[c].values, D(q.area), y, w); p1, p2 = m(feats(o)[c].values, D(o.area)), m(feats(g)[c].values, D(g.area)); bs = []
        for _ in range(400): i = np.concatenate([np.flatnonzero(st == s) for s in rng.choice(us, len(us))]); bs.append(auc(p1[i], o.y.values[i], o.w.values[i]))
        print(f"  {k:24s} auc as it was {auc(p1, o.y.values, o.w.values):.3f} ({np.nanpercentile(bs,5):.2f} to {np.nanpercentile(bs,95):.2f}), " + (f"a day ahead {auc(p2, g.y.values, g.w.values):.3f}" if 'skied' not in k else 'a day ahead not run'), f'  said {np.average(p1, weights=o.w):.0%}')
    m = fit(X[SETS['snow and wind']].values, D(q.area), y, w); o = o.assign(p=m(feats(o)[SETS['snow and wind']].values, D(o.area))); b = pd.cut(o.p, [0,.1,.2,.4,.6,1]); print(o.groupby(b, observed=True).apply(lambda q: pd.Series(dict(n=len(q), said=np.average(q.p, weights=q.w), seen=np.average(q.y, weights=q.w))), include_groups=False).round(2).to_string())
