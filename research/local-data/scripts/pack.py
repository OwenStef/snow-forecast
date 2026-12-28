import json,sys,os,numpy as np; sys.path.insert(0,'/tmp/w/py'); from ifs import idx
S=sys.argv[1]; os.makedirs(f'/tmp/w/ein/{S}',exist_ok=True); bad=0
for p in json.load(open(f'/tmp/w/{S}.json')):
    f=f"/tmp/w/eifs/{idx(p['lat'],p['lon'])}_{p['y']}.npz"
    if not os.path.exists(f): bad+=1; continue
    z=np.load(f); T=z['temperature_2m']
    if np.isnan(T).mean()>.02 or np.isnan(z['precipitation']).mean()>.02: bad+=1; continue
    r=lambda a,k:[round(float(x),k) for x in np.nan_to_num(a)]
    u,v=z['wind_u_component_10m'],z['wind_v_component_10m']
    raw=dict(t0=int(z['t0'])*3600000,n=len(u),ta=r(T,1),td=r(z['dew_point_2m'],1),p=r(z['precipitation'],1),sf=r(z['snowfall_water_equivalent'],2),sw=r(z['shortwave_radiation'],0),cc=r(z['cloud_cover'],0),vw=r(np.hypot(u,v),1),dw=r((np.degrees(np.arctan2(-u,-v))+360)%360,0),elev=float(z['elev']))
    json.dump(dict(pit=p,raw=raw),open(f"/tmp/w/ein/{S}/{p['id']}.json",'w'))
print('left out',bad)
