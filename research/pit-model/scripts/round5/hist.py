import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *; import time
def hist(r,s):
    d=json.load(open(f"/tmp/w/in/{s}/{r['p']['id']}.json"))['raw']; L=r['L']; H=L['H']; t1=r['q']['t']; n=int((t1-d['t0'])/36e5); 
    ta=np.array([np.nan if v is None else v for v in d['ta'][:n]],float); nd=len(ta)//24; T=np.nanmean(ta[-nd*24:].reshape(nd,24),1); T=np.where(np.isnan(T),0,T)+(d['elev']-r['p']['el'])*.005
    ago=np.arange(nd)[::-1]+.5 # days before the pit
    hs=np.array([ (H-L['top'][L['age']>a]).max() if (L['age']>a).any() else 0 for a in ago]) # height, today's thickness, of the snow already there then
    g=np.where(hs>3,np.maximum(0,-T)/np.maximum(hs,15),0); thaw=np.maximum(T,0)
    G=np.cumsum(g[::-1]); TH=np.cumsum(thaw[::-1]) # since so many days ago
    k=np.minimum(np.maximum(L['age'],0).astype(int),nd-1); gi=np.log1p(G[k]); th=np.log1p(TH[k])
    a=L['top']; own=np.array([c in 'FD' for c in L['g']],float); w=L['bot']-L['top']
    o=np.ones(N); at=lambda dd:hs[np.argmin(abs(ago-dd))]/H; early=hs[min(61,nd-1)]/100 # Dec 1
    pit=[np.log1p(G[-1]),early,early/(H/100),(hs[min(31,nd-1)])/100,T[-60:].mean()/10,np.log1p(thaw[-30:].sum()),T.mean()/10,np.average(own,weights=w+1e-6),np.average(own[a>H*.75],weights=w[a>H*.75]+1e-6) if (a>H*.75).any() else 0,at(30),at(10),np.log(H/100)]
    j=r['j']; z=Z
    return np.c_[gi[j],th[j],gi[j]**2,gi[j]*z,(k/100)[j],np.outer(o,pit),np.outer(z,pit)]
if __name__=='__main__':
    R=[]
    for s in('dev','train2','ext'):
        Q=prep([(s,f'/tmp/w/r7/{s}')])
        for r in Q: r['H']=hist(r,s)
        R+=Q
    import pickle; pickle.dump(R,open('/tmp/w/hist.pkl','wb')); print(len(R))
    import obsfit
    F=[zlib.crc32(r['st'].encode())%5 for r in R]; B0=obsfit.B
    for nm,f in dict(now=B0,hist=lambda r:np.c_[B0(r),r['H']],layer=lambda r:np.c_[B0(r),r['H'][:,:5]]).items():
        obsfit.B=f; T=[]
        for k in range(5): w=obsfit.train([r for r,a in zip(R,F) if a!=k]); T+=[obsfit.score1(w,r) for r,a in zip(R,F) if a==k]
        obsfit.report(T,nm); sys.stdout.flush()
