import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
import zlib,datetime as dt
A=load('/tmp/w/ftd-wlearn2.jsonl'); R=[]
es=lambda t:6.1078*np.exp(17.08*t/(234.2+t))
for s in('dev','train2','wsub'):
    for r in load(f'/tmp/w/ftfN-{s}.jsonl'):
        J=json.load(open(f"/tmp/w/in/{s}/{r['id']}.json")); W=J['raw']; p=J['pit']; f=lambda k:np.array(W[k],float); ta,td,vw,cc,sw,pp=map(f,('ta','td','vw','cc','sw','p')); tz=8 if p['lon']<-114 else 7
        rh=np.clip(es(td)/es(ta),0,1); n=len(ta); t0=dt.datetime.utcfromtimestamp(W['t0']/1000); D=(dt.date.fromisoformat(p['t'][:10])-t0.date()).days
        nt=sw<5; ei=.23+.484*(rh*es(ta)*100/(ta+273.15))**(1/8); c=cc/100; lw=5.67e-8*(ta+273.15)**4*(1-(ei*(1-c*c)+.976*c*c)); hoar=nt&(cc<40)&(vw<4)&(rh>.7)&(ta<-1); E=[]
        for b,x in zip(r['back'],r['X']):
            e=(D-b)*24+tz; dry=int(round(np.expm1(x[0]))); a=max(0,e-max(dry,1)*24); l3=slice(max(0,e-72),max(1,e)); sp=slice(a,max(a+1,e)); nx=slice(max(0,e),e+48)
            south=-np.cos(np.radians(p['asp']))
            E.append([np.log1p(hoar[l3].sum()),np.log1p(hoar[sp].sum()),np.log1p((lw*nt)[sp].sum()/1000),lw[l3].mean()/50,np.log1p((sw[sp]).sum()/1e4),sw[l3].mean()/100,vw[l3].mean()/5,vw[nx].mean()/5,vw[sp].max()/10,rh[l3].mean(),rh[sp].mean(),ta[nx].mean()/10,south*sw[l3].mean()/100,south*np.log1p(max(0,ta[l3].max())),(ta[nx][-24:].mean()-ta[nx][:24].mean())/10])
        r['E']=np.nan_to_num(np.array(E,float)); R.append(r)
print(len(R)); F=np.array([zlib.crc32(r['st'].encode())%5 for r in R]); out={}
def run(cols,l,name):
    Q=[None]*len(R)
    for k in range(5):
        m=ms[k]; mk=lambda r,c=cols:dict(r,X=np.c_[np.log(m(r)+1e-9),r['E'][:,c]]); T=[mk(r) for r,f in zip(R,F) if f!=k]; b=fitlist(T,l) if len(cols) else (lambda r:r['X'][:,0])
        for i,r in enumerate(R):
            if F[i]==k: r['s']=b(mk(r))
    rep(R,lambda r:r['s'],name)
ms=[fitlist([a for a in A if zlib.crc32(a['st'].encode())%5!=k],1e-3) for k in range(5)]
rep(R,FIX,'fixed'); run([],0,'base ranking')
for n,c in dict(hoar=[0,1],longwave=[2,3],wind=[6,7,8],humid=[9,10],sun=[4,5,12,13],after=[11,14],all=list(range(15))).items():
    for l in(.02,.2): run(c,l,f'{n} {l}')
