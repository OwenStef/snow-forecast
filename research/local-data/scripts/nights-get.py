import sys,csv,json,os,urllib.request,numpy as np
sys.path.insert(0,'/tmp/w/py'); import ifs; from concurrent.futures import ThreadPoolExecutor as T
S={}
for r in csv.DictReader(open('ogd-smn_meta_stations.csv',encoding='latin1'),delimiter=';'):
    if float(r['station_height_masl'])>1250: S[r['station_abbr']]=(float(r['station_coordinates_wgs84_lat']),float(r['station_coordinates_wgs84_lon']),float(r['station_height_masl']),r['station_exposition_en'])
json.dump(S,open('t/st.json','w')); hs=ifs.omfiles.OmFileReader.from_fsspec(ifs.F,ifs.B+'static/HSURF.om')
def one(s):
    f=f't/{s}.csv'
    if not os.path.exists(f):
        q=s.lower(); open(f,'wb').write(urllib.request.urlopen(f'https://data.geo.admin.ch/ch.meteoschweiz.ogd-smn/{q}/ogd-smn_{q}_h_historical_2020-2029.csv',timeout=120).read())
    g=f't/{s}.npz'
    if not os.path.exists(g):
        i=ifs.idx(*S[s][:2]); a,b=ifs.ep('2024-11-01'),ifs.ep('2025-05-01'); x={v:ifs.series(v,i,a,b) for v in('temperature_2m','cloud_cover')}; x['elev']=float(hs[(slice(0,1),slice(i,i+1))].ravel()[0]); x['t0']=a; np.savez(g,**x)
def safe(s):
    try: one(s)
    except Exception as e: print(s,str(e)[:80])
with T(12) as x: list(x.map(safe,S))
print(len(S))
