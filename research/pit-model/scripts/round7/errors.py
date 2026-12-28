import sys; sys.path.insert(0,'/tmp/w/py'); from obsfit import *
import datetime as dt,math
EL={s['stationTriplet']:s['elevation']*.3048 for s in json.load(open('/tmp/w/stn.json'))}
st=lambda H:1+(min(1.35,max(1,math.exp(.066-.3*math.log(max(H,5)/100))))-1)*min(1,max(0,(H-10)/20))
R=[];ids=set()
for s,f in(('tv','g-tv'),('wlock','g-wlock'),('ext','g-ext')):
    O={o['id']:o for o in json.load(open(f'/tmp/w/{f}.json')) if '1' in o}
    for p in json.load(open(f'/tmp/w/{s}.json')):
        if p['id'] in ids or p['id'] not in O: continue
        ids.add(p['id']);q=O[p['id']]['1'];H=p['hs'];h=q['H']*st(q['H']);o=grid(obs(p),H);full=len(p['L'])>=5 and 15<=p['sl']<=45;top=Z*H<100
        z=q['z']; c=conc(p); hi=lambda W:max([hit(x,[(0,w*H,w*H,0)],1,H) for x in c for w in W] or [0])
        R.append(dict(id=p['id'],p=p,km=p['st'][0][0],de=abs(EL.get(p['st'][0][1],np.nan)-p['el']),n10=sum(a<10 for a,_ in p['st']),err=(h-H)/H,types=np.mean([sim(a,b) for a,b in zip(q['k'],o)]) if full else np.nan,first=hi(z[:1]) if c else np.nan,three=hi(z) if c else np.nan,g60=hi([.6]) if c else np.nan,hs=H,asp=p['asp'],m=p['m'],r=p['r'],nl=len(p['L']),nc=len(c)))
A={k:np.array([r[k] for r in R]) for k in R[0] if k not in('p',)}; ae=abs(A['err'])
def row(n,m):
    f=A['first'][m];print(f"{n:26s}{m.sum():5d} depth {np.median(ae[m]):.3f} bias {np.median(A['err'][m]):+.3f} | types {np.nanmean(A['types'][m]):.3f} | first {np.nanmean(f):.3f} three {np.nanmean(A['three'][m]):.3f} guess60 {np.nanmean(A['g60'][m]):.3f}")
T=np.ones(len(R),bool);row('all',T)
print('-- km to station');[row(f'{a}-{b}',(A['km']>=a)&(A['km']<b)) for a,b in((0,3),(3,6),(6,10),(10,15),(15,26))]
print('-- height difference to it (m), within 10 km');[row(f'{a}-{b}',(A['km']<10)&(A['de']>=a)&(A['de']<b)) for a,b in((0,100),(100,250),(250,500),(500,2000))]
print('-- best weather: under 5 km and 150 m');row('best',(A['km']<5)&(A['de']<150));row('worst: over 10 km or 500 m',(A['km']>10)|(A['de']>500))
print('-- depth error');[row(f'{a}-{b}',(ae>=a)&(ae<b)) for a,b in((0,.1),(.1,.2),(.2,.35),(.35,9))]
row('model too shallow >20%',A['err']<-.2);row('too deep >20%',A['err']>.2)
print('-- aspect');[row(n,np.isin(A['asp'],v)) for n,v in(('N NE NW',(0,45,315)),('E',(90,)),('W',(270,)),('SE S SW',(135,180,225)))]
print('-- month');[row(str(m),A['m']==m) for m in(11,12,1,2,3,4)]
print('-- depth of pit');[row(f'{a}-{b}',(A['hs']>=a)&(A['hs']<b)) for a,b in((40,80),(80,120),(120,180),(180,460))]
print('-- region');[row(r,A['r']==r) for r in('CO','UT','WY','ID','MT','NV','CA','OR','WA','NM')]
print('-- layers of concern in the pit');[row(str(a),A['nc']==a) for a in(1,2,3)]
json.dump([{k:(v if not isinstance(v,(np.floating,np.bool_)) else float(v)) for k,v in r.items() if k!='p'} for r in R],open('/tmp/w/errors.json','w'),default=float)
# what is left when depth is right and what each cause explains
import itertools
f=~np.isnan(A['types']);X=np.c_[np.ones(f.sum()),np.minimum(ae[f],1),A['km'][f]/10,A['de'][f]/500,np.isin(A['asp'][f],(135,180,225)),A['m'][f]==4,A['m'][f]==3,np.log(A['hs'][f]/100)];ok=~np.isnan(X).any(1);b=np.linalg.lstsq(X[ok],A['types'][f][ok],rcond=None)[0];rs=A['types'][f][ok]-X[ok]@b;print('types fit',dict(zip('one deptherr km10 elev500 sunny apr mar logdepth'.split(),np.round(b,3))),'explained',round(1-rs.var()/A['types'][f][ok].var(),3))
