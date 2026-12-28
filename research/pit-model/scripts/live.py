import sys,json,urllib.request,numpy as np,time; sys.path.insert(0,'/tmp/w/py'); from ifs import *
la,lo,el=39.68,-105.88,3500; ix=idx(la,lo); hs=float(omfiles.OmFileReader.from_fsspec(F,B+'static/HSURF.om')[(slice(0,1),slice(ix,ix+1))].ravel()[0]); print('cell elev',hs)
a,b=ep('2026-10-05'),ep('2026-12-20'); V2='temperature_2m,dew_point_2m,precipitation,shortwave_radiation,cloud_cover,wind_speed_10m,wind_direction_10m,relative_humidity_2m'
def api(extra): return json.loads(urllib.request.urlopen(f"https://api.open-meteo.com/v1/forecast?latitude={la}&longitude={lo}&start_date=2026-10-05&end_date=2026-12-19&hourly={V2}&models=ecmwf_ifs&cell_selection=nearest&wind_speed_unit=ms{extra}").read())
s={v:series(v,ix,a,b) for v in V}
for ex in(f'&elevation={el}','&elevation=nan'):
    j=api(ex); h=j['hourly']; print(ex,j.get('latitude'),j.get('longitude'),j.get('elevation'))
    for v in('temperature_2m','dew_point_2m','precipitation','shortwave_radiation','cloud_cover'): 
        x=np.array(h[v],float); print('  ',v,'mean api-s3 %.2f  sd %.2f'%(np.nanmean(x-s[v]),np.nanstd(x-s[v])))
