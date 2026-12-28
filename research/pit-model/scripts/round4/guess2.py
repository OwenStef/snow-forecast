# a guess with no weather at all: always name the same two depths (shares of snow depth), learned on the tuning pits
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
import itertools
def runs(s,d):
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}; r=[]
    for f in glob.glob(d+'/*.json'):
        x=json.load(open(f)); p=P[x['id']]
        if x.get('stopped') or '1' not in x['prof']: continue
        M=mod(x['prof']['1'],0)
        if M and M[-1][1]>=10: r.append((p,weak(M),p['hs']/M[-1][1]))
    return r
def rate(R,a,b,sc=1):
    h=[];c=[]
    for p,W,k in R:
        H=p['hs']; t=sc*np.mean([(w[2]-w[1])*k for w in W]) if W else 0; G=[(0,max(8,z*H-t/2),max(8,z*H-t/2)+t,'F') for z in (a,b)][:len(W)]
        for x in conc(p): h.append(hit(x,G,1,H)); c.append(cover(G,1,H))
    return np.mean(h),np.mean(c),len(h)
# learned on all 200 tuning pits' weak layers, with the model's list lengths from the 100 it was run on
R=runs('dev','/tmp/w/r3/e_base'); Z=np.arange(.1,1,.1)
def model(R): return [np.mean([f(c,W,k,p['hs']) for p,W,k in R for c in conc(p)]) for f in (lambda c,W,k,H:hit(c,W,k,H),lambda c,W,k,H:cover(W,k,H))]
print('model on tuning: found, covered',model(R))
# the guess's bands are thinned until they cover as much of the snowpack as the model's do, so that neither wins by naming more
for sc in (0,.25,.5,.75,1):
    b=max(itertools.combinations(Z,2),key=lambda z:rate(R,*z,sc)[0]-rate(R,*z,sc)[1]); r=rate(R,*b,sc); print(sc,[round(float(x),1) for x in b],[round(float(x),3) for x in r[:2]])
if len(sys.argv)>1:
    T=runs('fresh',sys.argv[1]); print('model on test',model(T))
    for sc in (0,.25,.5,.75,1):
        b=max(itertools.combinations(Z,2),key=lambda z:rate(R,*z,sc)[0]-rate(R,*z,sc)[1]); print('guess on test',sc,[round(float(x),1) for x in b],[round(float(x),3) for x in rate(T,*b,sc)[:2]])
