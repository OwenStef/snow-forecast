import sys; WY=sys.argv[1]; sys.argv=["x",WY]
import tune; from tune import *
rng=np.random.default_rng(0); MF,TH=1,1; BB=[0,10,25,50,100,200]
def fc(p):
    T,R,km,pr=prep(p); o={'A':swev(R,T,MF,TH)}
    if pr: d=pr[0]*np.exp(.04*(p['el']-pr[2])/100); o['D']=swev(d,T,MF,TH)
    for m in BB:
        ok=np.where(km>=m)[0]; s_=ok[np.argsort(km[ok])]
        n=s_[:4];k=km[n];w=1/((k+1)*(1+abs(el[n]-p['el'])/300)); q=np.argsort(-w)[:3]; n,w=n[q],w[q]
        b=wmean(SP[n]*np.exp(.04*(p['el']-el[n])/100)[:,None],w); b=np.where(np.isnan(b),R,b); c=wmean(STt[n]-6.5*(p['el']-el[n])[:,None]/1000,w)
        o[f'B{m}']=swev(b,T+.5*np.nan_to_num(np.clip(c-T,-8,8)),MF,TH)
        n=s_[:6];k=km[n];w=1/((k+10)*(1+abs(el[n]-p['el'])/400)); a=(w[:,None]*np.log((CS[n]+30)/(CM[n]+30))).sum(0)/w.sum(); sh=np.exp(-k.min()/300)
        tt=T+.5*sh*np.clip((w[:,None]*np.nan_to_num(STt[n]-SMT[n])).sum(0)/w.sum(),-8,8); x=R*np.exp(sh*a); o[f'C{m}']=swev(x,tt,MF,TH)
        if pr: o[f'E{m}']=swev(.7*d+.3*x,tt,MF,TH)
    return o,km
for nm,Q in(('Western US',US),('Alaska, BC, Alberta, Yukon',O)):
    r=[]
    for i,p in enumerate(Q):
        o,km=fc(p); s=np.sort(km)
        for d,v in p['obs'].items():
            if d in di and v>=100: r.append((i,v,s[0],{k:x[min(di[d]-1,ND-1)] for k,x in o.items()}))
    ids=np.array([x[0] for x in r]);v=np.array([x[1] for x in r]);k0=np.array([x[2] for x in r]); X={k:np.array([x[3][k] for x in r]) for k in r[0][3]}
    print(f'\n{nm}, winter {WY}-{int(WY)-1999}: {len(set(ids))} sites, {len(v)} surveys, nearest SNOTEL {np.median(k0):.0f} km')
    M=lambda k,j=slice(None):100*np.median(abs(X[k]-v)[j]/v[j]); L=lambda k:100*np.median((X[k]-v)/v)
    groups=[np.where(ids==u)[0] for u in np.unique(ids)]; bs=[np.concatenate([groups[g] for g in rng.integers(0,len(groups),len(groups))]) for _ in range(500)]
    ci=lambda k:'%2.0f to %2.0f'%tuple(np.percentile([M(k,j) for j in bs],[2.5,97.5]))
    for k in('A','D'): 
        if k in X: print(f' {k}: miss {M(k):.0f}% ({ci(k)}) lean {L(k):+.0f}%')
    for m in BB: print(f' stations {m}+ km: '+'  '.join(f'{c} {M(c+str(m)):.0f}% ({ci(c+str(m))}) lean {L(c+str(m)):+.0f}%' for c in'BCE' if c+str(m) in X))
    print(' C0 vs B0 diff CI',np.percentile([M('C0',j)-M('B0',j) for j in bs],[2.5,50,97.5]).round(1)); 
    if 'D' in X: print(' D-B0',np.percentile([M('D',j)-M('B0',j) for j in bs],[2.5,50,97.5]).round(1),' E0-B0',np.percentile([M('E0',j)-M('B0',j) for j in bs],[2.5,50,97.5]).round(1),' E0-D',np.percentile([M('E0',j)-M('D',j) for j in bs],[2.5,50,97.5]).round(1))
    for a,b in((0,10),(10,25),(25,60),(60,999)):
        j=np.where((k0>=a)&(k0<b))[0]
        if len(j)>15: print(f'  real distance {a}-{b} km n{len(j)}:',{k:round(float(M(k,j))) for k in('A','D','B0','C0','E0') if k in X})
