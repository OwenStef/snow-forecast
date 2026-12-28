import sys; sys.path.insert(0,'/tmp/w/py'); from prof import *
W=np.array(json.load(open('/tmp/w/weights.json'))); o=json.load(open('/tmp/w/cmp2.json')); R=load([('dev','/tmp/w/r4/dev')]); a=b=0
for r in R:
    L=r['L']; z=(L['top']+L['bot'])/2/L['H']; X=np.c_[np.ones(len(z)),where(r['p'],z,L['H']),snowi(L)]; e=X@W; e=np.exp(e-e.max(1,keepdims=True)); P=e/e.sum(1,keepdims=True); c=classes(P,L,.07); k=o[str(r['p']['id'])]; a+=len(c); b+=sum(x!=y for x,y in zip(c,k))
print(len(R),'pits',a,'layers',b,'differ')
