# python3 score.py rows.npz tune|test
import sys,numpy as np
d=dict(np.load(sys.argv[1]));fl=d.pop('flights');W=sys.argv[2];rng=np.random.default_rng(1)
tune=(d['win']<=2023)&(d['half']==0);test=(d['win']>=2024)&(d['half']==1);use=tune if W=='tune' else test
A={k:v[use] for k,v in d.items()};op=A['tree']<.1;O={k:v[op] for k,v in A.items()};F=A;
mean=lambda v,g:(np.bincount(g,v,len(fl))/np.maximum(np.bincount(g,minlength=len(fl)),1))[g]
def rows(D):
    print(' flight       n  lidar model  bias  miss miss% | flat miss  one depth | pattern: model flat one');r=[]
    for f in np.unique(D['fl']):
        i=D['fl']==f;o,m,q=D['obs'][i],D['mod'][i],D['flat'][i];a=lambda v:np.abs(v).mean();c=lambda v:v-v.mean()
        r.append((o.mean(),m.mean(),(m-o).mean(),a(m-o),100*a(m-o)/o.mean(),a(q-o),a(o-o.mean()),a(c(m)-c(o)),a(c(q)-c(o)),a(c(o)),D['pole'][i][0]));print(fl[f],f'{i.sum():6d}',' '.join(f'{v:6.1f}' for v in r[-1]))
    print('mean of flights  ',' '.join(f'{v:6.1f}' for v in np.nanmean(r,0)))
print('OPEN GROUND');rows(O);print('FOREST');rows({k:v[A['tree']>.4] for k,v in A.items()})
def boot(v,D,n=300): # 1 km blocks and flights together
    b=np.unique(D['block'],return_inverse=True)[1];f=np.unique(D['fl'],return_inverse=True)[1];S=np.zeros((b.max()+1,f.max()+1));N=S.copy();np.add.at(S,(b,f),v);np.add.at(N,(b,f),1);o=[]
    for _ in range(n):
        i=rng.integers(0,len(S),len(S));j=rng.integers(0,S.shape[1],S.shape[1]);o.append(S[i][:,j].sum()/max(N[i][:,j].sum(),1))
    return np.percentile(o,[2.5,97.5])
def cut(name,g,labs,D):
    print(f'\n{name}: squares, lidar, model, bias, bias %, pattern bias (flight mean taken out) [95% range], miss')
    pb=(D['mod']-D['obs'])-mean(D['mod']-D['obs'],D['fl'])
    for k,l in enumerate(labs):
        i=g==k
        if i.sum()<100: continue
        E={q:v[i] for q,v in D.items()};x=E['mod']-E['obs'];lo,hi=boot(pb[i],E);print(f'{l:>9s} {i.sum():6d} {E["obs"].mean():6.0f} {E["mod"].mean():6.0f} {x.mean():+6.0f} {100*x.mean()/E["obs"].mean():+5.0f}% {pb[i].mean():+6.1f} [{lo:+.0f} {hi:+.0f}] {np.abs(x).mean():6.0f}')
cut('Aspect, 10 degrees and steeper',np.where(O['slope']>=10,np.round(O['asp']/45).astype(int)%8,-1),['N','NE','E','SE','S','SW','W','NW'],O)
cut('Aspect, 25 degrees and steeper',np.where(O['slope']>=25,np.round(O['asp']/45).astype(int)%8,-1),['N','NE','E','SE','S','SW','W','NW'],O)
cut('Height',((O['z']-1500)//150).astype(int),[str(1500+150*i) for i in range(7)],O)
cut('Steepness',np.digitize(O['slope'],[10,20,30,40]),['0-10','10-20','20-30','30-40','40+'],O)
x=(O['mod']-O['obs']);print('\nall open: miss model %.1f flat %.1f; r of pattern'%(np.abs(x).mean(),np.abs(O['flat']-O['obs']).mean()),np.mean([np.corrcoef(O['mod'][O['fl']==f],O['obs'][O['fl']==f])[0,1] for f in np.unique(O['fl'])]).round(2),'flat',np.mean([np.corrcoef(O['flat'][O['fl']==f],O['obs'][O['fl']==f])[0,1] for f in np.unique(O['fl'])]).round(2))
