import sys,re; sys.path.insert(0,'/tmp/w/py')
from coast import *; import collections as C
def outside():
    P={p['id']:p for p in json.load(open('/tmp/w/coastp.json'))}; R=[]
    for l in open('/tmp/w/ffxout.jsonl'):
        d=json.loads(l); p=P[d['id']]; c=conc(p)
        if not d['z'] or not c: continue
        z=np.array(d['z']);X=np.array(d['X'],float);H=p['hs'];t=max(10,.1*H)
        y=np.array([any(l[0]-t/2<=a*H<=l[0]+t/2 or (l[0]-3<=a*H<=min(l[1],l[0]+15)) for l in c) for a in z]); R.append(dict(id=d['id'],hs=H,r=p['reg'],st=p['cell'],c=c,z=z,X=X,y=y,p=p))
    return R
if __name__=='__main__':
    US=[r for r in load('/tmp/w/ffxR-all.jsonl')+load('/tmp/w/ffxRN-all.jsonl') if r['c'] and r['p']['y']<=2020]; O=outside()
    w=np.array(json.loads(re.search(r'WEIGHTS = (\[.*?\])',open('/home/user/snow-forecast/public/pit/surfaces.mjs').read())[1])); so=lambda s:np.exp(s-s.max())
    print(len(US),len(O)); G=C.OrderedDict(coast=('BC coast','Alaska'),interior=('BC interior','Rockies'),Scan=('Scandinavia',),Alps=('Alps etc',),all=None)
    def show(P,n):
        for g,s in G.items():
            i=[j for j,r in enumerate(O) if s is None or r['r'] in s]; pit([O[j] for j in i],[P[j] for j in i],n+' '+g)
    show([so(r['X']@w) for r in O],'page')
    for k in(1,4):
        P=[None]*len(O)
        for f in range(5):
            m=fitlist(US+[r for r in O if fl(r['st'])!=f]*k,1e-3)
            for i,r in enumerate(O):
                if fl(r['st'])==f: P[i]=m(r)
        show(P,f'with outside x{k}')
    P=[None]*len(O)
    for f in range(5):
        m=fitlist([r for r in O if fl(r['st'])!=f],3e-2)
        for i,r in enumerate(O):
            if fl(r['st'])==f: P[i]=m(r)
    show(P,'outside only')
    any_=[r['y'].any() for r in O]; print('some surface near',np.mean(any_)); print(C.Counter((r['r'],r['y'].any()) for r in O))
