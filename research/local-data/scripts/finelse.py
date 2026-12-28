# the final score outside the western US
import sys,re; src=open('/tmp/w/refit.py').read().replace("for s in('edev','edev2')","for s in('efin1',)").replace("('eo/v4','eo/v4b')","('eo/vf',)").replace("f='/tmp/w/ein/edev/%s.json'%r['p']['id']; f=f if os.path.exists(f) else f.replace('edev','edev2')","f='/tmp/w/ein/efin1/%s.json'%r['p']['id']")
exec(src[:src.index("def thick(")]); z=np.load('/tmp/w/fitG.npz'); G=(z['mu'],z['sd'],z['B'])
def name(P,own,t=.12): q=P.copy(); q[:,6]=np.where(np.array(own)=='C',np.where(P[:,6]>=t,9,-1),-1); return [CL[c] for c in q.argmax(1)]
new=[name(prob(G,np.concatenate([where2(r,Z,'climate'),r['S']],1)),np.array(r['L']['g'])[r['j']]) for r in R]; b=rep('refit',new); a=np.array([np.mean([sim(CL[x],y) for x,y in zip(r['o'],g)]) for r,g in zip(R,page)])
cell=np.array([r['p']['cell'] for r in R]); rng=np.random.default_rng(0)
def ci(m):
    u=sorted(set(cell[m])); I={c:np.where((cell==c)&m)[0] for c in u}; B=[]
    for _ in range(1000): q=np.concatenate([I[u[i]] for i in rng.integers(0,len(u),len(u))]); B.append((b-a)[q].mean())
    return np.percentile(B,[2.5,97.5]).round(3).tolist()
print('refit minus page: all %+.3f'%(b-a).mean(),ci(reg!=''))
for g,c in C.Counter(reg).most_common():
    m=reg==g; print('  ',g.ljust(12),c,'page %.3f refit %.3f'%(a[m].mean(),b[m].mean()),ci(m))
CR=lambda g,H:any(c=='C' for c,d in zip(g,Z*H) if d<100); pit=np.array([CR(O[i],R[i]['p']['hs']) for i in range(len(R))])
for n,g in(('page',page),('refit',new)): m=np.array([CR(x,r['H']) for x,r in zip(g,R)]); print('crust in top meter',n,'right %.2f'%np.mean(m==pit),'model %.2f pits %.2f'%(m.mean(),pit.mean()))
