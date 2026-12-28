import json,numpy as np,os
N=json.load(open('N.json'));R={r['stationTriplet']:r for r in json.load(open('sntl.json'))}
def block(id,y):
    f=f"prs/{id.replace(':','_')}.b{y}"
    if not os.path.exists(f): return None
    j=json.load(open(f)); E=np.array(j['meta']['elev'],float)*.3048; W=np.array(j['smry'][0],float)*25.4
    return j,E,W
def grid(p,y):
    b=block(p['id'],y)
    if b is None: return None
    j,E,W=b; X,Y=np.array(j['meta']['lon'],float),np.array(j['meta']['lat'],float)
    d=np.hypot((Y-p['lat'])*111.2,(X-p['lon'])*111.2*np.cos(np.radians(p['lat']))); ok=(E>-500)&(W>=0)
    if ok.sum()<20: return None
    i=np.unravel_index(np.argmin(np.where(ok,d,1e9)),d.shape); l=np.log(np.maximum(W,5))
    def rate(r):
        q=ok&(d<r); w=np.exp(-(d[q]/r*1.5)**2); x=E[q]-np.average(E[q],weights=w); y=l[q]-np.average(l[q],weights=w); v=(w*x*x).sum(); return (w*x*y).sum()/v*100,np.sqrt(v/w.sum())
    # distance weighted surface between cells, for height and water
    k=np.argsort(np.where(ok,d,1e9),axis=None)[:4]; w=1/(d.flat[k]+.3)**2; w/=w.sum()
    return E[i],W[i],rate(8),rate(14),(E.flat[k]*w).sum(),np.exp((l.flat[k]*w).sum())
if __name__=='__main__':
    rows=[]
    for p in N:
        for y in(2020,2021):
            g=grid(p,y)
            if g is None: continue
            d={v['date'][:10]:v['value'] for e in R[p['id']]['data'] if e['stationElement']['elementCode']=='PREC' for v in e['values'] if v.get('value') is not None}
            a,b=d.get(f'{y}-10-31'),d.get(f'{y+1}-02-28')
            if a is None or b is None or b-a<3: continue
            rows.append((p['el'],(b-a)*25.4,*[z for x in g for z in(x if isinstance(x,tuple) else (x,))],p['lat'],p['lon'],y))
    A=np.array(rows); np.save('hgt.npy',A); el,o,E,W,r8,s8,r14,s14,E4,W4=A.T[:10]; dz=(el-E)/100; q=np.log(o/W); print(len(A),'height gap m, 10 50 90%',np.percentile(dz*100,[10,50,90]).round(),'map rate per 100 m',np.percentile(r8,[10,25,50,75,90]).round(3))
    f=lambda x:f'miss {100*np.median(abs(np.expm1(x))):.1f}% mean {100*np.mean(abs(np.expm1(x))):.1f}%'
    far=abs(dz)>1.5
    for g in(0,.01,.02,.03,.04,.05): e=g*dz-q; print('rate',g,f(e),'| over 150 m apart',far.sum(),f(e[far]), '| above',f(e[dz>1.5]),'| below',f(e[dz<-1.5]))
    for nm,r,s in(('8 km',r8,s8),('14 km',r14,s14)):
        for sh in(.3,.5,.7,1): e=np.clip(sh*r,-.02,.12)*dz-q; print('map rate',nm,sh,f(e),'| far',f(e[far]))
        X=np.column_stack([dz,r*dz]); c=np.linalg.lstsq(X,q,rcond=None)[0]; print('  best mix: common',c[0].round(3),'+ map rate x',c[1].round(2),f(X@c-q),f((X@c-q)[far]))
    q4=np.log(o/W4); z4=(el-E4)/100
    for g in(0,.02,.03,.04): print('between cells, rate',g,f(g*z4-q4),'| far',f((g*z4-q4)[far]))
