import sys,json,os,numpy as np,datetime as dt
src=open('hsev.py').read(); exec(src.split("G=['ifs'")[0].replace("hs3.json","stn.json").replace("hs/{m}","st/{m}"))
Y=[int(y) for y in sys.argv[1].split(',')]; M=['ifs','dwd_icon','ncep_gfs013','dwd_icon_eu','metno_nordic_pp']; D=[]
for i,p in P.items():
    for y in Y:
        ob=[(d,v) for d,v in p['obs'].items() if d[:4]==str(y+1) and v>=(20 if p['k']=='hs' else 50)]
        if not ob: continue
        d={m:day(m,i,y) for m in M}
        if d['ifs']: D.append((p,d,ob,y))
def pr(p,d,ms,k):
    ms=[m for m in ms if d[m] is not None]
    if not ms: return np.nan
    s=melt(np.mean([d[m]['p'] for m in ms],0),share(d['ifs']),d['ifs']['Tm'])[k]; return s if p['k']=='swe' else s/(250+100*np.clip((k-61)/150,0,1))*100
def table(reg,need,sets):
    Q=[q for q in D if q[0]['id'][:2]==reg and all(q[1][m] for m in need)]; v=np.array([x for q in Q for _,x in q[2]]); ids=np.array([q[0]['id'] for q in Q for _ in q[2]]); print(reg,len(Q),'station winters',len(v),'readings'); E={}
    if len(v)<20: return
    for n,ms in sets:
        s=np.array([pr(p,d,ms,(dt.date.fromisoformat(t)-dt.date(y,10,1)).days-1) for p,d,o,y in Q for t,_ in o]); f=lambda s:(100*np.median(abs(s-v)/v),100*np.mean(np.minimum(1,abs(s-v)/v)),100*np.median((s-v)/v)); k=np.median(v/np.maximum(s,.1)); E[n]=(s-v)/v; print('  ',n.ljust(26),'miss %.1f mean %.1f lean %+.0f'%f(s),'| scaled %.2f: %.1f %.1f'%(k,*f(s*k)[:2]))
    u=sorted(set(ids)); I={i:np.where(ids==i)[0] for i in u}; r=np.random.default_rng(0); g=lambda e:np.array([100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e)))])
    for n in list(E)[1:]:
        B=[g(E[n][q])-g(E['ECMWF'][q]) for _ in range(400) for q in [np.concatenate([I[i] for i in r.choice(u,len(u))])]]; print('      ',n,'minus ECMWF 95%',np.percentile(B,[2.5,97.5],0).round(1).T.tolist())
three=['ifs','dwd_icon','ncep_gfs013']; base=[('ECMWF',['ifs']),('ICON',['dwd_icon']),('GFS',['ncep_gfs013']),('three',three)]
table('AK',three,base); table('CH',three+['dwd_icon_eu'],base+[('ICON-EU',['dwd_icon_eu']),('ECMWF+ICON-EU',['ifs','dwd_icon_eu']),('ECMWF+GFS+ICON-EU',['ifs','ncep_gfs013','dwd_icon_eu'])])
table('SE',three+['metno_nordic_pp'],base+[('MET Nordic',['metno_nordic_pp']),('ECMWF+MET',['ifs','metno_nordic_pp']),('three+MET',three+['metno_nordic_pp'])])
