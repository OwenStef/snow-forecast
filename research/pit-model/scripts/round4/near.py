import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
import random,math,datetime as dt
R=load('/tmp/w/ffxH-all.jsonl'); A=[r for r in R if r['p']['y']<=2020]; m=fitlist(A,1e-3); pool={p['id']:p for n in('wlearn2','wcheck') for p in json.load(open(f'/tmp/w/{n}.json'))}
B=[r for r in R if r['p']['y']>2020]
from collections import defaultdict
G=defaultdict(list)
for r in R:
    p=pool[r['id']]; r['d']=dt.date.fromisoformat(p['t'][:10]).toordinal(); r['q']=p; G[r['d']].append(r)
rnd=random.Random(1); ours=[];his=[]
km=lambda a,b: math.hypot((a['lat']-b['lat'])*111.2,(a['lon']-b['lon'])*85)
for r in B:
    c=[x for d in range(-3,4) for x in G.get(r['d']+d,[]) if x['id']!=r['id'] and .1<km(x['q'],r['q'])<5 and abs(x['q']['el']-r['q']['el'])<200 and min(abs(x['asp']-r['asp']),360-abs(x['asp']-r['asp']))<=45]
    if c: x=rnd.choice(c); ours.append(r); r['nb']=[l[0]/x['hs'] for l in x['c']]
print(len(ours)); rep(ours,m,'model'); rep(ours,FIX,'fixed')
def one(r,H,n): return r['nb'][:n]
import wk
wk.choose=lambda z,s,H,n:s[:n]; wk.rep(ours,lambda r:r['nb'],'nearby pit')
print(np.mean([len(r['nb']) for r in ours]))
