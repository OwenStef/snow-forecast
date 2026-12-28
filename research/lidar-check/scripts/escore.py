# python3 escore.py : the miss by aspect and steepness on other mountains, and whether corrections fixed in Idaho lower it there
import json,os,datetime as dt,numpy as np
import cand,fix;feats=fix.feats
P=[p for p in json.load(open('aso/places.json')) if 'COGE' not in p['id'] and 'COFR' not in p['id']];N=['N','NE','E','SE','S','SW','W','NW'];FX=json.load(open('cand.json')) if os.path.exists('cand.json') else {}
st=lambda H:1+(np.clip(np.exp(.066-.3*np.log(np.maximum(H,5)/100)),1,1.35)-1)*np.clip((H-10)/20,0,1)
R=[];Q={}
for p in P:
    Z=[p['Z'][0],p['Z'][2]]
    if not all(os.path.exists(f"me/{p['id']}_{z}.json") for z in Z): continue
    q=np.load(f"aso/{p['id']}.npz");O=[json.load(open(f"me/{p['id']}_{z}.json"))['o'] for z in Z];asp=np.degrees(np.arctan2(-q['e'],-q['n']))%360
    for k,d in enumerate(p['days']):
        t=(dt.datetime(int(d[:4]),int(d[4:6]),int(d[6:]),19)-dt.datetime(1970,1,1)).total_seconds()*1e3
        V=np.array([[np.interp(t,*np.array(o[str(i)]).T) for i in range(9)] for o in O]);a=np.clip((q['z']-Z[0])/(Z[1]-Z[0]),-.1,1.1);b=np.clip(q['slope']/35,0,1);c=asp/45%8;C=np.floor(c).astype(int);c=c-C
        F=[V[0,i]*(1-a)+V[1,i]*a for i in range(9)];F=np.maximum(0,np.array(F));A=np.take_along_axis(F[1:],(C%8)[None],0)[0]*(1-c)+np.take_along_axis(F[1:],((C+1)%8)[None],0)[0]*c
        m=F[0]*(1-b)+A*b;m=m*st(m);f=F[0]*st(F[0]);ok=np.isfinite(q['sd'][k])&(q['tree']<.1)&(a>=-.1)&(a<=1.1)
        w_=np.load(f"aso/feat_{p['id']}.npz");D={x:q[x][ok] for x in('z','slope','t100','t300','sx')};D.update({x:w_[x][ok] for x in('up','down','wide')});D.update(asp=asp[ok],obs=q['sd'][k][ok]*100,mod=m[ok],flat=f[ok]);o=D['obs'];M=o.mean();pt=lambda v:100*np.abs(v/max(v.mean(),1)-o/M).mean()
        if not M>=40: continue
        r=dict(id=p['id'],d=d,n=int(ok.sum()),lidar=M,model=D['mod'].mean(),miss=100*np.abs(D['mod']-o).mean()/M,pat=pt(D['mod']),flat=pt(D['flat']),one=100*np.abs(o/M-1).mean(),rm=np.corrcoef(D['mod'],o)[0,1],rf=np.corrcoef(D['flat'],o)[0,1])
        X=feats(D);X['z']=X['z']-X['z'].mean()
        for n,v in FX.items():
            base,name=n.split(' ',1)
            if v['S']: w=D[base]*np.exp(np.clip(np.stack([X[s] for s in v['S']],1)@np.array(v['b']),-2,2));r['fix '+n]=pt(w)
        R.append(r);g=np.round(D['asp']/45).astype(int)%8;s=D['slope'];e=(D['mod']/D['mod'].mean()-o/M)*100
        Q[p['id']+' '+d]=[e[(g==i)&(s>=20)].mean() if ((g==i)&(s>=20)).sum()>30 else np.nan for i in range(8)]+[e[(s>=u)&(s<v)].mean() if ((s>=u)&(s<v)).sum()>30 else np.nan for u,v in((0,10),(10,20),(20,30),(30,40),(40,90))]
        r['obsasp']=[round(float(100*(o[(g==i)&(s>=20)].mean()/M-1))) if ((g==i)&(s>=20)).sum()>30 else None for i in range(8)]
print('place, day, squares, lidar cm, model cm, miss %, pattern miss %: model, flat, one depth; r of pattern: model, flat')
for r in R: print(f"{r['id']} {r['d']} {r['n']:6d} {r['lidar']:5.0f} {r['model']:5.0f} {r['miss']:5.0f} | {r['pat']:5.1f} {r['flat']:5.1f} {r['one']:5.1f} | {r['rm']:.2f} {r['rf']:.2f} | lidar by aspect, % from mean {r['obsasp']}")
print('\nmodel less lidar, each as % of its mean, slopes of 20 degrees and more by aspect | all by steepness 0-10 10-20 20-30 30-40 40+\n'+' '*22,' '.join(f'{x:>4s}' for x in N))
for k,v in Q.items(): print(f'{k:22s}',' '.join(f'{x:+4.0f}' for x in v[:8]),'|',' '.join(f'{x:+4.0f}' for x in v[8:]))
B={}; [B.setdefault(k[:11],[]).append(v) for k,v in Q.items()]
if B:
    a=np.array([np.nanmean(v,0) for v in B.values()]);print(f'mean of {len(a)} places   ',' '.join(f'{x:+4.0f}' for x in np.nanmean(a,0)));print('places above zero     ',' '.join(f'{(x>0).sum():4d}' for x in a.T))
    for n in [k for k in R[0] if k.startswith('fix ')]:
        g={}; [g.setdefault(r['id'],[]).append(r[n]-r['pat']) for r in R];g=[np.mean(v) for v in g.values()];print(f'{n:36s} pattern miss {np.mean([r[n] for r in R]):5.1f}, change {np.mean(g):+5.1f}, better in {sum(x<0 for x in g)} of {len(g)}')
rng=np.random.default_rng(0)
print('by place, change in pattern miss, points; range from resampling places')
for n in [k for k in R[0] if k.startswith('fix ')]:
    g={}; [g.setdefault(r['id'],[]).append(r[n]-r['pat']) for r in R];v=np.array([np.mean(x) for x in g.values()]);b=[v[rng.integers(0,len(v),len(v))].mean() for _ in range(2000)];print(f'{n:22s}',' '.join(f'{x:+.1f}' for x in v),'mean %+.2f [%+.2f %+.2f]'%(v.mean(),*np.percentile(b,[2.5,97.5])))
