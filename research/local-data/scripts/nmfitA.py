import re,sys,os; os.environ['OMP_NUM_THREADS']='1'
src=open('refit3.py').read().replace("('edev','edev2')]; R=[]","('edev','edev2','edev3','r2i','n3')]; R=[]").replace("('eo/v4','eo/v4b')"," SETS").replace("f='/tmp/w/ein/edev/%s.json'%r['p']['id']; f=f if os.path.exists(f) else f.replace('edev','edev2')","f=next(g for s in EIN for g in ['/tmp/w/ein/%s/%s.json'%(s,r['p']['id'])] if os.path.exists(g))")
SETS=['eo/v4','eo/v4b','eo/r2c','eo/r2s','eo/r2a','eo/r2n','eo/r2i','eo/n3']; EIN=['edev','edev2','r2c','r2s','r2a','r2n','r2i','n3']; sys.argv=['x']
exec(src[:src.index("from multiprocessing")]); NA=np.array([g in('BC coast','BC interior','Rockies') for g in reg]); k=slice(None,None,5)
CD={r['id']:r for f in('c1','c2','n1') for r in json.load(open(f+'.json'))}; page=[grid(CD[r['p']['id']]['L'],CD[r['p']['id']]['H']) if r['p']['id'] in CD else g for r,g in zip(R,page)]; rep('page now',page); W=[where2(r,Z,'climate') for r in R]; X=[np.concatenate([w,r['S']],1) for w,r in zip(W,R)]; own=[np.array(r['L']['g'])[r['j']] for r in R]
def name(P,o,t=.12): q=P.copy(); q[:,6]=np.where(o=='C',np.where(P[:,6]>=t,9,-1),-1); return [CL[c] for c in q.argmax(1)]
def hedge(P,o,t=.12): # the class with the best expected match
    q=P@SM; q[:,6]=np.where((o=='C')&(P[:,6]>=t),9,-1); return [CL[c] for c in q.argmax(1)]
def cv(X,l2,near=1):
    o=[None]*len(R)
    for part in(0,1):
        for f in range(5):
            tr=[i for i in range(len(R)) if F[i]!=f]; te=[i for i in range(len(R)) if F[i]==f and NA[i]==part]
            w=np.concatenate([np.full(len(R[i]['o'][k]),near if NA[i]==part else 1.) for i in tr]); G=fit(np.concatenate([X[i][k] for i in tr]),np.concatenate([R[i]['o'][k] for i in tr]),8,l2,w)
            for i in te: o[i]=prob(G,X[i])
        if near==1 and part==0 and False: break
    return o

IN=np.isin(reg,['Alps','Tatras']); w=np.concatenate([np.full(len(R[i]['o'][k]),12. if IN[i] else 1.) for i in range(len(R))]); G=fit(np.concatenate([X[i][k] for i in range(len(R))]),np.concatenate([r['o'][k] for r in R]),8,1e-2,w); np.savez('fitAlps.npz',mu=G[0],sd=G[1],B=G[2]); print(G[0].shape,G[1].shape,G[2].shape,CL)
