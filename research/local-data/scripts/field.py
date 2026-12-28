from crs2 import *
R={r['stationTriplet']:r for r in json.load(open('sntl.json'))}; N=[n for n in json.load(open('N.json')) if n['id'].split(':')[1] in W]
A=('share',.2,2,.5,0)
def snt():
    out=[]
    for p in N:
        i=ifs.idx(p['lat'],p['lon']); z=np.load(f'ifs/{i}.npz'); sf=np.load(f'sf/{i}.npy'); pr=json.load(open(f"prs/{p['id'].replace(':','_')}.d")); E=pr['meta']['elev']*.3048; me=float(z['elev'])
        if E<-500: continue
        w_={v['date'][:10]:v['value'] for e in R[p['id']]['data'] if e['stationElement']['elementCode']=='WTEQ' for v in e['values'] if v.get('value') is not None}
        for y in(2020,2021):
            o=(dt.date(y,10,1)-dt.date(2020,10,1)).days; s=slice(o*24+8,(o+ND)*24+8); T=z['temperature_2m'][s].reshape(ND,24);Rr=np.nan_to_num(z['precipitation'][s]).reshape(ND,24);F=np.nan_to_num(sf[s]).reshape(ND,24)
            x=np.array([v[1] if v[1] is not None and v[1]>=0 else 0 for v in pr['data'][o+1:o+1+ND]],float)*25.4; x=np.pad(x,(0,ND-len(x))); w=(Rr+.002)/(Rr+.002).sum(1,keepdims=True); dz=(p['el']-me)/1000
            ob=[((dt.date.fromisoformat(d)-dt.date(y,10,1)).days-1,w_[d]*25.4) for d in(f'{y+1}-02-01',f'{y+1}-03-01') if w_.get(d,0)*25.4>=100]
            if ob: out.append(dict(id=p['id'],y=y,x=x,T=T.mean(1)-6.5*dz,Tw=(T*w).sum(1)-6.5*dz,sh=np.clip(F.sum(1)/np.maximum(Rr.sum(1),.05),0,1),dz=dz,h=(p['el']-E)/100,r=0,h4=0,W4=1,ob=ob,el=p['el']))
    return out
LL={p['id']:(p['lat'],p['lon'],p['el']) for p in json.load(open('P.json'))+N}
def resid(DD,a=A):
    r={}
    for d in DD:
        s=swe2(d,*a)
        for i,v in d['ob']: r.setdefault(d['id'],{}).setdefault(d['y'],[]).append(np.log((v+20)/(s[min(i,ND-1)]+20)))
    return {k:{y:np.mean(x) for y,x in q.items()} for k,q in r.items()}
if __name__=='__main__':
    S=snt(); rc,rs=resid(D),resid(S); print('courses',len(rc),'snotel',len(rs)); med=lambda r:round(float(np.median([np.mean(list(x.values())) for x in r.values()])),3)
    print('typical log gap courses',med(rc),'snotel',med(rs))
    q=np.array([(x[2020],x[2021]) for x in rs.values() if len(x)==2]); print('snotel two-winter r',np.corrcoef(q.T)[0,1].round(2),'spread',q.std().round(2))
    json.dump([rc,rs],open('resid.json','w'))
    def test(src,L,Z,tau,yt,ys,hide=0):
        # predict the target's gap in winter yt from other sites' gap in winters ys
        ids=[k for k in src if any(y in src[k] for y in ys)]; la,lo,el=np.array([LL[k] for k in ids]).T; v=np.array([np.mean([src[k][y] for y in ys if y in src[k]]) for k in ids]); ev=[];raw=[];m0=np.median(v)
        for k in rc:
            if yt not in rc[k]: continue
            a,b,c=LL[k]; km=np.hypot((la-a)*111.2,(lo-b)*111.2*np.cos(np.radians(a))); w=np.exp(-km/L)*np.exp(-abs(el-c)/Z); w[[i for i,x in enumerate(ids) if x==k]]=0; w[km<max(hide,.3)]=0
            f=((w*v).sum()+tau*m0)/(w.sum()+tau); raw.append(rc[k][yt]); ev.append(rc[k][yt]-f)
        raw,ev=np.array(raw),np.array(ev); mm=lambda e:100*np.median(abs(np.expm1(-e))); return f'{mm(raw):.1f} -> one factor {mm(raw-m0):.1f} -> field {mm(ev):.1f}% ; mean {100*np.mean(np.minimum(1,abs(np.expm1(-raw)))):.1f} -> {100*np.mean(np.minimum(1,abs(np.expm1(-(raw-m0))))):.1f} -> {100*np.mean(np.minimum(1,abs(np.expm1(-ev)))):.1f}'
    both={**rs,**rc}
    for nm,src in(('courses',rc),('snotel',rs),('both',both)):
        for L in(15,30,60,120):
            print(nm,L,'km |2021 from 2020:',test(src,L,600,1,2021,(2020,)),'|2020 from 2021:',test(src,L,600,1,2020,(2021,)))
    for tau in(.3,3): print('both 30 tau',tau,test(both,30,600,tau,2021,(2020,)))
    for Z in(200,2000): print('both 30 Z',Z,test(both,30,Z,1,2021,(2020,)))
    for ys in((2021,),): print('same-winter neighbors',test(rs,30,600,1,2021,ys), test(both,30,600,1,2021,ys))
