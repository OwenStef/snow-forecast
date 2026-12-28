# tuning pits by aspect: which slope of the model fits best, and how melted it is
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
P={p['id']:p for p in json.load(open('/tmp/w/dev.json'))}
for d in sys.argv[1:]:
    T=C.defaultdict(list)
    for f in glob.glob(d+'/*.json'):
        x=json.load(open(f)); p=P[x['id']]
        if x.get('stopped') or '1' not in x['prof']: continue
        g='N' if p['asp'] in(315,0,45) else 'E' if p['asp']==90 else 'SW' ; O=obs(p); G=grid(O,p['hs'])
        r=[]
        for q in '012':
            m=mod(x['prof'][q],0) if q in x['prof'] else []; r.append(agree(O,p['hs'],m,m[-1][1]) if m and m[-1][1]>=10 else 0)
        m=mod(x['prof']['1'],0); g2=grid(m,m[-1][1]) if m else []
        T[g].append(r+[np.mean([a in 'MC' for a in G]),np.mean([a in 'MC' for a in g2]) if g2 else np.nan,(m[-1][1] if m else 0)/p['hs']-1])
    print(os.path.basename(d),' '.join(f"{g}(n{len(v)}) flat {a[0]:.3f} own {a[1]:.3f} opp {a[2]:.3f} melt pit {a[3]:.2f} model {a[4]:.2f} depth {a[5]:+.2f} |" for g,v in sorted(T.items()) for a in [np.nanmean(v,0)]))
