import sys; sys.path.insert(0,'/tmp/w/py'); from prof import *
W=np.array(json.load(open('/tmp/w/weights.json'))); R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')])
for rule in ('off','M kept','M kept if at 0C'):
    a=[];sh=[]
    for r in R:
        L=r['L']; z=(L['top']+L['bot'])/2/L['H']; X=np.c_[np.ones(len(z)),where(r['p'],z,L['H']),snowi(L)]; e=X@W; e=np.exp(e-e.max(1,keepdims=True)); P=e/e.sum(1,keepdims=True); c=list(classes(P,L,.07))
        if rule!='off': c=['M' if g=='M' and (rule=='M kept' or t>-.2) else k for g,k,t in zip(L['g'],c,L['T'])]
        g=grid(lst(L,c),L['H']); a.append(np.mean([sim(CL[u],v) for u,v in zip(r['o'],g)])); sh.append(np.mean([v=='M' for v in g]))
    print(rule,round(float(np.mean(a)),4),'M share',round(float(np.mean(sh)),3))
