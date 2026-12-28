import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *
W0=np.array(json.load(open('/tmp/w/weights2.json'))); S={}
for d in('own','flat','half','sw6'): S[d]={r['p']['id']:(score1(W0,r),r['st']) for r in prep([('sou','/tmp/w/r8/'+d)]) if len(r['p']['L'])>=5}
I=[i for i in S['own'] if all(i in S[d] for d in S)]; rnd=np.random.default_rng(0)
for d in('flat','half','sw6'):
    for k in('m','d'):
        by=C.defaultdict(list)
        for i in I: by[S['own'][i][1]].append(S[d][i][0][k]-S['own'][i][0][k])
        K=list(by); a=np.array([sum(by[x]) for x in K]); n=np.array([len(by[x]) for x in K]); q=rnd.integers(0,len(K),(3000,len(K))); b=a[q].sum(1)/n[q].sum(1); print(d,k,f'{a.sum()/n.sum():+.3f} ({np.percentile(b,2.5):+.3f} to {np.percentile(b,97.5):+.3f})',len(I))
