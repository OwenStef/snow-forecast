import json,math,numpy as np,zlib
E=json.load(open('/tmp/w/errors.json'));P={p['id']:p for s in('tv','wlock','ext') for p in json.load(open(f'/tmp/w/{s}.json'))}
S=np.array([P[r['id']]['sl'] for r in E],float);A=np.radians([r['asp'] for r in E]);e=np.log1p(np.array([r['err'] for r in E]));st=np.array([zlib.crc32(P[r['id']]['st'][0][1].encode()) for r in E]);reg=np.array([r['r'] for r in E])
s=np.sin(np.radians(S));F=dict(south=-np.cos(A)*s,east=np.sin(A)*s,steep=s-.3,over30=np.maximum(0,S-30)/10)
G=[-0.19208746877391358,0.1500862836058537,-0.07045310100759859,-0.08894356563114089];W=[-0.22632541349643145,0.13573795597293278,-0.077425676495913,-0.1862299653750117]
u=np.unique(st);rng=np.random.default_rng(0);I={k:np.where(st==k)[0] for k in u}
def show(n,c,q=None):
    q=np.ones(len(e),bool) if q is None else q;f=lambda v:np.median(np.abs(np.expm1(v)))
    x,y=e[q],(e+c)[q];y0=y-np.median(y)+np.median(x);d=np.minimum(abs(y),1)-np.minimum(abs(x),1);d0=np.minimum(abs(y0),1)-np.minimum(abs(x),1);g=st[q];b=[]
    K=[np.where(g==k)[0] for k in np.unique(g)]
    for _ in range(1000): k=np.concatenate([K[j] for j in rng.integers(0,len(K),len(K))]);b.append(d0[k].mean())
    print(f'{n:30s}{q.sum():5d} miss {f(x):.3f} -> {f(y):.3f}, same average {f(y0):.3f} | mean log miss {abs(x).mean():.3f} -> {abs(y0).mean():.3f} change {d0.mean():+.4f} ({np.percentile(b,2.5):+.4f} to {np.percentile(b,97.5):+.4f})')
X=np.stack(list(F.values()),1)
for n,b in(('sun side and steepness',G),('  only sun side',G[:2]+[0,0]),('  only steepness',[0,0]+G[2:]),('with wind fit, same terms',W)):show(n,X@np.array(b))
for r in('CO','MT','ID','UT','WY'): show('  '+r,X@np.array(G),reg==r)
print('bias of model by aspect (median log), and by steepness');
for a in range(0,360,45):
    m=np.isclose(np.degrees(A),a);print(a,m.sum(),f'{np.median(e[m]):+.3f}',end=' | ')
print()
for lo,hi in((10,20),(20,26),(26,30),(30,31),(31,35),(35,51)): m=(S>=lo)&(S<hi);print(lo,hi,m.sum(),f'{np.median(e[m]):+.3f}',end=' | ')
print();Z=np.c_[np.ones(len(e)),X];b=np.linalg.lstsq(Z,np.clip(-e,-1,1),rcond=None)[0];B=[]
for _ in range(1000): k=np.concatenate([I[j] for j in rng.choice(u,len(u))]);B.append(np.linalg.lstsq(Z[k],np.clip(-e[k],-1,1),rcond=None)[0])
print('what the pits themselves say (lidar in brackets):',{n:f'{v:+.2f} ({lo:+.2f} to {hi:+.2f}) [{g:+.2f}]' for n,v,lo,hi,g in zip(F,b[1:],np.percentile(B,2.5,0)[1:],np.percentile(B,97.5,0)[1:],G)})
print('--- slope given by the observer (not the 30 filled in)');show('sun side and steepness',X@np.array(G),S!=30)
import os
D={}
for x in('tv','wlock','ext'):
    for p in json.load(open(f'/tmp/w/{x}.json')):
        f=f"/tmp/w/in/{x}/{p['id']}.json"
        if os.path.exists(f): D.setdefault(p['id'],json.load(open(f))['raw']['elev'])
z=np.clip((np.array([P[r['id']]['el']-D[r['id']] for r in E])-0)/300,-2,3);print('pit above the 9 km area, m',np.percentile(z*300,[10,50,90]).round())
show('height only',z*.132);show('all but wind',X@np.array(G)+z*.132);show('wind fit with height',X@np.array(W)+z*.166)
c=np.polyfit(z,np.clip(-e,-1,1),1);print('pits say height',round(c[0],3))
