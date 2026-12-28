import json,random; from dem import el; from concurrent.futures import ThreadPoolExecutor
O=json.load(open('fresh0.json')); random.seed(29); add=[]
for g in('BC interior','Rockies','Alaska'):
    f=[p for p in O if p['reg']==g and p['was']=='fresh' and not p['dev']]; random.shuffle(f); f=f[:150]
    with ThreadPoolExecutor(16) as x: E=list(x.map(lambda p:el(p['lat'],p['lon']),f))
    f=[p for p,e in zip(f,E) if e is not None and abs(e-p['el'])<=200][:110]; print(g,len(f)); add+=f
fin=[p for p in json.load(open('efin2.json')) if p['reg'] not in('BC interior','Rockies','Alaska')]+add; json.dump(fin,open('efin2.json','w')); json.dump(sorted(p['id'] for p in fin),open('/mnt/project-files/local-data/elsewhere/locked-round2.json','w')); print(len(fin))
