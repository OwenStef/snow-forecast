import json,sys,numpy as np
WS=[10,20,30,50,80,120]; which=sys.argv[1]; rng=np.random.default_rng(1)
R=[p for f in sys.argv[2:] for p in json.load(open(f))]; n0=len(R)
R=[p for p in R if abs(p['el']-(p['mE']+p['bE']+p['aE'])/3)<=40]; print(n0,'pits,',len(R),'with a height that fits')
R=[p for p in R if int(p['id'])%2==(which=='tune')]
d=lambda a,b:abs((a-b+180)%360-180)
def tab(name,R):
    if len(R)<60: return
    sl=np.array([p['sl'] for p in R]); asp=np.array([p['asp'] for p in R]); st=sl>=30; print(f'\n{name}: {len(R)} pits, {st.sum()} of 30 degrees or more')
    M={'today, 90 m':np.array([p['a'] for p in R]),'AWS tiles':np.array([p['b'] for p in R])}|{f'finer, {w} m':np.array([p['m'][i] for p in R]) for i,w in enumerate(WS)}
    for k,v in M.items():
        e=v[:,0]-sl; a=d(v[:,1],asp); print(f'{k:13} slope miss median {np.median(abs(e)):4.1f} mean {abs(e).mean():4.1f} bias {e.mean():+5.1f} | 30+ called 30+ {(v[st,0]>=30).mean()*100:3.0f}% false {(v[~st,0]>=30).mean()*100:3.0f}% | aspect miss median {np.median(a):4.1f}, within 22.5 {(a<=22.5).mean()*100:3.0f}%, 45 {(a<=45).mean()*100:3.0f}%, over 90 {(a>90).mean()*100:3.0f}%')
    return M,sl,asp
hi=[p for p in R if p['z']==14]
tab('All',R); X=tab('Finer data (zoom 14)',hi); tab('No finer data',[p for p in R if p['z']<14]); tab('Western US',[p for p in hi if p['c']=='US']); tab('Canada',[p for p in hi if p['c']=='CA']); tab('Elsewhere',[p for p in hi if p['c'] not in('US','CA')])
if which=='test':
    S,A=f'finer, {sys.argv[0] and __import__("os").environ["WSLOPE"]} m',f'finer, {__import__("os").environ["WASP"]} m'
    B={}
    for i,p in enumerate(R): B.setdefault((round(p['lat']*111),round(p['lon']*111*np.cos(np.radians(p['lat'])))),[]).append(i)
    B=list(B.values()); M,sl,asp=tab('All again',R)
    def f(ix): return [np.mean(abs(M[S][ix,0]-sl[ix]))-np.mean(abs(M['today, 90 m'][ix,0]-sl[ix])),np.mean(d(M[A][ix,1],asp[ix])<=45)*100-np.mean(d(M['today, 90 m'][ix,1],asp[ix])<=45)*100,(M[S][ix,0][sl[ix]>=30]>=30).mean()*100-(M['today, 90 m'][ix,0][sl[ix]>=30]>=30).mean()*100]
    Z=np.array([f(np.concatenate([B[j] for j in rng.integers(0,len(B),len(B))])) for _ in range(1000)]); print('\nfiner less today, 95% range: mean slope miss, aspect within 45 (points), 30+ found (points)'); print(np.round(f(np.arange(len(R))),2),np.round(np.percentile(Z,[2.5,97.5],0),2))
