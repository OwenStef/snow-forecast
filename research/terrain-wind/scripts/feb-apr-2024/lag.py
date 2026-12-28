import sys; from lib import *
o=pd.read_parquet('obs/days.parquet'); o=o[(p.src.values[o.i]=='SNTL')&(o.start>='2026-09-27')&(p.g.values[o.i]=='west')&o.water.notna()]; days=pd.date_range('2026-09-25','2026-12-26'); d0=days[0]
A=np.stack([np.load(f'out/A_{m}.npy',mmap_mode='r')[:,0] for m in MODELS],1); hh0=((o.start-d0).dt.total_seconds()//3600).astype(int).values; y0=o.water.values; I=o.i.values; D0=o.start.values.astype('datetime64[D]')
def fc(L):
    r=hh0//24-(L-1); h=hh0%24+24*(L-1); ok=(r>=0)&(r<len(days))&(h+24<=195); z=np.full(len(o),np.nan); X=A[r[ok],:,I[ok],h[ok]+24]-A[r[ok],:,I[ok],h[ok]]; v=mix(X,W1 if L==1 else W2 if L<=4 else EQ); v[np.isfinite(X).sum(1)<6]=np.nan; z[ok]=v; return z
F={L:fc(L) for L in range(1,8)}; cut=np.datetime64('2026-11-21')
def sc(l,y,x,c,day,T=12.7):
    e,e0=abs(c-y),abs(x-y); u,ii=np.unique(day,return_inverse=True); R=np.random.default_rng(0).integers(0,len(u),(1000,len(u))); z=100*(np.bincount(ii,e)[R].sum(1)/np.bincount(ii,e0)[R].sum(1)-1); S=(y>=T)|(x>=T)|(c>=T)
    def et(v): h=((v>=T)&(y>=T)).sum(); f=((v>=T)&(y<T)).sum(); m=((v<T)&(y>=T)).sum(); q=(h+f)*(h+m)/len(y); return f'{(h-q)/(h+f+m-q):.3f} ({h}/{f})'
    s=((e**2).mean()/(e0**2).mean()-1)*100; b=(e[S].sum()/e0[S].sum()-1)*100; print(f'{l:22s} n{len(y)} miss {100*(e.mean()/e0.mean()-1):+.1f}% ({np.quantile(z,.025):+.1f} {np.quantile(z,.975):+.1f}) sq {s:+.1f}% storm {b:+.1f}% skill {et(x)}->{et(c)}'); return s,b
G={'1':[1],'2':[2],'3-4':[3,4],'5-6':[5,6]}
def get(Ls,late):
    o_=[]
    for L in Ls: k=np.isfinite(F[L])&np.isfinite(F[L+1])&((D0>=cut)==late); o_.append((y0[k],F[L][k],F[L+1][k],D0[k]))
    return [np.concatenate(v) for v in zip(*o_)]
for g,Ls in G.items():
    y,x,w,day=get(Ls,False); best=(0,0)
    for a in(.1,.2,.3,.4,.5):
        s,b=sc(f'day {g} a{a}',y,x,(1-a)*x+a*w,day)
        if b<=0 and s<best[0]: best=(s,a)
    a=best[1]; print('  picked',a)
    if a: y,x,w,day=get(Ls,True); sc(f'CHECK day {g} a{a}',y,x,(1-a)*x+a*w,day)
