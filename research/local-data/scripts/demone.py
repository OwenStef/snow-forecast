import json,sys; from dem import el; from concurrent.futures import ThreadPoolExecutor
s=sys.argv[1]; P=json.load(open(s+'.json'))
with ThreadPoolExecutor(16) as x: E=list(x.map(lambda p:el(p['lat'],p['lon']),P))
Q=[p for p,e in zip(P,E) if e is not None and abs(e-p['el'])<=200]; print(len(P),len(Q)); json.dump(Q,open(s+'.json','w'))
