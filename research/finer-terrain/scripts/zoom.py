# is zoom 13 (about 7 m) as good as zoom 14 (about 3.4 m)? Tuning pits only, and the size of a tile
import sys; sys.path.insert(0,'/mnt/project-files/finer-terrain/scripts'); from slope import *
P=[p for f in('else.json','west-s.json') for p in json.load(open('/tmp/dem/'+f)) if p['z']==14 and int(p['id'])%2 and abs(p['el']-(p['mE']+p['bE']+p['aE'])/3)<=40][::3]
def f(p):
    try: h=field('https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',512,(13,),p['lat'],p['lon'],70)[0]; p['k']=[plane(h,w) for w in WS]; return p
    except Exception: return None
with cf.ThreadPoolExecutor(24) as x: P=[p for p in x.map(f,P) if p]
sl=np.array([p['sl'] for p in P]); a=np.array([p['asp'] for p in P]); d=lambda a,b:abs((a-b+180)%360-180); print(len(P))
for i,w in enumerate(WS):
    for n,k in(('z14','m'),('z13','k')):
        v=np.array([p[k][i] for p in P]); e=v[:,0]-sl; q=d(v[:,1],a); print(w,n,f'slope med {np.median(abs(e)):.2f} mean {abs(e).mean():.2f} bias {e.mean():+.1f} 30+ {(v[sl>=30,0]>=30).mean():.2f} aspect med {np.median(q):.1f} in45 {(q<=45).mean():.3f}')
