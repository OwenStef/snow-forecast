import sys; sys.path.insert(0,'/tmp/w/py')
from rk2 import *
rng=np.random.default_rng(0)
def re(r,H): # the same surfaces if the snow were H deep
    X=r['X'].copy(); s=np.log(H/100); z=r['z']; X[:,15]=s*z; X[:,16]=np.log1p(z*H/20); X[:,26]=s*X[:,0]; X[:,27]=s*X[:,8]; return dict(r,X=X,H=H)
def nz(r): return re(r,float(np.clip(r['hs']*np.exp(rng.normal(-.05,.27)),25,450)))
def rel2(r,ex=True): d=dict(r,hs=r['H']); return rel(d) if ex else r['X']
def feats(R): return {id(r):rel2(r) for r in R}
def lockset(s):
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}; M={o['id']:o['1']['H'] for o in json.load(open(f'/tmp/w/fin-{s}.json')) if '1' in o}; R=[]
    for d in json.load(open(f'/tmp/w/lk-{s}-feat.json')):
        p=P[d['id']]; c=conc(p)
        if not d['z'] or not c or d['id'] not in M: continue
        r=dict(id=d['id'],hs=p['hs'],r=p['r'],st=p['st'][0][1],c=c,z=np.array(d['z']),X=np.array(d['X'],float),p=p); R.append(re(r,M[d['id']]))
    return R
if __name__=='__main__':
    E=[r for r in a+b if r['p']['y']<=2020 and r['y'].any()]
    te=lockset('wsub')+lockset('wlock'); print(len(te)); W=[r for r in te if 1]
    def show(n,S,ref=None):
        x=pit(te,S,n); 
        if ref is not None: d=x-ref; print('      %+.3f±%.3f'%(d.mean(),1.96*d.std()/len(d)**.5))
        return x
    w=np.array(json.load(open('/tmp/w/linw.json'))); L0=[pr(r['X']@w) if 0 else np.exp(r['X']@w-(r['X']@w).max()) for r in te]; x0=show('line now',L0)
    sm=lambda S,t=1:[np.array([ (s/s.sum())[np.abs(r['z']-a_)<=t*max(10,.1*r['H'])/r['H']].sum() for a_ in r['z']]) for r,s in zip(te,S)]
    for t in(.5,.75,1): show(f'line summed {t}',sm(L0,t),x0)
    tr0=[dict(r,H=r['hs']) for r in E]; tr1=[nz(r) for k in range(3) for r in E]
    for n,tr in(('trees, true depth',tr0),('trees, noisy depth',tr1)):
        for e in(True,False):
            q=feats(tr+te) if e else {id(r):r['X'] for r in tr+te}; k=dict(min_data_in_leaf=200*(3 if 'noisy' in n else 1)); S=gb(300,**k)(tr,te,q); show(n+(' +' if e else ' 32'),S,x0)
            sg=[1/(1+np.exp(-s)) for s in S]
            for t in(.5,1): show(f'   summed {t}',sm(sg,t),x0)
