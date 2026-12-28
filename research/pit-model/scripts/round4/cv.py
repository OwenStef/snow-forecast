# layer types with the observer step refitted, whole stations left out: python cv.py set dir [set dir ...]
import sys; sys.path.insert(0,'/tmp/w/py'); from learn import *; import zlib
def cvrun(R,l2=1e-2,folds=5):
    F=np.array([zlib.crc32(r['st'].encode())%folds for r in R]); M=np.zeros(len(R));O=[None]*len(R)
    for f in range(folds):
        tr=[r for r,a in zip(R,F) if a!=f]; X=X_['both']; G=fit(np.concatenate([X(r) for r in tr]),np.concatenate([r['o'] for r in tr]),8,l2)
        for i,r in enumerate(R):
            if F[i]!=f: continue
            p=prob(G,X(r)); C7=CL.index('C'); raw=r['S'][:,C7]>0; c=raw&(p[:,C7]>=.07); q=p.copy(); q[:,C7]=0; k=q.argmax(1); k[c]=C7; k[(p.argmax(1)==C7)]=C7; O[i]=k; M[i]=np.mean([SM[a][b] for a,b in zip(k,r['o'])])
    return M,O
def rep(s,d):
    R=load([(s,d)]); M,O=cvrun(R); dh=np.array([r['L']['H']-r['p']['hs'] for r in R]); hs=np.array([r['p']['hs'] for r in R]); so=np.array([135<=r['p']['asp']<=247 for r in R]); C7=CL.index('C'); top=[(Z*r['p']['hs']<100) for r in R]
    a=np.array([(r['o'][t]==C7).any() for r,t in zip(R,top)]); b=np.array([(k[t]==C7).any() for k,t in zip(O,top)]); m=np.array([(r['S'][:,C7][t]>0).any() for r,t in zip(R,top)])
    # share of pit crusts with a modeled one within 10 cm or 10%, less chance
    hit_=[];cv=[]
    for r in R:
        H=r['p']['hs']; w=max(.1,10/H); mc=Z[r['S'][:,C7]>0]; pc=[Z[i] for i in range(N) if r['o'][i]==C7 and (i==0 or r['o'][i-1]!=C7)]
        for x in pc: hit_.append(len(mc)>0 and abs(mc-x).min()<=w); cv.append(np.mean([len(mc)>0 and abs(mc-y).min()<=w for y in Z]))
    return dict(id=[r['p']['id'] for r in R],M=M,rel=abs(dh)/hs,txt=f"{d.split('/')[-1]:5s} n{len(R)} types {M.mean():.3f} south {M[so].mean():.3f} | depth miss {np.median(abs(dh)/hs):.3f} mean {np.mean(np.minimum(1,abs(dh)/hs)):.3f} bias {np.median(dh/hs):+.3f} | crust y/n {np.mean(a==b):.3f} raw {np.mean(a==m):.3f} | crusts found {np.mean(hit_):.3f} by chance {np.mean(cv):.3f}")
if __name__=='__main__':
    for i in range(1,len(sys.argv),2): print(rep(sys.argv[i],sys.argv[i+1])['txt'],flush=True)
