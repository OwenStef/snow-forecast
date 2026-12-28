# can the class be read better from the model's own sphericity, grain size and density? tuning pits, 5-fold by station
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
P={p['id']:p for p in json.load(open('/tmp/w/dev.json'))}; R=[]
for f in glob.glob(sys.argv[1]+'/*.json'):
    x=json.load(open(f)); p=P[x['id']]; q=x['prof']['1']
    if x.get('stopped') or len(q['h'])<2: continue
    h=q['h']; H=h[-1]; j=np.searchsorted(h,H*(1-(np.arange(100)+.5)/100)); j=np.minimum(j,len(h)-1)
    R.append((p,grid(obs(p),p['hs']),[sg(q['g'][i]) for i in j],np.array(q['sp'])[j],np.array(q['gs'])[j],np.array(q['rho'])[j],np.abs(np.array(q['hard']))[j],np.array(q['age'])[j]))
o=np.concatenate([r[1] for r in R]); m=np.concatenate([r[2] for r in R]); sp,gs,rho,hd,age=[np.concatenate([r[k] for r in R]) for k in range(3,8)]
F=m=='F'; print('sp quantiles in modeled facets',np.percentile(sp[F],[5,25,50,75,95]))
for nm,v,B in(('sp',sp,[0,.01,.1,.2,.3,.5,.7,1.01]),('gs',gs,[0,.5,.7,.9,1.1,1.4,2,9]),('rho',rho,[0,100,150,200,250,300,350,900]),('age',age,[0,5,10,20,40,60,300])):
    for a,b in zip(B,B[1:]):
        k=F&(v>=a)&(v<b)
        if k.sum()>100: print(nm,a,b,k.sum(),{c:round(float(np.mean(o[k]==c))*100) for c in 'NRXFDSCM'})
