# the same picks judged more strictly, and what a recent real pit nearby would add
import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *; import score
A,B=build('wlearn'),build('wcheck'); m=fitlist(A,1e-2); D=lambda r:dt.date.fromisoformat(r['p']['t'][:10]).toordinal()
def h2(R,f,name,lo,fr,n=2):
    h=[];c=[]
    for r in R:
        H=r['p']['hs']; t=max(lo,fr*H); W=f(r)[:n]; z=np.linspace(8,H,200)
        for x in r['c']: h.append(any(x[0]-t<=w*H<=x[1]+t if x[1]-x[0]<t else x[0]-t<=w*H<=x[0]+t for w in W)); c.append(np.mean([any(abs(w*H-a)<=t for w in W) for a in z]))
    print(f'  {name:32s} found {np.mean(h):.3f} covered {np.mean(c):.3f} gain {np.mean(h)-np.mean(c):+.3f} n{len(h)}',flush=True)
km=lambda a,b:math.hypot((a['lat']-b['lat'])*111.2,(a['lon']-b['lon'])*85)
import math
ALL=[r for r in B]; near={}
for r in B:
    q=[(km(r['p'],s['p'])+3*(D(r)-D(s)),s) for s in ALL if s is not r and 1<=D(r)-D(s)<=14 and s['p']['y']==r['p']['y'] and km(r['p'],s['p'])<=30]
    if q: near[id(r)]=[s for _,s in sorted(q,key=lambda a:a[0])[:5]]
N=[r for r in B if id(r) in near]; print(len(N),'of',len(B),'have a pit in the 14 days before within 30 km')
def dated(r): # days on which the neighbors' weak layers were buried, as a chance for each of this pit's surfaces
    s=np.zeros(len(r['z']))
    for q in near[id(r)]:
        for l in q['c']:
            j=int(np.argmin(np.abs(q['z']*q['p']['hs']-l[0]))); day=q['k'][j]; s+=np.exp(-np.abs(np.array(r['k'])-day)/3.)/len(near[id(r)])
    return s
for r in B: r['k']=np.round(D(r)-np.expm1(r['X'][:,19])).astype(int) # the calendar day it was buried
for lo,fr in((10,.1),(5,.05)):
  for n in(1,2):
    print('within',lo,'cm or',fr,', picks',n); h2(N,lambda r:(.5,.8),'fixed',lo,fr,n); h2(N,lambda r:choose(r['z'],r['X'][:,0],r['p']['hs']),'dry spells',lo,fr,n); h2(N,lambda r:choose(r['z'],m(r),r['p']['hs']),'learned',lo,fr,n)
    h2(N,lambda r:[l[0]/q['p']['hs'] for q in near[id(r)][:1] for l in q['c']]+[.5,.8],'nearest pit, same share of depth',lo,fr,n); h2(N,lambda r:choose(r['z'],dated(r)+.3*m(r),r['p']['hs']),'pits nearby by date + learned',lo,fr,n); h2(N,lambda r:choose(r['z'],dated(r)+1.5*m(r),r['p']['hs']),'  learned counts more',lo,fr,n)
