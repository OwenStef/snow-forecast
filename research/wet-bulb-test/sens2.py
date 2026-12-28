from score import *
import itertools
p=pd.read_csv('points.csv').set_index('id'); MO=[11,12,1,2,3,4]
d,T,R,P=load('sno'); k=d.pr.values<6; k&=np.isin(winter(d.date),(2025,2026)); d,T,R,P=d[k].reset_index(drop=True),T[k],R[k],P[k]; n=len(d)
e=np.repeat(p.elev.loc[d.st].values.astype(float),24); T2=T.reshape(-1,11); W=wb(T2,R.reshape(-1,11),e); Wn=T2-(T2-W)[...,:1]
w3=np.where(np.isfinite(P+T+R),np.maximum(P,0)+1e-4,0)*W1; S=lambda X,c:np.nansum(np.where(w3>0,share(X.reshape(n,24,11),c,2),0)*w3,(1,2))/w3.sum((1,2)); B={'AIR':S(T2,1.5),'WET':S(W,1.),'NBM':S(Wn,1.)}
f=(d.sw/d.pr).values; w=winter(d.date).values; mo=d.date.dt.month.values; tr=d.pr.values; pre=d.pre.values; rows=[]
mp=wavg(np.nansum(P,1),W1)/25.4
C={'protocol':(d.sw>=0)&(f<=1.3)&(tr>=.3),'keep share>1.3 as 1':(d.sw>=0)&(tr>=.3),'>=0.1in':(d.sw>=0)&(f<=1.3)&(tr>=.1),'>=1in':(d.sw>=0)&(f<=1.3)&(tr>=1),'keep melt as 0':(f<=1.3)&(tr>=.3),'keep all days':(tr>=.3),'no snow on ground before':(d.sw>=0)&(tr>=.3)&(pre<=.1),'deep pack (>=5in)':(d.sw>=0)&(tr>=.3)&(pre>=5)}
for nme,m0 in C.items():
    for y in(2025,2026):
        m=np.asarray(m0)&(w==y); g=np.clip(f,0,1); ms=lambda s,m:np.average(abs(s-g)[m],weights=tr[m]); r=dict(n=m.sum(),obs=np.average(g[m],weights=tr[m]))
        for k,s in B.items(): r['miss'+k]=ms(s,m); r['bias'+k]=np.average((s-g)[m],weights=tr[m])
        for k in('WET','NBM'): r['won'+k]=sum(ms(B[k],m&(mo==x))<ms(B['AIR'],m&(mo==x)) for x in MO)
        for k,s in B.items(): r['snowtot'+k]=(mp*s)[m].sum()/d.sw.values[m].sum()
        rows.append(((nme,y),r))
print(pd.DataFrame(dict(rows)).T.round(4).to_string())
