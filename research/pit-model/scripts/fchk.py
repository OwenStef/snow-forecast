import sys; sys.path.insert(0,'/tmp/w/py'); from par3 import *
R=load([('fresh','/tmp/w/r4/fresh')])
for n,f in(('rule',lambda r:rule(r['q'])),('fixed .5 .8',lambda r:(.5,.8)),('fixed .45 .75',lambda r:(.45,.75))):
    h=[(hit(c,[(0,z*r['p']['hs'],z*r['p']['hs'],0) for z in f(r)],1,r['p']['hs']),cover([(0,z*r['p']['hs'],z*r['p']['hs'],0) for z in f(r)],1,r['p']['hs'])) for r in R for c in r['c']]; print(n,np.mean(h,0).round(3))
