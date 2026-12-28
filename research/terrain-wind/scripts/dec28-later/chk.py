from east import *; import pickle
PK=[(2.5,10,8,.55,18),tuple(np.load('out/pick.npy'))]; print(PK); pool=[]
def fall():
    days=pd.date_range('2026-09-26','2026-12-24'); H=75; out=[]; 
    for dd in days:
        t0=int(dd.timestamp()); S=np.zeros((2,len(p),H)); n=np.zeros((len(p),H)); W=n.copy(); T=n.copy()
        for m in MODELS:
            q=file(m,f'{dd:%Y%m%d}')
            if not q: continue
            z=np.load(f'fc/{q}_{dd:%Y%m%d}.npz'); x,t=hourly(z['ph'],z['p'],z['th'],z['t'],H); t=t+((el(np.load(f'fc/cell_{q}.npz')['E'])-EL)*.0065)[:,None]; f=np.isfinite(x)&np.isfinite(t); n+=f
            if m=='ncep_hrrr_conus' and not f[:,47].any(): n[:,:]+=0
            for j in(0,1): S[j]+=np.where(f,inch(x,t,*PK[j]),0)
            W+=np.where(f,x,0); T+=np.where(f,x*t,0)
        # mean over the models that reach each hour
        M=[np.where(n>=6,s/np.maximum(n,1),np.nan) for s in S]; W=W/np.maximum(n,1); T=T/np.maximum(n,1)
        for L in(1,2):
            a0=t0+(L-1)*86400; k=o[(o.u>=a0)&(o.u<a0+86400)]; h=((k.u-t0)//3600).values; i=k.i.values; g=lambda A:np.stack([A[i,h+e] for e in range(24)]).sum(0)
            w=g(W); out.append(pd.DataFrame(dict(i=i,u=k.u.values,y=k.y.values,L=L,x=g(M[0]),c=g(M[1]),w=w/25.4,t=g(T)/np.maximum(w,1e-3))))
    return pd.concat(out).dropna().reset_index(drop=True)
for l in('25-26','2024'): d,S=winter(l,PK); d['x'],d['c'],d['set']=S[0],S[1],l; pool.append(d)
f=fall(); f['set']='fall'; pool.append(f); P=pd.concat(pool); P.to_parquet('out/chk.parquet')
R=lambda l,d:rep(l,d.y.values,d.x.values,d.c.values,d.u.values//86400)
for l in('25-26','2024','fall'): R('CHECK '+l,P[P.set==l])
for L in(1,2): R(f'  fall day {L}',f[f.L==L])
R('ALL THREE',P)
for r in p.reg.unique():
    R(r,P[p.reg.values[P.i]==r])
    for l in('25-26','2024','fall'): R(f'   {l}',P[(p.reg.values[P.i]==r)&(P.set==l)])
hi=np.zeros(len(p),bool)
for r in p.reg.unique(): k=p.reg.values==r; hi[k]=EL[k]>=np.quantile(EL[k],2/3)
R('highest third',P[hi[P.i]]); R('-3 C and colder',P[(P.t<=-3)&(P.w>.02)]); R('-6 C and colder',P[(P.t<=-6)&(P.w>.02)]); R('above 1,500 ft',P[EL[P.i]>457]); R('above 2,300 ft',P[EL[P.i]>700])
rep('6 in or more line',P.y.values,P.x.values,P.c.values,P.u.values//86400,6)
