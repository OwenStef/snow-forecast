# how well one real pit predicts another: the ceiling (near in space and time) and the simple guess (other winter)
import json,sys,random; sys.path.insert(0,'/tmp/w/py'); from score import *
import math,datetime as dt
A=json.load(open('/tmp/w/good.json')); 
for p in A: p['d']=dt.date.fromisoformat(p['t'][:10]).toordinal(); p['O']=obs(p)
def km(a,b): return math.hypot((a['lat']-b['lat'])*111.2,(a['lon']-b['lon'])*85)
def dasp(a,b): x=abs(a['asp']-b['asp'])%360; return min(x,360-x)
def owk(q): # weak layers another pit lists
    c=conc(q); return [(0,l[0],l[1],l[2]) for l in c]
def compare(name,pairs):
    T=C.defaultdict(list)
    for a,b in pairs:
        T['ag'].append(agree(a['O'],a['hs'],b['O'],b['hs'])); T['dh'].append(abs(a['hs']-b['hs'])); T['rel'].append(abs(a['hs']-b['hs'])/a['hs']); k=a['hs']/b['hs']; W=owk(b)
        for c in conc(a):
            if W: T['hit'].append(hit(c,W,k,a['hs'])); T['cov'].append(cover(W,k,a['hs'])); T['n'].append(len(W))
        x,y=feats(a['O'],a['hs']),feats(b['O'],b['hs']); T['cr'].append(x['crust']==y['crust']); T['ba'].append(x['base']==y['base'])
    print(f"{name:34s} n{len(pairs)} match {np.mean(T['ag']):.3f} | depth miss {np.median(T['dh']):.0f} rel {np.median(T['rel']):.2f} | weak hit {np.mean(T['hit']):.2f} chance {np.mean(T['cov']):.2f} n{len(T['hit'])} listed {np.mean(T['n']):.1f} | crust {np.mean(T['cr']):.2f} base {np.mean(T['ba']):.2f}")
if __name__=='__main__':
    for s in sys.argv[1:] or ['dev']:
        P=[p for p in json.load(open(f'/tmp/w/{s}.json'))]; ID={p['id']:p for p in A}; P=[ID[p['id']] for p in P]; rnd=random.Random(1); near=[];nopp=[];other=[];oth2=[]
        for p in P:
            q=[x for x in A if x['id']!=p['id'] and abs(x['d']-p['d'])<=3 and x['y']==p['y'] and km(x,p)<5 and abs(x['el']-p['el'])<200]
            # a class digging at one hole would count one pit twice: ask for 100 m apart
            q=[x for x in q if km(x,p)>.1]
            s0=[x for x in q if dasp(x,p)<=45]; o0=[x for x in q if dasp(x,p)>=135]
            if s0: near.append((p,rnd.choice(s0)))
            if o0: nopp.append((p,rnd.choice(o0)))
            z=[x for x in A if x['y']!=p['y'] and x['r']==p['r'] and x['m']==p['m'] and dasp(x,p)<=45 and abs(x['el']-p['el'])<300]
            if z: other.append((p,rnd.choice(z)))
        print(s); compare('near, same aspect (ceiling)',near); compare('near, opposite aspect',nopp); compare('other winter (simple guess)',other)
