import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
import wk
Rs={n:load(f'/tmp/w/ffx{n}-all.jsonl') for n in('R','RN')}
A=[r for R in Rs.values() for r in R if r['p']['y']<=2020]; T=[r for r in A if r['y'].any()]
m=fitlist(A,1e-3); f=m.__closure__; d=dict(zip(m.__code__.co_freevars,[c.cell_contents for c in f])); w=d['b']/d['sd']
for n,R in Rs.items(): rep([r for r in R if r['p']['y']>2020],m,n+' joint')
q=[float(f'{x:.4g}') for x in w]; rep([r for r in Rs['R'] if r['p']['y']>2020],lambda r:(lambda s:np.exp(s-s.max()))(r['X']@np.array(q)),'rounded')
p='/home/user/snow-forecast/public/pit/surfaces.mjs'; s=open(p).read(); i=s.index('export const WEIGHTS = ['); open(p,'w').write(s[:i]+'export const WEIGHTS = ['+', '.join(map(str,q))+'];\n'); print(q)
