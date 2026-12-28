import sys,types,numpy as np,pandas as pd,os,json,subprocess,glob
R='/home/user/ref/andrewnakas__powderbench'
import importlib.util as iu
sys.path.insert(0,'/home/user/pb'); import build; build.H=96
from build import parts,hourly,MODELS,N
def load(n):
    c=subprocess.run(['git','-C',R,'show','HEAD:src/powderbench/truth.py'],capture_output=True,text=True).stdout.replace('from . import HORIZONS','HORIZONS=(24,48,72)'); m=types.ModuleType('t'); exec(c,m.__dict__); return m
T=load('truth'); p=build.p; ix={s:i for i,s in enumerate(p.id)}
feat=set(json.loads(subprocess.run(['git','-C',R,'show','HEAD:data/rounds/stations/2026-12-20/round.json'],capture_output=True).stdout)['featured'])
W1=np.array([.7,1,.8,2.5,1.7,1,.7,1.7,.6,.4,.1]); W2=np.array([.5,1.8,.7,2,1,1.1,.8,1.8,.5,.2,.4])
def mix(a,w): f=np.isfinite(a); w=w[:,None]; return np.where(f,a,0).__mul__(w).sum(0)/np.where((f*w).sum(0)>0,(f*w).sum(0),np.nan)
FN={'icon':['dwd_icon_global_native','dwd_icon'],'gem':['cmc_gem_gdps_15km']}
obs=pd.read_csv('obs.csv'); obs['date']=pd.to_datetime(obs.date).dt.date; daily=T.daily_snowfall(obs)
rows=[]; have=[]
for d in pd.date_range('2026-11-21','2026-12-25'):
    ds=f'{d:%Y%m%d}'; days=np.full((len(MODELS),3,N),np.nan)
    for k,m in enumerate(MODELS):
        for q in FN.get(m,[m]):
            if os.path.exists(f'fc/{q}_{ds}.npz'):
                z=np.load(f'fc/{q}_{ds}.npz'); E=np.load(f'fc/cell_{q}.npz')['E']; x,t=hourly(z['ph'],z['p'],z['th'],z['t'],96); s=parts(x,t,E)[2]
                for L in range(3): days[k,L]=s[:,20+24*L:44+24*L].sum(1)
                break
    have.append(np.isfinite(days[:,0]).any(1))
    tr=T.window_truth(daily,d.date()); tr=tr[tr.valid]
    out={}
    for name,(a,b) in {'STORM SENSE':(W1,W2),'ours, equal weights':(np.ones(11),)*2}.items():
        c=np.cumsum([mix(days[:,L],a if L==0 else b) for L in range(3)],0); out[name]=pd.concat([pd.DataFrame(dict(station_id=p.id,horizon_h=24*(L+1),v=c[L])) for L in range(3)])
    for f in glob.glob(f'subs/data/submissions/stations/{d:%Y-%m-%d}/*.csv'):
        out[os.path.basename(f)[:-4]]=pd.read_csv(f,usecols=['station_id','horizon_h','snowfall_in']).rename(columns={'snowfall_in':'v'})
    for n,o in out.items(): tr=tr.merge(o.rename(columns={'v':n}).drop_duplicates(['station_id','horizon_h']),on=['station_id','horizon_h'],how='left')
    tr['day']=ds; rows.append(tr)
D=pd.concat(rows,ignore_index=True); D.to_pickle('D.pkl'); print('model share of days',dict(zip(MODELS,np.mean(have,0).round(2)))); print(D.shape)
