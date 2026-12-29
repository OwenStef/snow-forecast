"""python3 score3.py TRAILS_TABLE LIFTS_TABLE [OUT] -- round 3: the same rivals on trail records and on older winters of lifts and bowls, apart and together."""
import sys, numpy as np, pandas as pd
from scipy.optimize import minimize
x = pd.read_parquet(sys.argv[1]); x = x[(x.day.str[5:] >= '12-15') | (x.day.str[5:] <= '04-05') | (x.winter == 'b')]; rows = []
for c, dbl in (('double', 1), ('black', 0)):
    q = x[x['n_'+c] >= 3].copy(); q['y'] = 1 - q['o_'+c]/q['n_'+c]; q['w'] = q['n_'+c]; q['dbl'] = dbl; rows.append(q)
t = pd.concat(rows); A = t[t.winter == 'a'].groupby('area'); ok = A.apply(lambda q: q.day.nunique() >= 5 and np.average(q.y, weights=q.w) >= .03, include_groups=False); t = t[t.area.isin(ok[ok].index)]
t['w'] /= t.groupby(['area','day']).w.transform('sum'); t['set'] = np.where(t.winter == 'a', 'trails', 'trails Dec26')
l = pd.read_parquet(sys.argv[2]); l['dbl'] = 0; z = pd.concat([t, l], ignore_index=True); z['week'] = pd.to_datetime(z.day).dt.strftime('%G-%V'); L = lambda v: np.log1p(np.asarray(v, float)/10)
for c in ('new_sn','pit_sn','ar_si'): z[c] = z[c].fillna(6).clip(.05, 6)
z['gd'] = z.gd.fillna(z.g1); W = {'g1': z.g1/20, 'gd': z.gd/20}; SN = {'s1': L(z.s1), 's2': L(z.s2), 's3': L(z.s3), 's4': L(z.s4)}; dbl = {'dbl': z.dbl}
F = {'usual rate': dbl, 'snow only': {**SN, **dbl}, 'simple': {**SN, **W, **dbl}, 'simple + pit': {**SN, **W, **dbl, 'p1': 1/z.pit_sn, 'hs': np.log(z.HS.fillna(100).clip(20))}, 'simple + skied base': {**SN, **W, **dbl, 'n1': 1/z.new_sn, 'n2': L(z.new_depth), 'n3': z.new_rho/200}, 'skied stability + wind': {'n1': 1/z.new_sn, **W, **dbl}, 'simple + arithmetic': {**SN, **W, **dbl, 'n1': 1/z.ar_si, 'n2': L(z.ar_depth)}, 'arithmetic stability + wind': {'n1': 1/z.ar_si, **W, **dbl}, 'simple + today, warm, rain': {**SN, **W, **dbl, 'today': L(z.today), 'warm': z.warm/5, 'rain': L(z.rain)}}
D = pd.get_dummies(z.area).values.astype(float); y = z.y.values; wt = z.w.values; wk = z.week.values; st = z.set.values; dec = st == 'trails Dec26'
def fit(X, tr, lam=1., la=2.):
    m, s = X[tr].mean(0), X[tr].std(0)+1e-9; Z = np.c_[np.ones(len(X)), (X-m)/s, D]; pen = np.r_[0, np.full(X.shape[1], lam), np.full(D.shape[1], la)]
    def f(b): e = Z[tr]@b; p = 1/(1+np.exp(-e)); return (wt[tr]*(np.logaddexp(0, e)-y[tr]*e)).sum()+.5*(pen*b*b).sum(), Z[tr].T@(wt[tr]*(p-y[tr]))+pen*b
    b = minimize(f, np.zeros(Z.shape[1]), jac=True, method='L-BFGS-B').x; return 1/(1+np.exp(-Z@b)), b
def loo(X, use):
    p = np.full(len(z), np.nan)
    for u in np.unique(wk[use]): te = (wk == u) & use; p[te] = fit(X, use & ~te)[0][te]
    return p
rng = np.random.default_rng(0); XX = {k: np.column_stack([np.asarray(v, float) for v in X.values()]) for k, X in F.items()}; P = {}
for name, use, look in [('trails alone', st == 'trails', st == 'trails'), ('Palisades lifts alone', st == 'palisades', st == 'palisades'), ('Whistler lifts and bowls alone', st == 'whistlerblackcomb', st == 'whistlerblackcomb'), ('ALL TOGETHER, one set of weights', ~dec, ~dec), ('  the trails, with those weights', None, st == 'trails')]:
    if use is not None: P = {k: loo(X, use) for k, X in XX.items()}; coef = {k: fit(X, use)[1][1:1+X.shape[1]] for k, X in XX.items()}
    uw = np.unique(wk[look]); idx = np.searchsorted(uw, wk[look]); boot = rng.multinomial(len(uw), np.ones(len(uw))/len(uw), 4000); S = {k: np.bincount(idx, (wt*(p-y)**2)[look], len(uw)) for k, p in P.items()}; be = lambda k, r: ((boot@(S[k]-S[r])) < 0).mean()*100
    print(f"\n{name}: {len(uw)} weeks, {z[look].storm.nunique()} storms, {np.average(y[look], weights=wt[look]):.0%} closed\n{'':28s}  miss   vs usual  vs snow  vs simple")
    for k in F: print(f"{k:28s} {S[k].sum()/wt[look].sum():.4f} {be(k,'usual rate'):6.0f}% {be(k,'snow only'):7.0f}% {be(k,'simple'):7.0f}%    ", ' '.join(f'{n}:{v:+.2f}' for n, v in zip(F[k], coef[k])) if use is not None else '')
print('\nDecember 2026 trails, weights from everything before'); pd26 = {k: fit(X, ~dec)[0] for k, X in XX.items()}
for k in F: print(f"{k:28s} {(wt*(pd26[k]-y)**2)[dec].sum()/wt[dec].sum():.4f}")
for k in ('simple','skied stability + wind','simple + skied base'):
    q = pd.DataFrame(dict(c=pd.cut(P[k], [0,.05,.1,.2,.4,.6,.8,1]), p=P[k], y=y, w=wt, s=st))[~dec]; print('\nsaid and seen:', k); print(q.groupby(['s','c'], observed=True).apply(lambda q: pd.Series(dict(n=len(q), said=np.average(q.p, weights=q.w), seen=np.average(q.y, weights=q.w))), include_groups=False).round(2).unstack(0).swaplevel(axis=1).sort_index(axis=1).to_string())
if len(sys.argv) > 3: z.assign(**{'p_'+k: np.where(dec, pd26[k], v) for k, v in P.items()}).to_parquet(sys.argv[3])
