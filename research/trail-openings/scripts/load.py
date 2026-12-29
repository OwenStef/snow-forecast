"""python3 load.py OUT.parquet -- run inside a clone of ski-run-scraper: every trail, every day, open or closed."""
import json,glob,os,re,pandas as pd,sys
R=[];S=[]
for d in sorted(glob.glob('data/*/terrain')):
    r=d.split('/')[1]
    for f in sorted(glob.glob(d+'/20*.json')):
        try: x=json.load(open(f))
        except Exception: continue
        day=os.path.basename(f)[:10]; stamp=str(x.get('Date'))
        for a in x.get('GroomingAreas') or []:
            for t in a.get('Trails') or []:
                R.append((r,day,stamp,a.get('Name'),t.get('Name'),t.get('Difficulty'),t.get('IsOpen'),t.get('IsGroomed'),t.get('Status')))
            for t in a.get('Lifts') or []: pass
d=pd.DataFrame(R,columns='resort day stamp area trail diff open groom status'.split())
for c in ['resort','area','trail','diff','status','stamp']: d[c]=d[c].astype('category')
d['open']=d.open.astype(bool); d['groom']=d.groom.fillna(False).astype(bool)
d.to_parquet(sys.argv[1]); print(len(d), d.resort.nunique())
