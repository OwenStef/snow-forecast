# SNOTEL ranking joined with the snow model's layers and the weather model's nights
import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *; import zlib
def raw(s,i): return json.load(open(f'/tmp/w/in/{s}/{i}.json'))['raw']
def attach(R,sets):
    where={}
    for s,d in sets:
        for f in glob.glob(d+'/*.json'): where[int(os.path.basename(f)[:-5]) if os.path.basename(f)[:-5].isdigit() else os.path.basename(f)[:-5]]=(s,f)
    o=[]
    for r in R:
        w=where.get(r['p']['id']) or where.get(str(r['p']['id']))
        if not w: continue
        x=json.load(open(w[1])); q=x['prof'].get('1')
        if x.get('stopped') or not q or len(q['h'])<5 or q['h'][-1]<15: continue
        h=np.array(q['h'],float); n=len(h); H=h[-1]; age=np.array(q['age'][:n]); hd=np.abs(np.array(q['hard'][:n])); gs=np.array(q['gs'][:n]); g=np.array([sg(c) for c in q['g'][:n]]); sp=np.array(q['sp'][:n]); top=H-h
        D=(dt.date.fromisoformat(r['p']['t'][:10])-dt.date(r['p']['y'],10,1)).days; back=np.expm1(r['X'][:,19]); W=raw(w[0],r['p']['id']); ta=np.array(W['ta']);td=np.array(W['td']);vw=np.array(W['vw']);cc=np.array(W['cc']);sw=np.array(W['sw']); es=lambda t:6.1078*np.exp(17.08*t/(234.2+t)); rh=es(td)/es(ta)
        hoar=(sw<5)&(cc<40)&(vw<3.5)&(rh>.75)&(ta<-1); clear=(sw<5)&(cc<30)
        E=[];zs=[]
        for k,b in enumerate(back):
            i=np.where(age>=b-.3)[0]; i=i.max() if len(i) else 0 # highest snow older than the burial
            near=np.abs(top-top[i])<=4; d=int(round(D-b)); a=max(0,(d-6)*24+7); e=max(1,d*24+7); last=slice(max(0,e-60),e); spell=slice(a,e)
            up=hd[(top<top[i])&(top>top[i]-12)]; zs.append(top[i]/H)
            E.append([hd[near].min(),np.log(gs[near].max()),np.isin(g[near],['F','D','S']).mean(),(g[near]=='C').any(),(g[near]=='S').any(),(up.max() if len(up) else 1)-hd[near].min(),np.log(gs[near].max()/gs[near].min()),1-sp[near].min(),np.log1p(hoar[last].sum()),np.log1p(hoar[spell].sum()),np.log1p(clear[spell].sum()),np.log1p(vw[last].mean()),rh[spell].mean() if e>a else .7,np.log1p(np.maximum(sw[spell],0).mean()),top[i]/H-r['z'][k],np.log1p(max(0,(ta[last]>0).sum()))])
        zs=np.array(zs); H0=r['p']['hs']; z2=zs; t=max(10,.1*H0)
        lab=lambda zz:np.array([any(l[0]-t/2<=a*H0<=l[0]+t/2 or (l[0]-3<=a*H0<=min(l[1],l[0]+15)) for l in r['c']) for a in zz])
        o.append({**r,'E':np.array(E,float),'zs':z2,'zm':(r['z']+z2)/2,'ys':lab(z2),'ym':lab((r['z']+z2)/2)})
    return o
def strict(R,f,name,z='z'):
    out=[]
    for lo,fr,n in((10,.1,1),(10,.1,2),(5,.05,1),(5,.05,2)):
        h=[];c=[]
        for r in R:
            H=r['p']['hs']; t=max(lo,fr*H); W=f(r)[:n]; zz=np.linspace(8,H,100)
            for x in r['c']: h.append(any(abs(w*H-x[0])<=t for w in W)); c.append(np.mean([any(abs(w*H-a)<=t for w in W) for a in zz]))
        out.append(f'{np.mean(h):.3f}-{np.mean(c):.3f}={np.mean(h)-np.mean(c):+.3f}')
    print(f'{name:34s}',' | '.join(out),len(h),flush=True)
if __name__=='__main__':
    A,B=build('wlearn'),build('wsub'); m=fitlist(A,1e-2)
    T=attach(A,[('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); V=attach(B,[('wsub','/tmp/w/r4/wsub')]); print(len(T),'learn',len(V),'check | first pick, two picks within 10 cm; the same within 5 cm')
    P=lambda z,s:(lambda r:choose(r[z],s(r),r['p']['hs'])); strict(V,lambda r:(.5,.8),'fixed 50, 80'); strict(V,lambda r:(.6,.35),'fixed 60, 35'); strict(V,P('z',m),'SNOTEL ranking'); strict(V,P('zs',m),'  placed by snow model'); strict(V,P('zm',m),'  placed halfway')
    F=np.array([zlib.crc32(r['st'].encode())%5 for r in T]); M=[None]*len(T) # ranking scores for the learning pits come from other stations
    for k in range(5):
        a=fitlist([r for r in A if zlib.crc32(r['st'].encode())%5!=k],1e-2)
        for i,r in enumerate(T):
            if F[i]==k: M[i]=np.log(a(r)+1e-9)
    mk=lambda r,s,c,y,z:{**r,'X':np.c_[s,r['E'][:,c]],'y':r[y],'z':r[z]}
    for nm,c in(('grains',list(range(8))+[14]),('nights',[8,9,10,11,12,13,15]),('all',list(range(16)))):
        for y,z in(('y','z'),('ym','zm')):
            for l in(3e-2,.2):
                b=fitlist([mk(r,s,c,y,z) for r,s in zip(T,M)],l); strict(V,lambda r:choose(r[z],b(mk(r,np.log(m(r)+1e-9),c,y,z)),r['p']['hs']),f'+ {nm}, {z} {l}')
