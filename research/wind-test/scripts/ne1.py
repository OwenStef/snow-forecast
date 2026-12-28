from pal import fit,pr; from wfit import *; import glob,feat3 as f3
P=pd.read_csv('lpne.csv'); W=f3.W if hasattr(f3,'W') else None
def st():   # steady, 6 AM to 6 PM mean of each model, then equal average
    D={}
    for f in sorted(glob.glob('neg/*_st.npz')):
        z=np.load(f); o=[]
        for i,(r,tz) in enumerate(zip(P.resort,P.tz)):
            s=pd.Series(z['v'][i],pd.to_datetime(z['t'],unit='s',utc=True)); s=s[~s.index.duplicated()].dropna().sort_index().resample('1h').interpolate(limit=3).tz_convert(tz); s=s[(s.index.hour>=7)&(s.index.hour<=18)]; q=s.groupby(s.index.strftime('%Y-%m-%d')).agg(['mean','size']); o.append(q[q['size']>=10]['mean'].rename('v').to_frame().assign(resort=r))
        D[f.split('/')[-1][:-7]]=pd.concat(o).reset_index(names='day').set_index(['resort','day']).v
    M=pd.DataFrame(D); return M.mean(axis=1)[M.notna().sum(axis=1)>=5].rename('x').reset_index()
NAMED=['stratton','sugarbush','deervalley','junemountain','mammoth','palisades']
def lab(rs):
    g=pd.read_parquet('labN.parquet'); g=g[g.resort.isin(rs)&(g.insvc|g.wind|(g.h>0))].copy(); g['day']=g.day.dt.strftime('%Y-%m-%d'); g['y']=np.where(g.resort.isin(NAMED),g.wind,g.wind|(g.h>0)).astype(int); return g
if __name__=='__main__':
    x=st(); x.to_pickle('nex.pkl'); g=lab(P.resort).merge(x,on=['resort','day']); g['wk']=pd.to_datetime(g.day).dt.strftime('%G%V'); g['dec']=g.day>'2026-10'; g.to_pickle('neg.pkl'); O=[]
    for r,q in g.groupby('resort'):
        d=q.groupby('day').agg(n=('y','sum'),k=('y','size'),x=('x','first'),wk=('wk','first'),dec=('dec','first')).reset_index(); d=d[d.k>=3]; d['y']=(d.n>=2).astype(int); d['lift']='any'; t=d[~d.dec].reset_index(drop=True); z=d[d.dec]; o=dict(resort=r,days=len(t),holds=t.y.sum())
        if t.y.sum()>=5:
            F=folds(t.wk.values); p,u=np.zeros(len(t)),np.zeros(len(t))
            for f in np.unique(F): i=F!=f; p[~i]=pr(fit(t[i],['any']),t[~i]); u[~i]=t.y[i].mean()
            y=t.y.values; m=fit(t,['any']); e=pr(m,z); b=pd.cut(t.x,[0,12,18,24,30,99]); o.update(said=round(p.sum(),1),beats=boot((u-y)**2-(p-y)**2,t.wk.values),skill=round(1-((p-y)**2).sum()/((u-y)**2).sum(),3),decd=len(z),dech=z.y.sum(),decsaid=round(e.sum(),1),dec=round(((e-z.y)**2).mean(),4),decu=round(((y.mean()-z.y)**2).mean(),4),k=round(m[0],2),mid=round(m[2]['any'],1),by=' '.join(f'{a:.2f}/{int(n)}' for a,n in t.groupby(b).y.agg(['mean','size']).values))
        O.append(o)
    print(pd.DataFrame(O).sort_values('holds',ascending=False).to_string())
