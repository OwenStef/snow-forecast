import numpy as np
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold,cross_val_predict
from sklearn.ensemble import HistGradientBoostingClassifier
z=np.load('phase.npz'); g={k:z[k] for k in z.files}; dP,dW,dS,TA,M,MD,MF,ME,MT,el,la,lo,SD=[g[k] for k in('dP','dW','dS','TA','M','MD','MF','ME','MT','el','la','lo','SD')]
n,ND=dP.shape; km=np.hypot((la[:,None]-la)*111.2,(lo[:,None]-lo)*111.2*np.cos(np.radians(la))[:,None]); np.fill_diagonal(km,1e9)
dz=(el-ME)/1000
def wetb(t,td):
    es=lambda t:6.1078*np.exp(17.08*t/(234.2+t)); td=np.minimum(td,t); e=es(td); p=1013*(1-2.2557e-5*el[:,None])**5.256; w=t-(t-td)*.35
    for _ in range(5): w=w-(es(w)-.00066*p*(t-w)-e)/(es(w)*17.08*234.2/(234.2+w)**2+.00066*p)
    return w
def base(l): return M-l*dz[:,None]
def corr(l,maxkm,k,z0=300,c0=5,hide=0):
    B=TA-(MT-l*dz[:,None]); B=np.clip(B,-10,10); out=np.full((n,ND),np.nan); near=np.full(n,np.nan)
    for i in range(n):
        d=np.where(km[i]>=hide,km[i],1e9); j=np.argsort(d)[:k]; j=j[d[j]<maxkm]
        if not len(j): continue
        w=1/((km[i,j]+c0)*(1+abs(el[j]-el[i])/z0)); ok=~np.isnan(B[j]); s=(w[:,None]*ok).sum(0); out[i]=np.where(s>0,(np.nan_to_num(B[j])*w[:,None]).sum(0)/np.maximum(s,1e-9),np.nan); near[i]=km[i,j].min()
    return out,near
mon=np.array([(9+int(d/30.44))%12+1 for d in range(ND)]); day=np.arange(ND); cold=((day>=14)&(day<190))|((day>=379)&(day<520))
ok=(dP>=10)&(dP<150)&~np.isnan(dS)&cold[None]&~np.isnan(M)&~np.isnan(TA)
pre=np.concatenate([np.full((n,1),np.nan),SD[:,:-1]],1)*2.54
ok&=(pre>=15)&(TA>-6)&(TA<7)
snow=ok&(dS>=.4*dP)&(dW>=.4*dP); rain=ok&(dS<=-.05*dP)
U=(snow|rain)&~(snow&rain); I,D=np.where(U); y=snow[U].astype(int); print('days',ok.sum(),'clear snow',snow.sum(),'clear rain',(rain&U).sum(),'left out',(ok&~U).sum())
gk=GroupKFold(8); grp=(la[I]//.5*1000+lo[I]//.5).astype(int)
def sc(nm,*F,m=None,gb=False):
    X=np.column_stack([f[U] if f.ndim==2 else f[I] for f in F]); q=~np.isnan(X).any(1); 
    if m is not None: q&=m
    c=HistGradientBoostingClassifier(max_iter=150,learning_rate=.06,max_leaf_nodes=12,min_samples_leaf=60) if gb else LogisticRegression(max_iter=500)
    p=cross_val_predict(c,X[q],y[q],groups=grp[q],cv=gk,method='predict_proba')[:,1]; Y=y[q]; w=dP[U][q]
    r=(np.average([((p>.5)==Y)[Y==k].mean() for k in(0,1)]))
    ex=''
    if X.shape[1]==1 and not gb: f=LogisticRegression(max_iter=500).fit(X[q],Y); ex=f' half snow at {-f.intercept_[0]/f.coef_[0,0]:.2f} C, slope {f.coef_[0,0]:.2f}'
    print(f'{nm:44s} n{q.sum()} wrong water {100*np.average(abs(p-Y),weights=w):.1f}%  Brier {np.mean((p-Y)**2):.4f}  balanced right {100*r:.1f}%  rain called snow {100*np.mean((p>.5)[Y==0]):.0f}%{ex}'); return p,q
A=base(6.5)
if __name__=='__main__':
    m=(TA[U]>-50)
    sc('air 6.5',A); sc('air 5',base(5)); sc('own share',MF); sc('station own temp',TA)
    C,nr=corr(6.5,50,4); C0=np.nan_to_num(C); sc('air + half neighbors',A+.5*C0); sc('air + full neighbors',A+C0)
    sc('air, own share',A,MF); 
    lg=lambda x:np.log((x+.03)/(1.03-x)); W=wetb(A,MD-5.2*dz[:,None])
    sc('air, logit share',A,lg(MF)); sc('air, logit share, gap',A,lg(MF),dz); sc('half nb, logit share, gap',A+.5*C0,lg(MF),dz); sc('air, nb, logit share, gap',A,C0,lg(MF),dz); sc('wet bulb, logit share, gap',W,lg(MF),dz)
    sc('boost: air, share, gap',A,MF,dz,gb=True); sc('boost: air, share, gap, nb',A,MF,dz,C0,gb=True); sc('boost: air, share, gap, nb, wetbulb',A,MF,dz,C0,W,gb=True)
    sc('boost: + own temp (cheating)',A,MF,dz,C0,W,TA,gb=True)
    sc('boost: + place, height, month',A,MF,dz,C0,W,la,lo,el,np.broadcast_to(mon,(n,ND)).astype(float),gb=True)
