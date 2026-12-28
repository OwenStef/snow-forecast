# candidate corrections, fitted on Idaho tuning squares: python3 cand.py rows.npz
import sys,json,numpy as np
from scipy.ndimage import distance_transform_edt
from wind import blow,windy
import fix
def load(f):
    d=dict(np.load(f));d.pop('flights');G=np.load(f[:-4]+'_ground.npy');G=G[tuple(distance_transform_edt(~np.isfinite(G),return_distances=False,return_indices=True))][::2,::2]
    az=float(np.median([blow(f'wx{y}.json')[0] for y in(2021,2022,2023)]));c=((d['x']-601000)//50).astype(int);r=((4872000-d['y'])//50).astype(int)
    for k,v in windy(G,az).items(): d[k]=v[:1000,:900].reshape(200,5,180,5).mean((1,3))[r,c]
    return d,az
old=fix.feats
fix.feats=lambda D:{**old(D),**{k:D[k] for k in('up','down','wide') if k in D}}
B=['south','east','z','steep','over30'];C={'ground':B,'wind':['up','down','wide'],'ground+wind':B+['up','down','wide'],'height+wind':['z','up','down','wide'],'sun+wind':['south','east','up','down','wide']}
if __name__=='__main__':
    d,az=load(sys.argv[1]);print('wind from',round(az));T={k:v[(d['win']<=2023)&(d['half']==0)&(d['tree']<.1)] for k,v in d.items()};b=np.unique(T['block']);g=dict(zip(b,np.random.default_rng(0).permutation(len(b))%4));G=np.array([g[x] for x in T['block']]);m=np.isin(T['fl'],[f for f in np.unique(T['fl']) if T['obs'][T['fl']==f].mean()>40]);out={}
    s0=fix.score({k:v[m] for k,v in T.items()},T['mod'][m]).mean(0);print('nothing',s0.round(2))
    for n,S in C.items():
        p=np.zeros(len(m))
        for w in np.unique(T['win']):
            for k in range(4):
                te=(T['win']==w)&(G==k);tr=(T['win']!=w)&(G!=k)
                if te.any(): Q={q:v[te] for q,v in T.items()};p[te]=Q['mod']*np.exp(np.clip(fix.X(Q,S)@fix.fit({q:v[tr] for q,v in T.items()},S),-2,2))
        c=fix.fit(T,S);out['mod '+n]=dict(S=S,b=list(c));print(n,fix.score({k:v[m] for k,v in T.items()},p[m]).mean(0).round(2),dict(zip(S,c.round(2).tolist())))
    json.dump(out,open('cand.json','w'))
