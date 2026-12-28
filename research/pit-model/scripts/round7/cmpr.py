# compare several runs of the same pits through the site's code: cmpr.py set base.json other.json ...
import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *
import math
s=sys.argv[1];P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
st=lambda H:1+(min(1.35,max(1,math.exp(.066-.3*math.log(max(H,5)/100))))-1)*min(1,max(0,(H-10)/20))
B={f:{o['id']:o['1'] for o in json.load(open(f'/tmp/w/{f}.json')) if '1' in o} for f in sys.argv[2:]}
I=[i for i in P if all(i in b for b in B.values())];base=None
for f,b in B.items():
    r=[]
    for i in I:
        p=P[i];q=b[i];H=p['hs'];full=len(p['L'])>=5 and 15<=p['sl']<=45;c=conc(p);hi=lambda W:float(any(hit(x,[(0,w*H,w*H,0)],1,H) for x in c for w in W)) if c else np.nan
        o=grid(obs(p),H);hd=np.full(N,np.nan)
        for l in obs(p): hd[(Z*H>=l[0])&(Z*H<l[1])]=l[3]
        r.append([math.log(q['H']/H),math.log(q['H']*st(q['H'])/H),np.mean([sim(a,b_) for a,b_ in zip(q['k'],o)]) if full else np.nan,np.nanmean(abs(np.array(q['h'])-hd)) if full and (~np.isnan(hd)).any() else np.nan,hi(q['z'][:1]),hi(q['z'])])
    r=np.array(r);base=r if base is None else base;d=r-base;ci=lambda k:f'{np.nanmean(d[:,k]):+.3f}±{1.96*np.nanstd(d[:,k])/max(1,(~np.isnan(d[:,k])).sum())**.5:.3f}';m=lambda k:np.nanmedian(abs(r[:,k]))
    c=lambda k:np.nanmedian(abs(r[:,k]-np.nanmedian(r[:,k])))
    print(f'{f:12s}{len(I)} raw depth miss {m(0):.3f} bias {np.median(r[:,0]):+.2f} centred {c(0):.3f} | stretched miss {m(1):.3f} bias {np.median(r[:,1]):+.2f} | types {np.nanmean(r[:,2]):.3f} {ci(2)} | hardness {np.nanmean(r[:,3]):.3f} | first {np.nanmean(r[:,4]):.3f} {ci(4)} three {np.nanmean(r[:,5]):.3f}')
