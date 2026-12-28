# site's own gust input ("steady": 6 AM-6 PM mean of each model's hourly gust, averaged over models) at the two Maine resorts
import numpy as np,pandas as pd,glob
from lead import g
D={}
for f in sorted(glob.glob('me/*_st.npz')):
    z=np.load(f); o=[]
    for i,nm in enumerate(('sugarloaf','sundayriver')):
        s=pd.Series(z['v'][i],pd.to_datetime(z['t'],unit='s',utc=True)); s=s[~s.index.duplicated()].dropna().sort_index(); 
        if not len(s): continue
        s=s.resample('1h').interpolate(limit=3).tz_convert('America/New_York'); s=s[(s.index.hour>=7)&(s.index.hour<=18)]; q=s.groupby(s.index.strftime('%Y-%m-%d')).agg(['mean','size']); o.append(q[q['size']>=10]['mean'].rename(f).to_frame('v').assign(resort=nm))
    if o: D[f.split('/')[-1][:-7]]=pd.concat(o).reset_index(names='day').set_index(['resort','day']).v
M=pd.DataFrame(D)
# fill models missing in a season from the others (same z-score way as before)
full=M.dropna(); mu,sd=full.groupby('resort').mean(),full.groupby('resort').std(); X=M.copy()
for r in mu.index:
    q=M.loc[[r]]; z=(q-mu.loc[r])/sd.loc[r]; k=z.mean(axis=1); X.loc[q.index]=q.fillna(pd.DataFrame({c:mu.loc[r,c]+k*sd.loc[r,c] for c in M}))
M['nm']=M.notna().sum(axis=1); M['steady']=X.mean(axis=1); M=M[M.nm>=3].reset_index(); M.to_pickle('me/steady.pkl')
if __name__=='__main__':
    M['mo']=M.day.str[5:7].astype(int); w=M[M.mo.isin([11,12,1,2,3,4])]; print(w.groupby(['resort',w.day.str[:4]]).agg(n=('nm','size'),nm=('nm','mean'),s=('steady','mean')).round(1).to_string())
    j=w.merge(g[g.lead==0],on=['resort','day']); print(j.groupby('resort')[['gust','s850','s925','s700']].corrwith(j.steady).round(2))
