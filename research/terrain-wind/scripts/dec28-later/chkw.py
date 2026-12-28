import warm,east,sys; from east import *
PK=[(2.5,10),tuple(np.load('out/pickw.npy'))]; print(PK); base=warm.inchw; east.inch=base
src=open('chk.py').read(); i=src.index('def fall()'); j=src.index("for l in('25-26','2024')"); ns=dict(globals()); ns['inch']=base; exec(src[i:j],ns); fall=ns['fall']
if len(sys.argv)<2 or sys.argv[1]!='early': 
    pool=[]
    for l in('25-26','2024'): d,S=winter(l,PK); d['x'],d['c'],d['set']=S[0],S[1],l; pool.append(d)
    f=fall(); f['set']='fall'; pool.append(f); P=pd.concat(pool); P.to_parquet('out/chkw.parquet')
