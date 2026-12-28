from wfit import *; import glob
def steady():
    D={}
    for f in sorted(glob.glob('whg/*_st.npz')):
        z=np.load(f); s=pd.Series(z['v'][0],pd.to_datetime(z['t'],unit='s',utc=True)); s=s[~s.index.duplicated()].dropna().sort_index().resample('1h').interpolate(limit=3).tz_convert('America/Vancouver'); s=s[(s.index.hour>=7)&(s.index.hour<=18)]; q=s.groupby(s.index.strftime('%Y-%m-%d')).agg(['mean','size']); D[f.split('/')[-1][:-7]]=q[q['size']>=10]['mean']
    M=pd.DataFrame(D); F=M.dropna(); mu,sd=F.mean(),F.std(); z=((M-mu)/sd).mean(axis=1); X=M.fillna(pd.DataFrame({c:mu[c]+z*sd[c] for c in M})); print('models',M.notna().mean().round(2).to_dict()); print('corr with all-model mean',M.corrwith(X.mean(axis=1)).round(2).to_dict()); return X.mean(axis=1)[M.notna().sum(axis=1)>=3]
def hrrr():
    f=pd.concat([pd.read_pickle(x) for x in sorted(glob.glob('hz/whistler_*.pkl'))]); f['day']=f.index.strftime('%Y-%m-%d'); R=np.radians(f.d700); f['u'],f['v']=f.s700*np.sin(R),f.s700*np.cos(R)
    d=f.groupby('day').agg(g=('gust','mean'),n=('gust','count'),s=('s700','mean'),u=('u','mean'),v=('v','mean')).reset_index(); return d[d.n>=8]
X=lambda d:np.c_[np.ones(len(d)),d.g,d.s,d.u,d.v]
def est():
    d=hrrr(); d['steady']=d.day.map(steady()); k=d.steady.notna(); wy=d.day.str[:4].astype(int)-(d.day.str[5:7].astype(int)<8); b=np.linalg.lstsq(X(d[k]),d.steady[k],rcond=None)[0]; d['x']=X(d)@b; d['x']=d.steady.fillna(d.x); e=X(d[k])@b
    cv=np.concatenate([X(d[k&(wy==w)])@np.linalg.lstsq(X(d[k&(wy!=w)]),d.steady[k&(wy!=w)],rcond=None)[0]-d.steady[k&(wy==w)] for w in sorted(wy[k].unique())]); print('days both',k.sum(),'r',round(np.corrcoef(e,d.steady[k])[0,1],3),'miss, winter left out',round(cv.std(),2),'bias',round(cv.mean(),2)); return d
def rec():
    p=pd.read_csv('/home/user/wjmatthews/wb_lift_openings/Data/PowDayHistoryClean.csv'); p['day']=p.time.str[:10]; p=p.drop_duplicates(['lift','day']); p['win']=p.day.str[:4].astype(int)-(p.day.str[5:7].astype(int)<8); fo=p[p.day_status==1].groupby(['lift','win']).day.min().rename('fo').reset_index(); p=p.merge(fo); p=p[(p.day>p.fo)&(p.win>=2016)&(p.day.str[5:]!='11')]; p=p[p.day.str[5:7].isin(['12','01','02','03'])]; p['y']=1-p.day_status; p['wk']=pd.to_datetime(p.day).dt.strftime('%G%V'); return p[~p.lift.isin(["Spanky's Ladder",'Flute Bowl','Blackcomb Glacier'])]
if __name__=='__main__':
    from pal import fit,pr,sg
    e=est(); e.to_pickle('whx.pkl'); a=rec().merge(e[['day','x']],on='day'); h=a.groupby('lift').y.agg(['sum','size']); print(h.sort_values('sum').T.to_string()); L=sorted(h[h['sum']>=15].index); a=a[a.lift.isin(L)].reset_index(drop=True); y=a.y.values
    def cvp(G):
        p,u=np.zeros(len(y)),np.zeros(len(y))
        for f in np.unique(G): t=G!=f; p[~t]=pr(fit(a[t],L),a[~t]); u[~t]=a.lift[~t].map(a[t].groupby('lift').y.mean())
        return p,u
    p,u=cvp(folds(a.wk.values)); pw,uw=cvp(a.win.values); m=fit(a,L); print('k',round(m[0],3),'top',round(m[1],3)); print('all lifts skill weeks',round(1-((p-y)**2).sum()/((u-y)**2).sum(),3),'winters',round(1-((pw-y)**2).sum()/((uw-y)**2).sum(),3)); O=[]
    for l in L:
        i=(a.lift==l).values; O.append([l,i.sum(),y[i].sum(),round(p[i].sum(),1),boot((u[i]-y[i])**2-(p[i]-y[i])**2,a.wk.values[i]),round(1-((p[i]-y[i])**2).sum()/((u[i]-y[i])**2).sum(),3),round(1-((pw[i]-y[i])**2).sum()/((uw[i]-y[i])**2).sum(),3),round(m[2][l],1)])
    print(pd.DataFrame(O,columns='lift days closed said beats skill skill_winters mid'.split()).to_string()); c=pd.cut(p,[0,.05,.1,.2,.35,.5,.7,1]); print(pd.DataFrame(dict(p=p,y=y)).groupby(c).agg(n=('y','size'),said=('p','mean'),came=('y','mean')).round(2).to_string()); print(a.groupby(['lift','win']).y.mean().unstack().round(2).to_string()); pd.to_pickle((a,L,m),'wha.pkl')
