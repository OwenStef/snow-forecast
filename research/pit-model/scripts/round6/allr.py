import sys;sys.path.insert(0,'/tmp/w/py')
from str_ import *
B=[];ids=set()
for s in 'tw tv wlock ext'.split():
    import shutil;W={o['id']:o for o in json.load(open(f'/tmp/w/cx-{s}.json'))}
    for r in get(s):
        if r['p']['id'] in ids: continue
        ids.add(r['p']['id']);r['W']=np.array([a['wx'] for a in W[r['p']['id']]['c']]);r['set']=s;B.append(r)
now=[r['s']+.3*r['X'][:,0]-.18*r['X'][:,1] for r in B]
k=np.array([zlib.crc32(r['st'].encode())%5 for r in B]);yr=np.array([r['p']['y'] for r in B]);late=yr>=2021
print(len(B),'pits',late.sum(),'2021 on')
def rot(F,use):
    S=[None]*len(B)
    for f in range(5):
        for L in(0,1):
            te=(k==f)&(late==L);w=F([r for r,a in zip(B,(k!=f)&(late!=L)) if a])
            for i in np.where(te)[0]:S[i]=use(B[i],w)
    return S
d=lambda S,n=1:first(B,S,n);n1,n3=d(now),d(now,3);res={}
def show(nm,S):
    a,b=d(S),d(S,3);res[nm]=a;e=a-n1;so=np.array([r['p']['asp'] in(135,180,225) for r in B]);print(f'{nm:34s} first {n1.mean():.3f}->{a.mean():.3f} {e.mean():+.3f}±{1.96*e.std()/len(e)**.5:.3f} three {n3.mean():.3f}->{b.mean():.3f} sunny {n1[so].mean():.3f}->{a[so].mean():.3f}',flush=True)
def lin(c,l): return (lambda R:fit(R,c,l)),(lambda r,w:np.c_[r['s'],r['X'][:,c]]@w)
F=[r['s']-r['X'][:,12] for r in B]; show('weather + ln(grain/slab density)',F)
b=d(F)
for nm,m in dict(tw=lambda r:r['set']=='tw',tv=lambda r:r['set']=='tv',wlock=lambda r:r['set']=='wlock',ext=lambda r:r['set']=='ext',CO=lambda r:r['p']['r']=='CO',coastwest=lambda r:r['p']['r'] in('CA','WA','OR','NV'),MT=lambda r:r['p']['r']=='MT',WYID=lambda r:r['p']['r'] in('WY','ID'),UT=lambda r:r['p']['r']=='UT',spring=lambda r:r['p']['m'] in(3,4),winter=lambda r:r['p']['m'] in(11,12,1,2)).items():
    q=np.array([m(r) for r in B]);print(f'  {nm:9s} {q.sum():5d} {n1[q].mean():.3f}->{b[q].mean():.3f}')
