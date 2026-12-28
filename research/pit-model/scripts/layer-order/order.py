import sys;sys.path.insert(0,'/tmp/w/py')
from score import *; import collections
F=set('FDSX')
def stats(LL): # list of pits, each list of (top,bottom,kind)
    o=collections.Counter()
    for L in LL:
        o['pits']+=1;un=False
        for i,l in enumerate(L):
            if l[2]!='C':continue
            if i==0: o['crust at surface']+=1;continue
            o['buried crusts']+=1;up=L[i-1][2];dn=L[i+1][2] if i+1<len(L) else None
            a=up in F;b=dn in F; o['above '+up]+=1;o['below '+str(dn)]+=1;o['facets both']+=a and b;o['facets one side']+=a!=b;o['facets neither']+=not a and not b
        cr=[l for l in L if l[2]=='C']; top=cr[0][1] if cr else None
        o['pits with crust']+=bool(cr);o['pits: new snow right under a crust']+=any(L[i][2]=='C' and L[i+1][2]=='N' for i in range(len(L)-1));o['pits: new snow anywhere below a crust']+=any(l[2]=='N' and l[0]>=c[1]-.1 for l in L for c in cr)
        o['pits: new snow under rounds/facets/hoar (>5 cm)']+=any(L[j][2]=='N' and any(u[2] in 'RFDXM' and u[1]-u[0]>=5 for u in L[:j]) for j in range(len(L)))
        o['pits: depth hoar in the top 25%']+=any(l[2]=='D' and l[1]<.25*L[-1][1] for l in L)
        o['pits: hoar over rounds (R under D, >5cm)']+=any(L[j][2]=='R' and L[j-1][2]=='D' and L[j][1]-L[j][0]>=5 for j in range(1,len(L)))
    return o
def show(d):
    K=['pits with crust','pits: new snow right under a crust','pits: new snow anywhere below a crust','pits: new snow under rounds/facets/hoar (>5 cm)','pits: depth hoar in the top 25%','pits: hoar over rounds (R under D, >5cm)'];print(f'{"share of pits":52s}',*[f'{n:>8s}' for n in d])
    for k in K: print(f'{k:52s}',*[f'{100*o[k]/o["pits"]:8.1f}' for o in d.values()])
    print('per buried crust (n)',{n:o['buried crusts'] for n,o in d.items()})
    for k in['facets both','facets one side','facets neither']+['above '+c for c in 'NRXFDSM']+['below '+c for c in 'NRXFDSM']+['below None']: print(f'{k:52s}',*[f'{100*o[k]/max(1,o["buried crusts"]):8.1f}' for o in d.values()])
def mg(L):
    o=[]
    for l in L:
        if o and o[-1][2]==l[2]: o[-1][1]=l[1]
        else:o.append(list(l[:3]))
    return o
if __name__=='__main__':
    for sets in(('tw','tv','wlock'),('snx',)):
        real,raw,page=[],[],[]
        for s in sets:
            P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
            for o in json.load(open(f'/tmp/w/l-{s}.json')):
                p=P[o['id']]
                if len(p['L'])<5: continue
                real.append(mg(obs(p)));raw.append(mg(o['raw']));page.append(mg(o['page']))
        print(sets);show(dict(real=stats(real),snowpack=stats(raw),page=stats(page)))
