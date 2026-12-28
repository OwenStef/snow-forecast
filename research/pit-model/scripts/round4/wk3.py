import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
for n in sys.argv[1:]:
    R=load(f'/tmp/w/ffx{n}-all.jsonl'); A=[r for r in R if r['p']['y']<=2020]; B=[r for r in R if r['p']['y']>2020]; print(n,len(A),len(B))
    if n==sys.argv[1]: rep(B,FIX,'fixed')
    for l in(1e-3,1e-2): rep(B,fitlist(A,l),f'{n} {l}')
    S=load('/tmp/w/ftd-wlearn2.jsonl') if 0 else None
