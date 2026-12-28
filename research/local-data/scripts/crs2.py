from crs import *
def fr2(d,kind,a=0,c=1):
    if kind=='old': return np.clip((2+a-d['T'])/2,0,1)
    if kind=='air': return np.clip((1+a-d['Tw'])/2,0,1)
    p=frac(d,'share'); return np.clip((p-.5)*c+.5+a,0,1)
def swe2(d,k,a,c,mf,ret,h='4%'):
    p=d['x']*height(d,h); fr=fr2(d,k,a,c); s=0;o=np.empty(ND)
    for i in range(ND): s=max(0,s+p[i]*fr[i]+(ret*p[i]*(1-fr[i]) if s>30 else 0)-mf*max(0,d['T'][i])); o[i]=s
    return o
def ev(*a,ys=(2020,2021),h='4%',DD=None):
    q=[(swe2(d,*a,h=h),d) for d in (DD or D) if d['y'] in ys]; s=np.array([o[min(i,ND-1)] for o,d in q for i,v in d['ob']]); v=np.array([v for o,d in q for i,v in d['ob']]); k=np.median(v/np.maximum(s,1)); r=lambda x:(100*np.median(abs(x-v)/v),100*np.mean(np.minimum(1,abs(x-v)/v)),100*np.median((x-v)/v)); return r(s)+(k,)+r(s*k)[:2]
if __name__=='__main__':
    from multiprocessing import Pool
    G=[(k,a,c,mf,ret) for k,L in(('old',[(0,1),(1,1)]),('air',[(0,1),(1,1),(2,1)]),('share',[(0,1),(0,2),(.1,2),(.2,2),(.2,3),(.3,3)])) for a,c in L for mf in(.5,1,2) for ret in(0,.4,.8)]
    with Pool(4) as p: R=p.starmap(ev,G)
    for k in('old','air','share'):
        z=sorted([(r[5],g,r) for g,r in zip(G,R) if g[0]==k])[:6]
        for _,g,r in z: print(g,'miss %.1f mean %.1f lean %+.0f | after one scale %.2f: miss %.1f mean %.1f'%r)
