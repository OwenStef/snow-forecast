import json,urllib.request,time,gzip,datetime as dt,sys
U="https://api.regobs.no/v5/Search"
def post(u,b):
    for k in range(5):
        try:
            r=urllib.request.Request(u,json.dumps(b).encode(),{'Content-Type':'application/json','User-Agent':'snow-research'})
            return json.load(urllib.request.urlopen(r,timeout=120))
        except Exception as e: err=e;time.sleep(5*2**k)
    raise err
# keep only these; no observer names
K=('RegId','DtObsTime','ObsLocation','SnowProfile2','CompressionTest','SourceName')
y0,y1=int(sys.argv[1]),int(sys.argv[2])
with gzip.open(f'/tmp/pits/regobs-{y0}-{y1}.jsonl.gz','wt') as f:
    d=dt.date(y0,9,1);n=0
    while d<min(dt.date(y1,9,1),dt.date(2026,12,29)):
        e=(d.replace(day=1)+dt.timedelta(32)).replace(day=1)
        b={"SelectedRegistrationTypes":[{"Id":36}],"LangKey":2,"FromDtObsTime":f"{d}T00:00:00","ToDtObsTime":f"{e}T00:00:00","NumberOfRecords":100}
        o=0;c=0
        while True:
            r=post(U,{**b,"Offset":o})
            for x in r:
                x={k:x.get(k) for k in K};L=x.get('ObsLocation') or {}
                x['ObsLocation']={k:L.get(k) for k in('Height','CountryName','CountryId','ForecastRegionName','Latitude','Longitude','Uncertainty')}
                f.write(json.dumps(x)+'\n');c+=1
            o+=100
            if len(r)<100:break
            time.sleep(.3)
        n+=c;print(d,c,n,flush=True);d=e
