import sys; sys.path.insert(0,'/tmp/w/py'); from sntl import *
for n in ('wlearn2','wcheck','wsub','wlearn'):
    with open(f'/tmp/w/daily-{n}.jsonl','w') as f:
        k=0
        for p in json.load(open(f'/tmp/w/{n}.json')):
            q=days(p)
            if q is None: continue
            f.write(json.dumps(dict(id=p['id'],y=p['y'],hs=p['hs'],asp=p['asp'],lat=p['lat'],lon=p['lon'],el=p['el'],r=p['r'],st=p['st'][0][1],c=[[l[0],l[1],l[2]] for l in conc(p)],**{a:np.round(q[a],2).tolist() for a in('p','t','hi','lo','d')}))+'\n'); k+=1
    print(n,k)
