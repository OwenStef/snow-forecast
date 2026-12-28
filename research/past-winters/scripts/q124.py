# questions 1, 2 and 4: how to weight ECMWF, GFS and NBM. python3 q124.py tune | check
import sys,json,os
from lib import *
M=np.load('out/M.npy',mmap_mode='r'); O=obs(); G=[(a/20,b/20,(20-a-b)/20) for a in range(21) for b in range(21-a)]
def rows(st,days,w,kind=0,mods=(0,1,2),src=1): # forecasts (rows x models), measured, day, station, lead
    r=np.where(WIN==w)[0]; o=[]
    for L in days:
        y=pair(O[src-1+1] if 0 else O,O[0],L) if 0 else pair(O[src],O[0],L)[np.ix_(r,st)]; R=np.asarray(M[r,L-1][:,:, kind][:,:,st])[:,list(mods)]; k,i=np.where(np.isfinite(y)&np.isfinite(R[:,:min(3,len(mods))]).all(1)); o.append((R[k,:,i],y[k,i],(RT[r[k]]+pd.Timedelta(days=L-1)).values,st[i],np.full(len(k),L)))
    return [np.concatenate([x[j] for x in o]) for j in range(5)]
def fit(R,y,sq=False,scales=(1.,)):
    f=(lambda e:(e*e).mean()) if sq else (lambda e:abs(e).mean()); return min((f(s*(R@np.array(g,'f4'))-y),g,s) for g in G for s in scales)
BC=np.where(np.isin(NET,['ASWS','GHCN-CA']))[0]; BCH=np.array([i for i in BC if ELEV[i]>1000]); US48=np.where(WEST&(LAT>48))[0]; W=np.where(WEST)[0]; OB=np.where(OBSW)[0]
F='out/fit124.json'
def show(t,new,old,x,**k):
    r=compare(new,old,x[1],x[2],**k); print(f'  {t:44s}',' '.join(f'{a}={b}' for a,b in r.items()),flush=True); return r
if sys.argv[1]=='tune':
    x=rows(BC,(2,3,4),TUNE); f1=fit(x[0],x[1]); print('1 BC days 2-4, ECMWF/GFS/NBM',f1,'equal',abs(x[0].mean(1)-x[1]).mean(),'rows',len(x[1]))
    x=rows(W,(5,6,7),TUNE); f2=fit(x[0],x[1]); print('2 West days 5-7',f2,'equal',abs(x[0].mean(1)-x[1]).mean(),'rows',len(x[1]))
    x=rows(W,(2,3,4),TUNE); S=np.arange(.7,1.51,.05); a=fit(x[0],x[1],False,S); b=fit(x[0],x[1],True,S); print('4 West days 2-4: average miss',a,'squared',b)
    json.dump(dict(f1=f1[1],f2=f2[1],abs=[a[1],a[2]],sq=[b[1],b[2]]),open(F,'w'),default=float)
    for w in [TUNE]:
        for n,s,d in(('BC',BC,(2,3,4)),('West',W,(5,6,7))):
            x=rows(s,d,w); print(n); [show(t,x[0]@(np.array(g)/sum(g)),x[0].mean(1),x) for t,g in(('western ratios',W3),('fitted',f1[1] if n=='BC' else f2[1]),('ECMWF only',(1,0,0)),('GFS only',(0,1,0)),('NBM only',(0,0,1)))]
else:
    T=json.load(open(F)); u=lambda g:np.array(g)/sum(g)
    for w in(TUNE,*CHECK):
        print(f'\n{NAME[w]}'+(' (tuning winter)' if w==TUNE else ''))
        for t,g in(('western ratios',u(W3)),('fitted',u(T['f1']))):
            print(f' 1. BC days 2 to 4, {t}, against equal')
            for n,s in(('all BC stations',BC),('BC above 1,000 m',BCH),('BC below 1,000 m',np.setdiff1d(BC,BCH)),('SNOTEL north of 48 N',US48)): x=rows(s,(2,3,4),w); show(f'{n} ({len(np.unique(x[3]))})',x[0]@g,x[0].mean(1),x)
        for t,g,m in(('western ratios',u(W3),(0,1,2)),('fitted',u(T['f2']),(0,1,2)),('ECMWF ensemble average added',np.ones(4)/4,(0,1,2,3))):
            print(f' 2. West days 5 to 7, {t}, against equal')
            x=rows(W,(5,6,7),w,mods=m); ok=np.isfinite(x[0]).all(1); x=[v[ok] for v in x]
            if not ok.any(): print('  no data'); continue
            old=x[0][:,:3].mean(1); new=x[0]@g; show('SNOTEL water',new,old,x)
            for L in(5,6,7): q=x[4]==L; show(f'  day {L}',new[q],old[q],[v[q] for v in x])
            x=rows(OB,(5,6,7),w,kind=2,mods=m,src=3); ok=np.isfinite(x[0]).all(1); x=[v[ok] for v in x]; show('observers, inches',x[0]@g,x[0][:,:3].mean(1),x,big=6)
        print(' 4. West days 2 to 4, fitted to the squared miss, against fitted to the average miss')
        for n,s,kd,sr,bg in(('SNOTEL water',W,0,1,12.7),('observers, inches',OB,2,3,6)):
            x=rows(s,(2,3,4),w,kind=kd,src=sr); a,b=[k*(x[0]@u(g)) for g,k in(T['abs'],T['sq'])]; show(n+', average miss',b,a,x,big=bg); show(n+', squared miss',b,a,x,big=bg,sq=True)
