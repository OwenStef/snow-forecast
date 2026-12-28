import json,random,collections as C
O=json.load(open('/tmp/w/fresh0.json')); R={'BC coast':'coast','Scandinavia':'scand','Alps etc':'alps','South':'south'}; random.seed(28)
fin,dev=[],[]
for g in R:
    f=[p for p in O if p['reg']==g and p['was']=='fresh' and not p['dev']]; d=[p for p in O if p['reg']==g and p['was']!='final1' and p['dev']]
    random.shuffle(f); random.shuffle(d); fin+=f[:200]; dev+=d; print(g,len(f[:200]),len(d),C.Counter(p['y'] for p in d))
D='/mnt/project-files/local-data/elsewhere/'
json.dump(sorted(p['id'] for p in fin),open(D+'locked-round2.json','w')); json.dump(fin,open('/tmp/w/efin2.json','w')); json.dump(dev,open('/tmp/w/edev3.json','w'))
