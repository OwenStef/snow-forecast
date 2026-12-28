import sys,json,os,zlib,collections as C,numpy as np; sys.path.insert(0,'/mnt/project-files/pit-model/scripts')
from score import obs,conc,hit,cover,agree,feats
P={p['id']:p for s in sys.argv[2].split(',') for p in json.load(open(f'/tmp/w/{s}.json'))}; D={f[:-5]:json.load(open(f'{sys.argv[1]}/{f}')) for f in os.listdir(sys.argv[1]) if f.endswith('.json')}
def row(n,ids):
    R=[D[i] for i in ids]; q=[P[i] for i in ids]; hs=np.array([p['hs'] for p in q]); H=np.array([r['H'] for r in R]); e=abs(H-hs)/hs; m=[];w=[]; cr=[];ba=[]
    for r,p in zip(R,q):
        if r['L']: m.append(agree(obs(p),p['hs'],r['L'],r['H'])); a,b=feats(obs(p),p['hs']),feats(r['L'],r['H']); cr.append(a['crust']==b['crust']); ba.append(a['base']==b['base'])
        k=p['hs']/max(r['H'],1); T=[(0,x,x) for x in r['W']]; Z=lambda *z:[(0,x*p['hs'],x*p['hs']) for x in z]
        for c in conc(p): w.append([float(hit(c,T[:1],k,p['hs'])),float(hit(c,Z(.6),1,p['hs'])),float(hit(c,T,k,p['hs'])),float(hit(c,Z(.25,.5,.75),1,p['hs'])),cover(T,k,p['hs']) if T else 0,cover(Z(.25,.5,.75),1,p['hs'])])
    w=np.array(w).reshape(-1,6); f=100*w.mean(0) if len(w) else [np.nan]*6
    print(f"{n:22s} n{len(R):4d} | depth {100*np.median(e):3.0f}% lean {100*np.median((H-hs)/hs):+4.0f}% | types {np.mean(m):.2f} crust {np.mean(cr):.2f} base {np.mean(ba):.2f} | weak n{len(w):3d}: first {f[0]:3.0f}% (60% depth {f[1]:3.0f}%)  three {f[2]:3.0f}% (25/50/75 {f[3]:3.0f}%) cover {f[4]:.0f}/{f[5]:.0f}")
ok=[i for i in D if i in P and not D[i]['stopped']]; print('stopped early',len(D)-len(ok)); row('all',ok)
for g,_ in C.Counter(P[i]['reg'] for i in ok).most_common(): row(g,[i for i in ok if P[i]['reg']==g])
ca=[i for i in ok if P[i]['reg'] in('BC interior','BC coast','Rockies')]; print(); row('W Canada, 4 models',[i for i in ca if D[i]['src'][0]=='models']); row('W Canada, 1 model',[i for i in ca if D[i]['src'][0]!='models']); row('Alaska with station',[i for i in ok if P[i]['reg']=='Alaska' and D[i]['src'][1]])
