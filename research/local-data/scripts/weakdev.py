import json,sys,numpy as np; sys.path.insert(0,'/mnt/project-files/pit-model/scripts'); from score import conc
P={p['id']:p for p in json.load(open('n3.json'))}
A={r['id']:r for r in json.load(open('n1.json'))}; B=json.load(open('n2.json'))
for g in('Alps','Tatras','Pyrenees','Scandinavia'):
    W=[]
    for r in B:
        p=P[r['id']]; c=conc(p)
        if p['reg']!=g or not c: continue
        k=p['hs']/r['H']; tol=max(10,.1*p['hs']); h=lambda a:any(a+tol>=l[0] and a-tol<=l[1] for l in c); f=lambda w:bool(w) and h(w[0]*k)
        W.append([f(r['W0']),f(A[r['id']]['W']),f(r['W'])]+[h(x/100*p['hs']) for x in range(20,65,5)])
    print(g,len(W),'plain/now/new %.2f %.2f %.2f'%tuple(np.mean(W,0)[:3]),'fixed 20..60',np.mean(W,0)[3:].round(2))
