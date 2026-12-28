import csv,json,collections,sys,os,numpy as np,time
sys.path.insert(0,'/tmp/w'); from proj import *; from concurrent.futures import ThreadPoolExecutor
M={x['properties']['LOCATION_ID']:x['properties'] for x in json.load(open('bc/mss.json'))['features']}; obs=collections.defaultdict(dict)
r=csv.reader(open('bc/all.csv',encoding='utf-8-sig')); next(r)
for q in r:
    d=q[3].replace('/','-'); 
    if d[:4] in('2024','2025','2026') and '01-20'<=d[5:]<='04-08' and q[5].strip() and q[1].strip() in M and M[q[1].strip()]['ELEVATION'] is not None: obs[q[1].strip()][d]=float(q[5])
P=[dict(id=k,lat=M[k]['LATITUDE'],lon=M[k]['LONGITUDE'],el=M[k]['ELEVATION'],obs=v) for k,v in obs.items()]
json.dump(P,open('bc/P3.json','w'))
rd={};lk=collections.defaultdict(ifs.threading.Lock)
def rdr(p):
    with lk[p]:
        if p not in rd:
            try: rd[p]=O.from_fsspec(F,p)
            except FileNotFoundError: rd[p]=None
    return rd[p]
def ser(m,v,i,a,b,n):
    out=np.full(b-a,np.nan,'f4')
    for c in range(a//n,(b-1)//n+1):
        q,s=max(a,c*n),min(b,c*n+n); p=f'openmeteo/data/{m}/{v}/chunk_{c}.om'
        for k in range(4):
            try:
                x=rdr(p)
                if x is not None:
                    nx=G[m][0]; ix=(slice(i,i+1),) if len(x.shape)==2 else (slice(i//nx,i//nx+1),slice(i%nx,i%nx+1)); out[q-a:s-a]=x[ix+(slice(q-c*n,s-c*n),)].ravel()
                break
            except Exception as e: time.sleep(.4*(k+1))
    return out
CH={'cmc_gem_hrdps':84,'metno_nordic_pp':112,'dwd_icon_eu':193,'ncep_gfs013':481,'dwd_icon':253}
if __name__=='__main__':
    m,k,n=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]); Y=[int(y) for y in sys.argv[4].split(',')]; os.makedirs(f'sh/{m}',exist_ok=True); t=time.time()
    Q=[(p,y) for p in P for y in Y if any(d[:4]==str(y+1) for d in p['obs']) and not os.path.exists(f"sh/{m}/{p['id']}_{y}.npz")][k::n]
    g=ground(m) if m!='ifs' else None; hs=O.from_fsspec(F,ifs.B+'static/HSURF.om')
    def one(z):
        p,y=z; a,b=ifs.ep(f'{y}-10-01'),ifs.ep(f'{y+1}-04-10'); V=('temperature_2m','precipitation','snowfall_water_equivalent')
        if m=='ifs': i=ifs.idx(p['lat'],p['lon']); x={v:ifs.series(v,i,a,b) for v in V}; e=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0])
        else:
            i=idx(m,p['lat'],p['lon']); 
            if i is None: return
            x={v:ser(m,v,i,a,b,CH[m]) for v in V}; e=float(g[i])
        np.savez(f"sh/{m}/{p['id']}_{y}.npz",elev=e,**x)
    with ThreadPoolExecutor(32) as ex: list(ex.map(one,Q))
    print(m,k,len(Q),time.time()-t)
