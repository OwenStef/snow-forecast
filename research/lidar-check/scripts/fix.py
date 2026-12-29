# python3 fix.py rows.npz [lock] : corrections as a multiplier of modeled depth, tuned with whole winters and blocks left out
import sys,json,numpy as np
from scipy.optimize import least_squares
if len(sys.argv)>1: d=dict(np.load(sys.argv[1]));fl=d.pop('flights')
def pick(test):
    u=((d['win']>=2024)&(d['half']==1)) if test else ((d['win']<=2023)&(d['half']==0))
    return {k:v[u&(d['tree']<.1)] for k,v in d.items()}
def feats(D):
    r=np.pi/180;s=np.sin(D['slope']*r);return dict(south=-np.cos(D['asp']*r)*s,east=np.sin(D['asp']*r)*s,z=(D['z']-2000)/300,steep=s-.3,over30=np.maximum(0,D['slope']-30)/10,sx=D['sx']/10,t100=np.clip(D['t100'],-15,15)/5,t300=np.clip(D['t300'],-40,40)/20)
SETS={'nothing':[], 'sun side':['south','east'],'height':['z'],'steepness':['steep','over30'],'wind shelter':['sx'],'hollow or ridge':['t100','t300'],
 'sun side+height+steepness':['south','east','z','steep','over30'],'terrain shape':['sx','t100','t300'],'all':['south','east','z','steep','over30','sx','t100','t300']}
def X(D,S): F=feats(D);return np.stack([F[k] for k in S],1) if S else np.zeros((len(D['obs']),0))
def fit(D,S,base='mod'):
    if not S: return np.zeros(0)
    u,f=np.unique(D['fl'],return_inverse=True);n=np.bincount(f);om=(np.bincount(f,D['obs'])/n)[f];A=X(D,S);w=1/np.sqrt(n[f]*len(n));m=D[base]
    def r(b):
        p=m*np.exp(np.clip(A@b,-2,2));k=(np.bincount(f,p*D['obs'])/np.maximum(np.bincount(f,p*p),1e-9))[f];return np.r_[(k*p-D['obs'])/om*w,.003*b]
    return least_squares(r,np.zeros(len(S)),loss='linear').x
def score(D,p):
    o=[]
    for f in np.unique(D['fl']):
        i=D['fl']==f;a=D['obs'][i];q=p[i];o.append((100*np.abs(q-a).mean()/a.mean(),100*np.abs(q-q.mean()-a+a.mean()).mean()/a.mean(),np.corrcoef(q,a)[0,1] if q.std() else 0,100*(q.mean()/a.mean()-1)))
    return np.array(o)
if __name__=='__main__':
    T=pick(False);rng=np.random.default_rng(0);B=np.unique(T['block']);g=dict(zip(B,rng.permutation(len(B))%4));G=np.array([g[b] for b in T['block']]);out={}
    print('tuning, winters and blocks left out. miss %, pattern miss %, r of pattern')
    for base in('mod','flat'):
        for n,S in SETS.items():
            p=np.zeros(len(T['obs']))
            for w in np.unique(T['win']):
                for k in range(4):
                    te=(T['win']==w)&(G==k);tr=(T['win']!=w)&(G!=k)
                    if te.any(): p[te]=T[base][te]*np.exp(np.clip(X({q:v[te] for q,v in T.items()},S)@fit({q:v[tr] for q,v in T.items()},S,base),-2,2))
            b=fit(T,S,base);out[base+' '+n]=dict(S=S,b=list(b));s=score(T,p).mean(0);print(f'{base:4s} {n:28s} {s[0]:5.1f} {s[1]:5.1f} {s[2]:.2f}  ',dict(zip(S,b.round(2))))
    json.dump(out,open('fix.json','w'))
