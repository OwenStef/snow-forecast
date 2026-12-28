import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
P={p['id']:p for p in json.load(open('/tmp/w/dev.json'))}; K='NRXFDSCM'
for d in sys.argv[1:]:
  for name,A in(('north',(315,0,45)),('south+west',(135,180,225,270))):
    M=np.zeros((8,8)); T=np.zeros((4,8)); O4=np.zeros((4,8))
    for f in glob.glob(d+'/*.json'):
        x=json.load(open(f)); p=P[x['id']]
        if p['asp'] not in A or x.get('stopped'): continue
        m=mod(x['prof']['1'],0)
        if not m or m[-1][1]<10: continue
        a,b=grid(obs(p),p['hs']),grid(m,m[-1][1])
        for i,(u,v) in enumerate(zip(a,b)): M[K.index(u),K.index(v)]+=1; T[i//25,K.index(v)]+=1; O4[i//25,K.index(u)]+=1
    M/=M.sum(); print(os.path.basename(d),name); print('      '+'    '.join(K)+'   <- model; rows are the pit, % of snowpack')
    for k,r in zip(K,M): print(k,' '.join(f'{v*100:4.1f}' for v in r),f'  {r.sum()*100:.0f}')
    print('  ',' '.join(f'{v*100:4.0f}' for v in M.sum(0)))
    for i in range(4): print('quarter',i+1,'pit',' '.join(f'{v:3.0f}' for v in O4[i]/O4[i].sum()*100),'| model',' '.join(f'{v:3.0f}' for v in T[i]/T[i].sum()*100))
