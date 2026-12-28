from field import *
import pickle
S=snt()
def byd(DD,a=A):
    r={}
    for d in DD:
        s=swe2(d,*a)
        for i,v in d['ob']: r[(d['id'],d['y'],i)]=(np.log((v+20)/(s[min(i,ND-1)]+20)),s[min(i,ND-1)],v)
    return r
c,s=byd(D),byd(S); K=list(LL)
# station gaps by winter and month, matched to the survey's nearest date
st={}
for (k,y,i),(g,_,_) in s.items(): st.setdefault((y,i>135),{})[k]=g
def run(L=30,Z=600,tau=1,prior=.06,hide=0,near=6,ys=(2020,2021),full=False,cap=.7):
    e0=[];e1=[];w0=[]
    for (k,y,i),(g,m,v) in c.items():
        if y not in ys: continue
        q=st[(y,i>135)]; ids=list(q); a,b,h=LL[k]; X=np.array([LL[j] for j in ids]); G=np.array([q[j] for j in ids]); km=np.hypot((X[:,0]-a)*111.2,(X[:,1]-b)*111.2*np.cos(np.radians(a))); km[km<hide]=1e9; o=np.argsort(km+abs(X[:,2]-h)/20)[:near]; w=np.exp(-km[o]/L-abs(X[o,2]-h)/Z); f=np.clip(((w*G[o]).sum()+tau*prior)/(w.sum()+tau),-cap,cap)
        p=(m+20)*np.exp(f)-20; e0.append((m-v)/v); e1.append((p-v)/v)
    f=lambda e:(round(100*np.median(np.abs(e)),1),round(100*np.mean(np.minimum(1,np.abs(e))),1),round(100*np.mean(np.abs(e)<1/3)),round(100*np.median(e)))
    return (f(e0),f(e1)) if not full else (np.array(e0),np.array(e1))
if __name__=='__main__':
    print('no stations / with this winter\'s stations: (miss, capped mean, within a third, lean)')
    for kw in({},dict(L=15),dict(L=60),dict(L=120),dict(Z=200),dict(Z=300),dict(Z=2000),dict(tau=.3),dict(tau=.1),dict(tau=2),dict(near=3),dict(near=12),dict(prior=.1),dict(prior=0),dict(L=60,Z=300,tau=.3),dict(L=60,tau=.3),dict(L=60,near=12,tau=.3),dict(hide=10),dict(hide=25),dict(hide=50),dict(L=60,tau=.3,hide=25)):
        print(kw,run(ys=(2020,),**kw),run(ys=(2021,),**kw)[1])
