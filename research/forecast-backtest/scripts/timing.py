# storm start and stop by the site's own rule (public/hours.js) against airport weather reports, forecasts made 0 to 36 h ahead
from lib import *
import subprocess,io,os
L=pd.read_csv('obs/hh_list.csv',dtype=str)[['GHCN_ID','ICAO']]; q=p[p.id.str.startswith('USW')&p.g.isin(['west-valley','northeast','midwest','canada-bc'])].reset_index().merge(L,left_on='id',right_on='GHCN_ID'); q=q[q.ICAO.str.startswith('K',na=False)]
if not os.path.exists('obs/asos.csv'):
    u='https://mesonet.agron.iastate.edu/cgi-bin/request/asos.py?'+'&'.join('station='+x[1:] for x in q.ICAO)+'&data=tmpf&data=p01i&data=wxcodes&year1=2026&month1=9&day1=25&year2=2026&month2=12&day2=27&tz=Etc/UTC&format=onlycomma&latlon=no&report_type=3&report_type=4'
    subprocess.run(['curl','-s','-m','100','-o','obs/asos.csv',u])
a=pd.read_csv('obs/asos.csv',na_values='M'); a['t']=pd.to_datetime(a.valid); h0=pd.Timestamp('2026-09-25'); a['h']=((a.t-h0)/pd.Timedelta(hours=1)).astype(int); a['wet']=a.wxcodes.fillna('').str.contains('SN|RA|DZ|UP|PL|GS|SG'); a['snow']=a.wxcodes.fillna('').str.contains('SN|SG|GS')
N=94*24; WX={}; 
for s,x in a.groupby('station'): o=np.zeros(N,bool); r=np.zeros(N,bool); x=x[x.h<N]; o[x.h[x.snow]]=1; r[x.h]=1; w=np.zeros(N,bool); w[x.h[x.wet]]=1; WX[s]=(o,r,w)
C={m:np.load(f'out/A_{m}.npy',mmap_mode='r') for m in MODELS}; rows=[]
for _,s in q.iterrows():
    if s.ICAO[1:] not in WX: continue
    o,rep,wet=WX[s.ICAO[1:]]
    if rep.mean()<.8: continue
    w=W1 if s.g=='west-valley' else EQ; F=np.stack([np.diff(np.asarray(C[m][:,2,s['index'],:73]),axis=1) for m in MODELS],1) # run, model, hour
    ok=np.isfinite(F); av=(np.where(ok,F,0)*w[None,:,None]).sum(1)/(ok*w[None,:,None]).sum(1); ag=((F>=.01)&ok).sum(1)/ok.sum(1); hit=(av>=.03)&(ag>=.5)
    for d in range(92):
        i=np.where(hit[d,:60])[0]; runs=[]
        for k in i:
            if k<6: continue # the site has the run about 6 h after it starts
            if runs and k-runs[-1][1]<=6: runs[-1][1]=k+1
            else: runs.append([k,k+1])
        for x,y in runs:
            if av[d,x:y].sum()<1 or x<8 or x>36: continue
            b=d*24; z=np.where(o[b+max(0,x-18):min(N,b+y+18)])[0]+b+max(0,x-18) # snow reported near the forecast storm
            if not len(z): rows.append((s.g,s.ICAO,d,x,y,av[d,x:y].sum(),None,None)); continue
            g=[[z[0],z[0]+1]]
            for k in z[1:]:
                if k-g[-1][1]<=6: g[-1][1]=k+1
                else: g.append([k,k+1])
            r=max(g,key=lambda v:min(v[1],b+y)-max(v[0],b+x)); rows.append((s.g,s.ICAO,d,x,y,av[d,x:y].sum(),r[0]-b-x,r[1]-b-y))
t=pd.DataFrame(rows,columns=['g','st','d','x','y','inches','start','stop']); t.to_csv('out/timing.csv',index=False)
def f(v):
    k=v.dropna(); return pd.Series(dict(storms=len(v),stations=v.st.nunique(),days=v.d.nunique(),none_seen=round(v.start.isna().mean(),2),start_med=k.start.median(),start_abs=k.start.abs().median(),start_3h=round((k.start.abs()<=3).mean(),2),start_6h=round((k.start.abs()<=6).mean(),2),stop_med=k.stop.median(),stop_abs=k.stop.abs().median(),stop_3h=round((k.stop.abs()<=3).mean(),2),stop_6h=round((k.stop.abs()<=6).mean(),2)))
pd.set_option('display.width',250); pd.set_option('display.max_columns',30); print(t.groupby('g').apply(f)); print(f(t)); print(t[t.g=='west-valley'].groupby(pd.cut(t.x,[0,18,36])).apply(f))
