import json,numpy as np,pandas as pd
from pyproj import Transformer,CRS
from scipy.spatial import cKDTree
from omr import *
p=pd.read_pickle('pts_snow.pkl'); l=pd.read_pickle('hl.pkl')
R=json.load(open('regions.json')); A=[dict(r,region=g['id'],tz=g['tz']) for g in R for r in g['resorts']]
mi=lambda a,b,c,e: np.hypot(a-c,(b-e)*np.cos(np.radians(a)))*69
l=l[l.icao.notna()&l.icao.astype(str).str.match(r'^(K|C|PA)')]
rows={}
for a in A:
    d=mi(a['lat'],a['lon'],l.latitude,l.longitude)
    for i in d.nsmallest(4).index:
        if d[i]<60 and l.ghcn_id[i] not in rows: rows[l.ghcn_id[i]]=dict(id=l.ghcn_id[i],src='air',name=l.name[i] if not callable(l.name) else str(l['name'][i]),lat=l.latitude[i],lon=l.longitude[i],elev=l.elevation[i],region=a['region'],area=a['name'],dist=d[i],kind='air',rtz=a['tz'],icao=l.icao[i])
P=pd.concat([p,pd.DataFrame(rows.values())]).reset_index(drop=True); print(P.kind.value_counts().to_dict())
G={'ecmwf_ifs025':(-90,-180,.25,.25),'ecmwf_aifs025_single':(-90,-180,.25,.25),'ncep_gfs013':(-89.912125,-180,179.82425/1535,360/3072),'dwd_icon':(-90,-180,.125,.125),'cmc_gem_gdps_15km':(-90,-180,.15,.15),'ukmo_global_deterministic_10km':(-90,-180,179.90625/1919,360/2560),'meteofrance_arpege_world025':(-90,-180,.25,.25),'jma_gsm':(-90,-180,.5,.5),'cma_grapes_global':(-89.9375,-180,.125,.125)}
PR={'ncep_nbm_conus':('+proj=lcc +lat_0=0 +lon_0=-95 +lat_1=25 +lat_2=25 +R=6371200',19.228985,-126.27699,2539.7),'ncep_hrrr_conus':('+proj=lcc +lat_0=38.5 +lon_0=-97.5 +lat_1=38.5 +lat_2=38.5 +R=6371229',21.137995,-122.72,3000)}
la,lo,el=P.lat.values,P.lon.values,P.elev.values
out={}
def choose(H,cy,cx,ok):
    ny,nx=H.shape; Y=np.zeros(len(P),int);X=Y.copy();E=np.full(len(P),np.nan)
    for k in range(len(P)):
        if not ok[k]: Y[k]=-1; continue
        y,x=cy[k],cx[k]; b=(y,x); e=H[y,x]
        e0=e if e>-900 and np.isfinite(e) else 1e5
        if abs(e0-el[k])>100:
            sub=[(abs(H[j,i]-el[k]),j,i) for j in range(max(0,y-1),min(ny,y+2)) for i in range(max(0,x-1),min(nx,x+2)) if H[j,i]>-900 and np.isfinite(H[j,i])]
            if sub: _,j,i=min(sub); b=(j,i)
        Y[k],X[k]=b;E[k]=H[b]
    return Y,X,E
for m,(y0,x0,dy,dx) in G.items():
    H=open_whole(f'data/{m}/static/HSURF.om')[:]
    cy=np.rint((la-y0)/dy).astype(int);cx=np.rint((lo-x0)/dx).astype(int)
    out[m]=choose(H,cy,cx,np.ones(len(P),bool)); 
for m,(pr,y0,x0,d) in PR.items():
    t=Transformer.from_crs('+proj=longlat +R=6371229',pr,always_xy=True); H=open_whole(f'data/{m}/static/HSURF.om')[:]
    X0,Y0=t.transform(x0,y0); x,y=t.transform(lo,la); cx=np.rint((x-X0)/d).astype(int);cy=np.rint((y-Y0)/d).astype(int)
    ok=(cx>0)&(cy>0)&(cx<H.shape[1]-1)&(cy<H.shape[0]-1); out[m]=choose(H,np.clip(cy,0,H.shape[0]-1),np.clip(cx,0,H.shape[1]-1),ok)
c=open_whole('data/dwd_icon_global_native/static/coordinates.om'); gla=c.get_child_by_name('lat').read_array(...).ravel(); glo=c.get_child_by_name('lon').read_array(...).ravel()
H=open_whole('data/dwd_icon_global_native/static/HSURF.om').read_array(...).ravel()
u=lambda a,b:np.c_[np.cos(np.radians(a))*np.cos(np.radians(b)),np.cos(np.radians(a))*np.sin(np.radians(b)),np.sin(np.radians(a))]
_,ii=cKDTree(u(gla,glo)).query(u(la,lo),k=8)
X=[];E=[]
for k in range(len(P)):
    b=ii[k][0]
    if abs(H[b]-el[k])>100: b=ii[k][np.argmin(abs(H[ii[k]]-el[k]))]
    X.append(b);E.append(H[b])
out['dwd_icon_global_native']=(np.zeros(len(P),int),np.array(X),np.array(E))
for m,(Y,X,E) in out.items():
    s=(Y>=0); print(f'{m:32s} n={s.sum()} corr={np.corrcoef(E[s],el[s])[0,1]:.3f} med|dE|={np.median(abs(E[s]-el[s])):.0f}m')
P.to_pickle('P.pkl'); import pickle; pickle.dump(out,open('G.pkl','wb'))
