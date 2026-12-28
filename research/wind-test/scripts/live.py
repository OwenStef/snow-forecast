# does the extraction reproduce the live site? NWS and average, 12-hour blocks, Tahoe + others
import json,numpy as np,pandas as pd,eccodes as ec
from score import *
import ndfd
def nd(files):
    T=[];V=[]
    for f in files:
        b=open(f,'rb').read();p=0
        while (p:=b.find(b'GRIB',p))>=0:
            n=int.from_bytes(b[p+8:p+16],'big'); g=ec.codes_new_from_message(b[p:p+n]);p+=n; t=pd.to_datetime(f"{ec.codes_get(g,'validityDate')}{ec.codes_get(g,'validityTime'):04d}",format='%Y%m%d%H%M'); ec.codes_set(g,'missingValue',9999); z=ec.codes_get_values(g).reshape(1377,2145).copy(); a=ec.codes_get(g,'alternativeRowScanning')
            if a: z[1::2]=z[1::2,::-1]
            v=z[ndfd.J,ndfd.I]; T.append(t); V.append(np.where(v>9000,np.nan,v*2.23694)); ec.codes_release(g)
    print('alt scan',a); return np.array(T,'datetime64[s]').astype('int64'),np.array(V)
if __name__=='__main__':
    t,v=nd(['live98.bin','today_YWUZ97.bin']); np.savez('today_nws.npz',t=t,v=v)
    R={m:(runs(m,'today12') if False else None) for m in M}
    rows=[]
    for reg in 'tahoe california northwest idaho utah colorado rockies southwest'.split():
        L=json.load(open(f'live/{reg}.json')); H=json.load(open(f'live/hours-{reg}.json'))
        for r in L['resorts']:
            i=ix.get(r['id']); tz=P.tz[i]; hg=H['areas'][r['id']].get('nws',{}).get('gust')
            for d in (1,2):
                day=str((pd.Timestamp(L['start'])+pd.Timedelta(days=d)).date()); a=window(day,tz); s=(t>=a)&(t<a+43200); w=a+3600*np.arange(1,13); C=[]
                for m in M:
                    for tag in ('today12','today06'):
                        f=f'fc/{m}_{tag}.npz'
                        if not os.path.exists(f): continue
                        z=np.load(f); tt=z['t'].copy(); tt+= (tt[1]-tt[0]) if m in SHIFT else 0
                        h=hourly(tt,z['v'][[i]],w)[0]
                        if np.isfinite(h).sum()>=10: C.append(round(np.nanmax(h))); break
                rows.append((reg,r['name'],d,r['wx']['gust'][2*d],round(np.mean(C)),len(C),max(hg[24*d:24*d+12]) if hg else None,round(np.nanmax(v[s][:,i]))))
    x=pd.DataFrame(rows,columns='region name day site_avg my_avg n site_nws my_nws'.split()); print(x[x.region=='tahoe'].to_string())
    for d in(1,2):
        y=x[x.day==d]; print('day',d,'avg diff mean',round((y.my_avg-y.site_avg).mean(),2),'abs',round((y.my_avg-y.site_avg).abs().mean(),2),'| nws diff mean',round((y.my_nws-y.site_nws).mean(),2),'abs',round((y.my_nws-y.site_nws).abs().mean(),2),'corr',round(y.my_nws.corr(y.site_nws),3))
