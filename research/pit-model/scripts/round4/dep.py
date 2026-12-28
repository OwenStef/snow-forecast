import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
s=sys.argv[1]; P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
D={}
for d in sys.argv[2:]:
    for f in glob.glob(d+'/*.json'):
        x=json.load(open(f)); q=x['prof'].get('1')
        if x.get('stopped') or not q or not len(q['h']): continue
        D.setdefault(x['id'],{})[d]=q['h'][-1]
I=[i for i in D if len(D[i])==len(sys.argv)-2]; hs=np.array([P[i]['hs'] for i in I]); print(len(I))
co=np.array([P[i]['r'] in('WA','OR','CA') for i in I])
for d in sys.argv[2:]:
    H=np.array([D[i][d] for i in I]); o=[]
    for k in(1,1.05,1.1,1.15,1.2,1.25): e=H*k/hs-1; o.append(f'{k}: {np.median(abs(e)):.3f}/{np.minimum(1,abs(e)).mean():.3f}/{np.median(e):+.2f}')
    l=np.log(np.maximum(H,5)/hs); print(d.split('/')[-1],' '.join(o),f'| log spread {l.std():.3f} {np.percentile(l,75)-np.percentile(l,25):.3f} r {np.corrcoef(H,hs)[0,1]:.3f}')
