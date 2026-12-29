"""python3 score.py TABLE.parquet [min cm in 72 h] -- compares rules on left-out weeks and on December 2026."""
import sys, numpy as np, pandas as pd
from scipy.optimize import minimize
x = pd.read_parquet(sys.argv[1]); CUT = float(sys.argv[2]) if len(sys.argv) > 2 else 15.24
x = x[(x.day.str[5:] >= '12-15') | (x.day.str[5:] <= '04-05') | ((x.winter == 'b') & (x.day >= '2026-12-08'))].copy()
x['w72'] = x.s1 + x.s2 + x.s3
for c in ('new_sn','new_sk','pit_sn','pit_sk'): x[c] = x[c].fillna(6).clip(.05, 6)
for c in ('new_depth','new_soft','new_st'): x[c] = x[c].fillna(0)
x['new_rho'] = x.new_rho.fillna(450); x['week'] = pd.to_datetime(x.day).dt.strftime('%G-%V')
rows = []
for c, steep in (('double',1),('black',0)):
    q = x[x['n_'+c] >= 5].copy(); q['y'] = q['o_'+c]/q['n_'+c]; q['dbl'] = steep; rows.append(q)
z = pd.concat(rows, ignore_index=True)
# areas whose records do not move with storms
keep = []
for a, q in z[z.winter == 'a'].groupby('area'):
    big = q.sort_values('w72').tail(12); n = q.day.nunique(); s = (q.w72 >= CUT).sum()
    ok = n >= 80 and big.y.mean() < .9; keep += [a]*int(ok)
    print(f"{a:18s} days {n:4d} storm-window rows {s:3d} open on calm days {q[q.w72<2].y.mean():.2f} in windows {q[q.w72>=CUT].y.mean():.2f} biggest 12 {big.y.mean():.2f} {'' if ok else 'LEFT OUT'}")
z = z[z.area.isin(keep) & (z.w72 >= CUT)].reset_index(drop=True); z['wt'] = 1/z.groupby(['area','day']).y.transform('size')
L = lambda v: np.log1p(np.asarray(v, float)/10); g = lambda c: ((z[c].fillna(z[c].mean()))/20)
B = {'s1': L(z.s1), 's2': L(z.s2), 's3': L(z.s3), 'g1': g('g1'), 'gd': g('gd'), 'dbl': z.dbl.values}
F = {'usual rate': {'dbl': z.dbl.values}, 'snow only': {k: B[k] for k in ('s1','s2','s3','dbl')}, 'simple': B}
F['simple + today, warm, rain'] = {**B, 'today': L(z.today), 'warm': z.warm/5, 'rain': L(z.rain)}
F['simple + pit'] = {**B, 'p1': 1/z.pit_sn, 'p2': 1/z.pit_sk.clip(.3), 'hs': np.log(z.HS.fillna(100).clip(20))}
F['simple + skied base'] = {**B, 'n1': 1/z.new_sn, 'n2': L(z.new_depth), 'n3': z.new_rho/200}
F['simple + skied, stability only'] = {**B, 'n1': 1/z.new_sn}
F['simple + skied, depth only'] = {**B, 'n2': L(z.new_depth)}
F['skied base + wind'] = {'n1': 1/z.new_sn, 'n2': L(z.new_depth), 'n3': z.new_rho/200, 'g1': B['g1'], 'gd': B['gd'], 'dbl': B['dbl']}
A = pd.get_dummies(z.area).values.astype(float); y = z.y.values; wt = z.wt.values
def fit(X, tr, lam=.3, la=.5):
    m, s = X[tr].mean(0), X[tr].std(0)+1e-9; Z = np.c_[np.ones(len(X)), (X-m)/s, A]; pen = np.r_[0, np.full(X.shape[1], lam), np.full(A.shape[1], la)]
    def f(b): e = Z[tr]@b; p = 1/(1+np.exp(-e)); return (wt[tr]*(np.logaddexp(0, e)-y[tr]*e)).sum()+.5*(pen*b*b).sum(), Z[tr].T@(wt[tr]*(p-y[tr]))+pen*b
    b = minimize(f, np.zeros(Z.shape[1]), jac=True, method='L-BFGS-B').x; return 1/(1+np.exp(-Z@b)), b, s
a = (z.winter == 'a').values; weeks = z.week.values; uw = np.unique(weeks[a]); P = {}; D = {}
rng = np.random.default_rng(0); folds = np.array_split(rng.permutation(uw), 10)
print(f'\n{a.sum()} rows, {len(uw)} weeks, {len(keep)} areas; December 2026 {(~a).sum()} rows')
for k, X in F.items():
    X = np.column_stack([np.asarray(v, float) for v in X.values()]); p = np.full(len(z), np.nan)
    for f in folds: te = np.isin(weeks, f) & a; p[te] = fit(X, a & ~te)[0][te]
    q, b, s = fit(X, a); p[~a] = q[~a]; P[k] = p; D[k] = b[1:1+X.shape[1]]
e = {k: wt*(p-y)**2 for k, p in P.items()}
W = pd.Series(range(len(uw)), uw); idx = W[weeks[a]].values; boot = rng.multinomial(len(uw), np.ones(len(uw))/len(uw), 4000)
S = {k: np.bincount(idx, v[a], len(uw)) for k, v in e.items()}; N = np.bincount(idx, wt[a], len(uw))
better = lambda k, r: ((boot@(S[k]-S[r])) < 0).mean()*100
print(f"{'':34s} winter  Dec26  vs usual  vs simple")
for k in F: print(f"{k:34s} {S[k].sum()/N.sum():.4f} {(e[k][~a].sum()/wt[~a].sum()):.4f} {better(k,'usual rate'):6.0f}%  {better(k,'simple'):6.0f}%   ", ' '.join(f'{n}:{v:+.2f}' for n, v in zip(F[k], D[k])))
for k in ('simple','simple + skied base'):
    c = pd.cut(P[k], [0,.2,.4,.6,.8,1]); t = pd.DataFrame(dict(c=c, p=P[k], y=y, w=wt, a=a)); print('\n'+k); print(t.groupby(['a','c'], observed=True).apply(lambda q: pd.Series(dict(rows=len(q), said=np.average(q.p, weights=q.w), open=np.average(q.y, weights=q.w))), include_groups=False).round(2).to_string())
z['p'] = P['simple']; z['ps'] = P['simple + skied base']; z.to_parquet('/tmp/w/z.parquet')
