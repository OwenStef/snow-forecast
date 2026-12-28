import sys,re,json,urllib.request,urllib.parse,csv,datetime as dt,numpy as np,os
sys.path.insert(0,'/tmp/w/py'); import ifs; from concurrent.futures import ThreadPoolExecutor as T
S={}
for r in csv.DictReader(open('/tmp/w/lw/ogd-smn_meta_stations.csv',encoding='latin1'),delimiter=';'):
    if os.path.exists(f"/tmp/w/lw/{r['station_abbr'].lower()}.csv"): S[r['station_abbr']]=(float(r['station_coordinates_wgs84_lat']),float(r['station_coordinates_wgs84_lon']),float(r['station_height_masl']))
S['SOD']=(67.367,26.629,179.); json.dump(S,open('/tmp/w/lw/st.json','w'))
V=ifs.V+['snowfall_water_equivalent']; hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om')
def ec(k):
    s,y=k; f=f'/tmp/w/lw/ec_{s}_{y}.npz'
    if os.path.exists(f): return
    i=ifs.idx(*S[s][:2]); a,b=ifs.ep(f'{y}-10-01'),ifs.ep(f'{y+1}-06-01'); x={v:ifs.series(v,i,a,b) for v in V}; x['elev']=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0]); x['t0']=a; np.savez(f,**x)
def fmi(k):
    y,w=k; f=f'/tmp/w/lw/fmi_{y}_{w}.txt'
    if os.path.exists(f): return
    a=dt.datetime(y,10,1)+dt.timedelta(days=6*w); q=dict(service='WFS',version='2.0.0',request='getFeature',storedquery_id='fmi::observations::radiation::simple',fmisid=101932,starttime=a.isoformat()+'Z',endtime=(a+dt.timedelta(days=6,minutes=-60)).isoformat()+'Z',timestep=60,parameters='LWIN_1MIN')
    try: open(f,'w').write(urllib.request.urlopen('https://opendata.fmi.fi/wfs?'+urllib.parse.urlencode(q),timeout=60).read().decode())
    except Exception as e: print(k,str(e)[:100])
with T(6) as x: list(x.map(fmi,[(y,w) for y in(2022,2024) for w in range(40)])); 
with T(8) as x: list(x.map(ec,[(s,y) for y in(2022,2024) for s in S]))
