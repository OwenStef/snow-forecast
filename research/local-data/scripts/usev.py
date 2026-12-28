src=open('fin24.py').read().split("B=[x for p in N")[0]; exec(src)
def oth(m,p,el):
    f=f"us/{m}/{p.replace(':','_')}_2023.npz"
    if not os.path.exists(f): return None
    z=np.load(f); R=z['precipitation'][8:ND*24+8]
    if len(R)<ND*24 or np.isnan(R).mean()>.05: return None
    return np.nan_to_num(R).reshape(ND,24).sum(1)*np.exp(.4*np.clip((el-float(z['elev']))/1000,-1,1))
Q=[]
for d in D:
    a,b=oth('dwd_icon',d['id'],d['el']),oth('ncep_gfs013',d['id'],d['el'])
    if a is None or b is None: continue
    Q.append(dict(pr=d['x']*np.exp(.04*np.clip(d['h'],-10,10))*1.09,ec=d['raw']*np.exp(.4*np.clip(d['dz'],-1,1)),ic=a,gf=b,d=d))
v=np.array([v for q in Q for _,v in q['d']['ob']]); print(len(Q),len(v))
def ev(n,f):
    e=[]
    for q in Q:
        o=swe2(dict(q['d'],x=f(q),h=0),'share',.2,2,.5,0); e+=[(o[i]-v)/v for i,v in q['d']['ob']]
    e=np.array(e); print(n.ljust(30),'miss %.1f mean %.1f lean %+.0f third %.2f'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e),np.mean(abs(e)<1/3)))
three=lambda q:(q['ec']+q['ic']+q['gf'])/3
ev('PRISM',lambda q:q['pr']); ev('ECMWF',lambda q:q['ec']); ev('ICON',lambda q:q['ic']); ev('GFS',lambda q:q['gf']); ev('three models',three)
for w in(.2,.3,.4,.5): ev(f'PRISM + {w} models',lambda q:(1-w)*q['pr']+w*three(q))
