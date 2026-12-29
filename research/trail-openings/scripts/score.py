"""python3 score.py TABLE.parquet [OUT.parquet] -- round 2: rivals on left-out weeks, then December 2026."""
import sys, numpy as np, pandas as pd
from scipy.optimize import minimize
x = pd.read_parquet(sys.argv[1]); x = x[(x.day.str[5:] >= '12-15') | (x.day.str[5:] <= '04-05') | (x.winter == 'b')].copy()
rows = []
for c, dbl in (('double', 1), ('black', 0)):
    q = x[x['n_'+c] >= 3].copy(); q['y'] = 1 - q['o_'+c]/q['n_'+c]; q['n'] = q['n_'+c]; q['dbl'] = dbl; rows.append(q)
z = pd.concat(rows, ignore_index=True); keep = []
for a, q in z[z.winter == 'a'].groupby('area'):
    c = np.average(q.y, weights=q.n); ok = q.day.nunique() >= 5 and c >= .03; keep += [a]*int(ok)
    if not ok: print(f'left out: {a} ({q.day.nunique()} storm days, {c:.1%} closed)')
z = z[z.area.isin(keep)].reset_index(drop=True); z['w'] = z.n/z.groupby(['area','day']).n.transform('sum')
z['week'] = pd.to_datetime(z.day).dt.strftime('%G-%V'); L = lambda v: np.log1p(np.asarray(v, float)/10)
for c in ('new_sn','pit_sn','pit_sk','ar_si'): z[c] = z[c].fillna(6).clip(.05, 6)
B = {'s1': L(z.s1), 's2': L(z.s2), 's3': L(z.s3), 's4': L(z.s4), 'g1': z.g1/20, 'gd': z.gd.fillna(z.g1)/20, 'dbl': z.dbl}
N = {'n1': 1/z.new_sn, 'n2': L(z.new_depth), 'n3': z.new_rho/200}; C = {'n1': 1/z.ar_si, 'n2': L(z.ar_depth)}; T = {'today': L(z.today), 'warm': z.warm/5, 'rain': L(z.rain)}
F = {'usual rate': {'dbl': z.dbl}, 'snow only': {k: B[k] for k in ('s1','s2','s3','s4','dbl')}, 'simple': B, 'simple + pit': {**B, 'p1': 1/z.pit_sn, 'hs': np.log(z.HS.fillna(100).clip(20))}, 'simple + skied base': {**B, **N}, 'simple + arithmetic': {**B, **C}, 'simple + today, warm, rain': {**B, **T}, 'skied base + wind': {**N, 'g1': B['g1'], 'gd': B['gd'], 'dbl': z.dbl}, 'arithmetic + wind': {**C, 'g1': B['g1'], 'gd': B['gd'], 'dbl': z.dbl}, 'skied stability + wind': {'n1': N['n1'], 'g1': B['g1'], 'gd': B['gd'], 'dbl': z.dbl}}
A = pd.get_dummies(z.area).values.astype(float); y = z.y.values; wt = z.w.values; a = (z.winter == 'a').values; weeks = z.week.values; uw = np.unique(weeks[a])
def fit(X, tr, lam=1., la=2.):
    m, s = X[tr].mean(0), X[tr].std(0)+1e-9; Z = np.c_[np.ones(len(X)), (X-m)/s, A]; pen = np.r_[0, np.full(X.shape[1], lam), np.full(A.shape[1], la)]
    def f(b): e = Z[tr]@b; p = 1/(1+np.exp(-e)); return (wt[tr]*(np.logaddexp(0, e)-y[tr]*e)).sum()+.5*(pen*b*b).sum(), Z[tr].T@(wt[tr]*(p-y[tr]))+pen*b
    b = minimize(f, np.zeros(Z.shape[1]), jac=True, method='L-BFGS-B').x; return 1/(1+np.exp(-Z@b)), b
P, D = {}, {}
for k, X in F.items():
    X = np.column_stack([np.asarray(v, float) for v in X.values()]); p = np.full(len(z), np.nan)
    for u in uw: te = (weeks == u) & a; p[te] = fit(X, a & ~te)[0][te]
    q, b = fit(X, a); p[~a] = q[~a]; P[k] = p; D[k] = b[1:1+X.shape[1]]
e = {k: wt*(p-y)**2 for k, p in P.items()}; idx = np.searchsorted(uw, weeks[a]); boot = np.random.default_rng(0).multinomial(len(uw), np.ones(len(uw))/len(uw), 4000)
S = {k: np.bincount(idx, v[a], len(uw)) for k, v in e.items()}; N0 = wt[a].sum(); better = lambda k, r: ((boot@(S[k]-S[r])) < 0).mean()*100
print(f'{a.sum()} rows, {len(uw)} weeks, {len(keep)} areas, {z[a].storm.nunique()} storms, {np.average(y[a], weights=wt[a]):.1%} closed. December 2026: {(~a).sum()} rows, {np.average(y[~a], weights=wt[~a]):.1%} closed')
print(f"{'':28s} winter  Dec26  vs usual vs snow only vs simple   weights (share closed)")
for k in F: print(f"{k:28s} {S[k].sum()/N0:.4f} {e[k][~a].sum()/wt[~a].sum():.4f} {better(k,'usual rate'):6.0f}% {better(k,'snow only'):6.0f}% {better(k,'simple'):6.0f}%   ", ' '.join(f'{n}:{v:+.2f}' for n, v in zip(F[k], D[k])))
for k in ('snow only','simple','simple + skied base','skied base + wind'):
    c = pd.cut(P[k], [0,.05,.1,.2,.4,1]); t = pd.DataFrame(dict(c=c, p=P[k], y=y, w=wt, a=np.where(a,'winter','Dec26'))); print('\n'+k); print(t.groupby(['a','c'], observed=True).apply(lambda q: pd.Series(dict(rows=len(q), said=np.average(q.p, weights=q.w), closed=np.average(q.y, weights=q.w))), include_groups=False).round(2).unstack(0).to_string())
if len(sys.argv) > 2: z.assign(**{'p_'+k: v for k, v in P.items()}).to_parquet(sys.argv[2])
