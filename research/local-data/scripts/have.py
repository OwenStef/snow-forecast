import json,csv,collections as C
exec(open('/tmp/w/sel.py').read().split("out=[]")[0]); LD=set(json.load(open('/mnt/project-files/local-data/elsewhere/locked-round2.json'))); F1={p['id'] for p in json.load(open('/tmp/w/efin1.json'))}; run={p['id'] for s in('edev','edev2','r2c','r2s','r2a','r2n','r2i') for p in json.load(open(f'/tmp/w/{s}.json'))}; Q=[]; Y=C.Counter(); U={p['id']:p for p in json.load(open('/tmp/w/fresh0.json'))}
for p in P:
    if not p['t'] or not p.get('pos'): continue
    la,lo=map(float,p['pos'].split()); i=p['id']; s='locked before' if i in LK else 'locked round 2' if i in LD else 'scored once' if i in F1 else 'choosing' if i in run else 'usable, in a final square' if i in U and not U[i]['dev'] else 'usable, in a choosing square' if i in U else 'not usable'
    Q.append((i,p['t'][:10],la,lo,reg(la,lo,p['c']),s)); Y[int(p['t'][:4])]+=1
w=csv.writer(open('/mnt/project-files/local-data/elsewhere/pits-we-have.csv','w')); w.writerow(['pit id','date','latitude','longitude','region','use']); w.writerows(Q)
print(len(Q),sorted(Y.items())); print(C.Counter(q[5] for q in Q)); print(C.Counter(q[4] for q in Q)); print(json.dumps(P[0])[:900])
