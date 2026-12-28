import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
A=load('/tmp/w/ftd-wlearn2.jsonl'); m=fitlist(A,1e-3)
for s in('daily','fA','fB','fC','fN','fP'):
    B=load(f'/tmp/w/ft{s}-wsub.jsonl'); rep(B,FIX,s+' fixed') if s=='daily' else 0; rep(B,m,s)
