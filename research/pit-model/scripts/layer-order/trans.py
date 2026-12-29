import sys;sys.path.insert(0,'/tmp/w/py')
from order import *; import numpy as np
no={p['id'] for s in('tv','wlock') for p in json.load(open(f'/tmp/w/{s}.json'))}|set(json.load(open('/mnt/project-files/pit-model/locked-round3.json'))['pits'])
seen={};
for s in('tw','ext','more','pool','dev','train2'):
    for p in json.load(open(f'/tmp/w/{s}.json')):
        if p['id'] not in no and len(p['L'])>=5: seen[p['id']]=p
C='NRXFDSCM';A=np.zeros((8,8));M=np.zeros(8);n=0
for p in seen.values():
    if p['y']>2020: continue
    L=mg(obs(p));n+=1
    for i in range(len(L)-1): A[C.index(L[i][2]),C.index(L[i+1][2])]+=1
    for l in L: M[C.index(l[2])]+=1
print(n,'pits');np.set_printoptions(linewidth=150,suppress=True)
T=(A+1)/(A+1).sum(1,keepdims=True);print(C);print((100*T).round(1)); json.dump(np.log(T).round(2).tolist(),open('/tmp/w/trans.json','w'));print(json.dumps(np.log(T).round(1).tolist()))
