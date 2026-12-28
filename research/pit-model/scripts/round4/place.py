import sys; sys.path.insert(0,'/tmp/w/py')
from wk import *
import wk
R={r['id']:r for r in load('/tmp/w/ffxR-all.jsonl')}; O=[o for o in json.load(open('/tmp/w/place.json')) if o['id'] in R]
s=open('/home/user/snow-forecast/public/pit/surfaces.mjs').read(); w=np.array(json.loads(s[s.index('WEIGHTS = [')+10:].split(';')[0]))
own=[R[o['id']] for o in O]; e=lambda r:(lambda s:np.exp(s-s.max()))(r['X']@w)
rep(own,FIX,'fixed'); rep(own,e,'own depth')
wk.choose=lambda z,s,H,n:s[:n]; rep(O,lambda r:r['z'],'by age in the snow model')
