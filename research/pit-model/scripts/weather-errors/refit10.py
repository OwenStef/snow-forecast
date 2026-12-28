# refit the naming step: python3 refit10.py out.json set:dir ...
import sys;sys.path.insert(0,'/tmp/w/py');from obsfit import *
R=prep([tuple(x.split(':')) for x in sys.argv[2:]]);F=[zlib.crc32(r['st'].encode())%5 for r in R];old=np.array(json.load(open('/tmp/w/weights2.json')));print(len(R),old.shape)
import re;s=open('/home/user/snow-forecast/public/pit/observer.mjs').read();live=np.array(json.loads(re.sub(r',\s*\]',']',s[s.index('const WEIGHTS = ')+16:].rstrip().rstrip(';'))))
report([score1(live,r) for r in R],'live weights')
for l in(1e-2,3e-2):
    T=[]
    for k in range(5): w=train([r for r,a in zip(R,F) if a!=k],l);T+=[score1(w,r) for r,a in zip(R,F) if a==k]
    report(T,f'refit cv {l}')
w=train(R);json.dump([[float(f'{x:.5g}') for x in r] for r in w],open(sys.argv[1],'w'))
