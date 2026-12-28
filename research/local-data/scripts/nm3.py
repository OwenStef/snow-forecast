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
AL=np.isin(reg,['Alps','Tatras','Pyrenees']); print(C.Counter(reg)); m0=np.array([np.mean([sim(CL[a],b) for a,b in zip(r['o'],x)]) for r,x in zip(R,page)])
from prof import snowi
def zl(L): return (L['top']+L['bot'])/2/L['H']
def grid2(P,r): return name(P[:],np.array(r['L']['g'])[r['j']],.15)
CV={}
for near in(0,1,4,12,'only'):
    o=[None]*len(R)
    for f in range(5):
        tr=[i for i in range(len(R)) if F[i]!=f and (near!=0 or not AL[i]) and (near!='only' or AL[i])]; w=np.concatenate([np.full(len(R[i]['o'][k]),float(near) if AL[i] and near not in(0,'only') else 1.) for i in tr])
        G=fit(np.concatenate([X[i][k] for i in tr]),np.concatenate([R[i]['o'][k] for i in tr]),8,1e-2,w)
        for i in range(len(R)):
            if F[i]==f and AL[i]: o[i]=prob(G,X[i])
    a=np.array([np.mean([sim(CL[x],b) for x,b in zip(r['o'],name(p,ow,.15))]) if p is not None else np.nan for r,p,ow in zip(R,o,own)]); CV[near]=a
    print(near,' '.join('%s %.3f vs page %+.3f+-%.3f'%(g,a[reg==g].mean(),(a-m0)[reg==g].mean(),(a-m0)[reg==g].std()/(reg==g).sum()**.5) for g in('Alps','Tatras','Pyrenees')),flush=True)
