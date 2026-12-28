import json,sys; sys.path.insert(0,'/tmp/w/py'); from score import *
P={p['id']:p for p in json.load(open(f'/tmp/w/{sys.argv[1]}.json'))}; K='NRXFDSCM'
Q=np.zeros((4,2,8)); X=np.zeros((8,8)); hd=[[],[]]
for f in glob.glob(sys.argv[2]+'/*.json'):
    r=json.load(open(f)); p=P[r['id']]; M=mod(r['prof']['1'],0)
    if not M: continue
    a=grid(obs(p),p['hs']); b=grid(M,M[-1][1])
    for i,(x,y) in enumerate(zip(a,b)): Q[i//25,0,K.index(x)]+=1; Q[i//25,1,K.index(y)]+=1; X[K.index(x),K.index(y)]+=1
np.set_printoptions(precision=2,suppress=True); print('share by quarter from top, obs then model',K)
for q in Q: print(q[0]/q[0].sum(),'|',q[1]/q[1].sum())
print('rows obs, cols model (row share)'); 
for i,k in enumerate(K): print(k,X[i]/max(1,X[i].sum()),int(X[i].sum()))
