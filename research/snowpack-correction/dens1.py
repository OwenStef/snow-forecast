# Test 2: local new-snow fluffiness. How far each area's measured inches per inch of water sits from the live rule, learned on two winters.
from area1 import *
GAU=~SNO
rule=lambda T:np.clip(10-.55*T,8,18)
def factor(t,L,c,src,own=False):   # t: k, a = measured depth, b = water x rule. Level taken out: 1 = the West's average
    A=np.bincount(t.k,t.a,len(S));B_=np.bincount(t.k,t.b,len(S));lev=A.sum()/B_.sum();w=np.exp(-DI/L-DZ/3000)*src[None]
    if not own:np.fill_diagonal(w,0);w=w*(DI>.5)
    return (w@A/lev+c)/(w@B_+c),lev
g=W[(W.src=='gauge')&W.SNOW.notna()&(W.PRCP>=.1)&(W.Tf<-1)&(W.SNOW<60)].copy();g['a']=g.SNOW;g['b']=g.PRCP*rule(g.Tf);r=g.a/g.PRCP;g=g[(r>2)&(r<50)]
s=W[W.snowtel&(W.dW>=.2)&(W.dH>0)&(W['T']<30)].copy();tc=(s['T']-32)/1.8;s['a']=s.dH;s['b']=s.dW*rule(tc);r=s.a/s.dW;s=s[(r>2)&(r<50)]
if __name__=='__main__':
    print('gauge days',len(g),'at',g.k.nunique(),'| SNOTEL days',len(s),'at',s.k.nunique())
    def per(t):A=np.bincount(t.k,t.a,len(S));B_=np.bincount(t.k,t.b,len(S));return A/np.where(B_>0,B_,np.nan),B_
    for nm,t in(('gauges',g),('SNOTEL',s)):
        (a,x),(b,y)=per(t[t.season==1]),per(t[t.season==2]);q=(x>40)&(y>40);print(nm,'level vs rule',round(t.a.sum()/t.b.sum(),2),'same station, winter 1 vs 2 r',round(np.corrcoef(np.log(a[q]),np.log(b[q]))[0,1],2),'spread',np.log(a[q]).std().round(2),'n',q.sum())
    # does SNOTEL's pattern say anything about the gauges'?
    f,_=factor(s,20,50,SNO);a,x=per(g);q=x>80;print('SNOTEL pattern vs gauges r',round(np.corrcoef(np.log(f[q]),np.log(a[q]))[0,1],2));f,_=factor(g,20,50,GAU);print('neighbour gauges vs gauge r',round(np.corrcoef(np.log(f[q]),np.log(a[q]))[0,1],2))
    pick={}
    for nm,t,src,own in(('gauges neigh',g,GAU,False),('gauges own',g,GAU,True),('SNOTEL near',s,SNO,False)):
        e={}
        for L in(5,10,20,40,80):
            for c in(20,60,200,600):
                v=[]
                for i,j in((1,2),(2,1)):
                    f,_=factor(t[t.season==i],L,c,src,own);h=g[g.season==j];lv=h.a.sum()/h.b.sum();v.append(abs(h.b*lv*f[h.k]-h.a).sum()/abs(h.b*lv-h.a).sum()-1)
                e[L,c]=np.mean(v)*100
        b=min(e,key=e.get);pick[nm]=(t,src,own,*b);print(f'{nm}: measured water x local ratio, other winter: inches error {e[b]:+.1f}% with',b)
    wg=W[(W.src=='gauge')&W.SNOW.notna()&W.FI.notna()&(W.SNOW<60)]
    for nm,(t,src,own,L,c) in pick.items():
        for i,j in((1,2),(2,1)):
            f,_=factor(t[t.season==i],L,c,src,own);h=wg[wg.season==j];print(f'  forecast inches, winter {j}, {nm:13s}',res(h.SNOW.values,h.FI.values,h.FI.values*f[h.k],(h.t0//604800).values,6))
    T0=tab(W[W.snowtel],'PRCP','F');lw=lean(T0,5,20)
    for l in(1,2,3,4):
        FI=blendF(l,'I');b=~awdb&np.isfinite(SN)&np.isfinite(FI);print(f'== fall 2026, real forecasts, day {l}, gauge inches')
        for nm,(t,src,own,L,c) in pick.items():
            f,_=factor(t,L,c,src,own)
            for lab,q in(('all',b),('>4900ft',b&(elev>1500))):print(f'  {nm:13s} {lab:8s} n{q.sum()}',res(SN[q],FI[q],(FI*f[k])[q],wk[q],6))
        f=factor(s,*pick['SNOTEL near'][3:],SNO)[0]*lw;print('  both ideas    all     ',res(SN[b],FI[b],(FI*f[k])[b],wk[b],6))
        if l==1:   # lean for places with a SNOTEL very close
            near=np.where(SNO[None]&(DI>.01)|False,DI,99).min(1);R=lean(T0,5,20,True);FP=blendF(1,'P')
            for lab,q,y,x,bb in(('gauges with a SNOTEL <4 mi, inches',b&(near[k]<4),SN,FI,6),('gauges with a SNOTEL <4 mi, water',~awdb&np.isfinite(PR)&np.isfinite(FP)&(near[k]<4),PR,FP,1),('SNOTELs with another <5 mi, water',awdb&np.isfinite(PR)&np.isfinite(FP)&(near[k]<5),PR,FP,1)):print('  AREA LEAN',lab,'stations',len(set(k[q])),'n',q.sum(),res(y[q],x[q],(x*lw[k])[q],wk[q],bb))
