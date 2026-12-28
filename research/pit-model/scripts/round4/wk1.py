import sys; sys.path.insert(0,"/tmp/w/py")
from wk import *
A,B=load('/tmp/w/feat-wlearn2.jsonl'),load('/tmp/w/feat-wcheck.jsonl'); print(len(A),len(B))
rep(B,FIX,'fixed')
for l in(1e-3,1e-2,5e-2): rep(B,fitlist(A,l),f'new features {l}')
