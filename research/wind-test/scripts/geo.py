import pyarrow.dataset as ds,pyarrow.compute as pc,pyarrow.fs as fs,pandas as pd,time
P=pd.read_csv('lpts2.csv')[['resort','lat','lon']]; P=pd.concat([P,pd.DataFrame([dict(resort='sugarloaf',lat=45.045,lon=-70.31),dict(resort='sundayriver',lat=44.47,lon=-70.87)])]); t=time.time()
d=ds.dataset('overturemaps-us-west-2/release/2026-12-16.0/theme=base/type=infrastructure/',filesystem=fs.S3FileSystem(anonymous=True,region='us-west-2')); print(d.schema.names,len(d.files))
f=None
for _,r in P.iterrows():
    g=(ds.field('bbox','xmin')>r.lon-.07)&(ds.field('bbox','xmax')<r.lon+.07)&(ds.field('bbox','ymin')>r.lat-.05)&(ds.field('bbox','ymax')<r.lat+.05); f=g if f is None else f|g
T=d.to_table(filter=f&(ds.field('subtype')=='aerialway'),columns=['id','names','class','geometry','source_tags','sources']).to_pandas(); print(len(T),time.time()-t); T.to_pickle('aerial.pkl'); print(T['class'].value_counts())
