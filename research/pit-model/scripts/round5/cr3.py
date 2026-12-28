import sys; sys.path.insert(0,'/tmp/w/py')
from obsfit import *
import pickle; R=pickle.load(open('/tmp/w/hist.pkl','rb')); F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); P=[None]*len(R)
for k in range(5):
    w=train([r for r,a in zip(R,F) if a!=k])
    for i,r in enumerate(R):
        if F[i]==k: s=np.c_[np.ones(N),B(r)]@w; e=np.exp(s[:,:8]-s[:,:8].max(1,keepdims=True)); P[i]=(e/e.sum(1,keepdims=True),np.clip(s[:,8],.7,6),s[:,9])
pickle.dump(P,open('/tmp/w/obscv.pkl','wb'))
def ev(name,f,hard=None,ref=None):
    M=[];HM=[];CY=[];CN=[];so=[];sh=[]
    for r,(e,h,s) in zip(R,P):
        q=e.copy(); q[:,C7]=-1; k=q.argmax(1); on=f(r,e); k[on]=C7; H=r['p']['hs']; m=SM[k,r['o']].mean(); M.append(m); so+= [m] if 135<=r['p']['asp']<=247 else []; ok=~np.isnan(r['hd'])
        h2=h.copy(); 
        if hard: h2[on]=np.maximum(h2[on],hard)
        if ok.sum()>40: HM.append(abs(h2-r['hd'])[ok].mean())
        top=Z*H<100; CY.append((k[top]==C7).any()==(r['o'][top]==C7).any()); CN.append((k[top]==C7).any()); sh.append((k==C7).mean())
    M=np.array(M); d='' if ref is None else ' %+.4f±%.4f'%((M-ref).mean(),1.96*(M-ref).std()/len(M)**.5); print(f'{name:26s} types {M.mean():.3f}{d} south {np.mean(so):.3f} hardness {np.mean(HM):.3f} crust y/n {np.mean(CY):.3f} shown in {np.mean(CN):.2f} share {np.mean(sh):.3f}',flush=True); return M
def runs(on):
    i=0
    while i<N:
        if on[i]:
            k=i
            while k+1<N and on[k+1]: k+=1
            yield i,k; i=k+1
        else: i+=1
def thin(t,K,where='best',mn=0):
    def f(r,e):
        raw=(r['S'][:,C7]>0); on=raw&(e[:,C7]>=t); out=np.zeros(N,bool); g=r['L']['H']/N
        for i,k in runs(raw if 0 else on):
            if (k-i+1)*g<mn: continue
            n=max(1,int(round(K/g))); a=i if where=='top' else i+int(np.argmax(e[i:k+1,C7])); a=min(a,max(i,k+1-n)); out[a:min(k+1,a+n)]=True
        return out
    return f
r0=ev('now',lambda r,e:(r['S'][:,C7]>0)&(e[:,C7]>=.07))
print('observers: share',np.mean([(r['o']==C7).mean() for r in R]),'shown',np.mean([(r['o'][Z*r['p']['hs']<100]==C7).any() for r in R]))
ev('none',lambda r,e:np.zeros(N,bool),None,r0)
for t in(.05,.07,.1):
    for K in(2,4): ev(f'best {K}cm p>{t}',thin(t,K),None,r0); ev(f'top {K}cm p>{t}',thin(t,K,'top'),4,r0)
ev('now, crust hard 4',lambda r,e:(r['S'][:,C7]>0)&(e[:,C7]>=.07),4,r0)
