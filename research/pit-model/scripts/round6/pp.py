import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
def any_(p,W): return any(hit(x,[(0,z*p['hs'],z*p['hs'],0) for z in W],1,p['hs']) for x in conc(p))
s,base=sys.argv[1:3]; P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
def get(f): return {o['id']:o['1']['z'] for o in json.load(open(f)) if '1' in o and conc(P[o['id']])}
B=get(base); co={'WA','OR','CA'}
for f in [base]+sys.argv[3:]:
    Z=get(f); I=[i for i in B if i in Z]; r=np.array([[any_(P[i],Z[i][:1]),any_(P[i],Z[i]),any_(P[i],B[i][:1])] for i in I],float); d=r[:,0]-r[:,2]
    c=np.array([P[i]['r'] in co for i in I]); so=np.array([135<=P[i]['asp']<=247 for i in I]); lay=np.mean([hit(x,[(0,Z[i][0]*P[i]['hs'],Z[i][0]*P[i]['hs'],0)],1,P[i]['hs']) if Z[i] else 0 for i in I for x in conc(P[i])])
    print(f.split('/')[-1],len(I),'first %.3f three %.3f per layer %.3f vs base %+.3f±%.3f coast %.3f south %.3f'%(r[:,0].mean(),r[:,1].mean(),lay,d.mean(),1.96*d.std()/len(d)**.5,r[c,0].mean(),r[so,0].mean()))
