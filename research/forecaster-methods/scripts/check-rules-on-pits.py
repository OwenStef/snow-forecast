import json,csv,re
from collections import defaultdict,Counter
P=[]
for p in json.load(open('/mnt/project-files/new-pits/new-pits-learn.json')):
    a,o=p['lat'],p['lon'];p['reg']='Alps' if 43.5<a<49.5 and 5<o<17 else 'Norway/Sweden' if 57<a<72 and 4<o<32 else 'other';P.append(p)
US=json.load(open('/mnt/project-files/pit-model/training/example-pits.json'))
for p in US:p['reg']='US West';P.append(p)
use={r['pit id'] for r in csv.DictReader(open('/mnt/project-files/local-data/elsewhere/pits-we-have.csv')) if 'choosing' in r['use']}
A={a:i*45 for i,a in enumerate('N NE E SE S SW W NW'.split())}
for p in json.load(open('/mnt/project-files/pit-model/pits-elsewhere.json')):
    if p['id'] in use and p['c']=='CA':
        try:L=[{'d':float(l['d']),'h':float(l['h']),'g':l.get('g'),'hd':l.get('hd') or l.get('ht')} for l in p['L']];hs=float(p['hs'])
        except (KeyError,TypeError,ValueError):continue
        P.append(dict(id=p['id'],t=p['t'],hs=hs,asp=A.get(p.get('as')),sl=float(p['sl']) if p.get('sl') else None,L=L,X=p.get('X') or [],reg='Canada'))
F=lambda g:(g or'')[:2] in('FC','DH','SH');CR=lambda g:(g or'').startswith(('MFcr','IF'));NEW=lambda g:(g or'')[:2] in('PP','DF')
print('pits',Counter(p['reg'] for p in P))
S=defaultdict(Counter)
for p in P:
    L=sorted(p['L'],key=lambda l:l['d'] or 0);r=S[p['reg']];r['pit']+=1;nu=False
    for i,l in enumerate(L):
        if CR(l['g']) and l['d'] and l['d']>=3:
            r['crust']+=1;up=i>0 and F(L[i-1]['g']);dn=i<len(L)-1 and F(L[i+1]['g'])
            r['above']+=up;r['below']+=dn;r['either']+=up or dn;r['both']+=up and dn
        if CR(l['g']) and i<len(L)-1 and NEW(L[i+1]['g']):nu=True
    r['new_under']+=nu
for k,r in S.items():print(k,'buried crusts/pit %.2f'%(r['crust']/r['pit']),*['facets %s %.0f%%'%(q,100*r[q]/r['crust']) for q in('above','below','either','both')],'pits new snow right under crust %.1f%%'%(100*r['new_under']/r['pit']))
# hardness of failing layer vs propagation in ECT
H={h:i for i,h in enumerate('F- F F+ 4F- 4F 4F+ 1F- 1F 1F+ P- P P+ K- K K+ I'.split())}
def ect(x):
    s=(x.get('testScore') or '')+' '+x['k']
    return 1 if 'ECTP' in s else 0 if ('ECTN' in s) else None
T=defaultdict(lambda:[0,0])
for p in P:
    done=set()
    for x in p['X']:
        e=ect(x)
        try:d=float(x['depthTop'])
        except (KeyError,TypeError,ValueError):continue
        if e is None or d in done:continue
        done.add(d)
        c=[l for l in p['L'] if l['d'] is not None and l['h'] and l['d']-1<=d<=l['d']+l['h']+1 and F(l['g']) and l['hd'] in H]
        if not c:continue
        h=min(H[l['hd']] for l in c);b='F' if h<=2 else '4F' if h<=5 else '1F' if h<=8 else 'P+'
        for g in(p['reg'],'ALL'):T[g,'weak layer hardness '+b][0]+=1;T[g,'weak layer hardness '+b][1]+=e
        if e is not None:
            db='<30' if d<30 else '30-60' if d<60 else '60-100' if d<100 else '100+'
            T['ALL','fail depth cm '+db][0]+=1;T['ALL','fail depth cm '+db][1]+=e
for k in sorted(T):print(k,T[k][0],'propagated %.0f%%'%(100*T[k][1]/T[k][0]))
# crusts by aspect and month
C=defaultdict(lambda:[0,0])
for p in P:
    if p.get('asp') is None or (p.get('sl') or 0)<20:continue
    m=int(p['t'][5:7])
    if m not in(12,1,2,3,4):continue
    s='N' if p['asp'] in(0,45,315) else 'S' if p['asp'] in(135,180,225) else 'E/W'
    k=(p['reg'],'Dec-Jan' if m in(12,1) else 'Feb' if m==2 else 'Mar-Apr',s)
    C[k][0]+=1;C[k][1]+=any(CR(l['g']) and l['d'] is not None and l['d']<100 and l['d']>=0 for l in p['L'])
for k in sorted(C):print(*k,C[k][0],'crust in top meter %.0f%%'%(100*C[k][1]/C[k][0]))
print('--- hardness at 30-100 cm');T=defaultdict(lambda:[0,0])
for p in P:
    done=set()
    for x in p['X']:
        e=ect(x)
        try:d=float(x['depthTop'])
        except (KeyError,TypeError,ValueError):continue
        if e is None or d in done or not 30<=d<100:continue
        done.add(d);c=[H[l['hd']] for l in p['L'] if l['d'] is not None and l['h'] and l['d']-1<=d<=l['d']+l['h']+1 and F(l['g']) and l['hd'] in H]
        if c:k='F' if min(c)<=2 else '4F' if min(c)<=5 else '1F or harder';T[k][0]+=1;T[k][1]+=e
for k,v in T.items():print(k,v[0],'%.0f%%'%(100*v[1]/v[0]))
print('--- facets beside buried crust by side, slope>=20')
T=defaultdict(lambda:[0,0])
for p in P:
    if p.get('asp') is None or (p.get('sl') or 0)<20:continue
    s='N' if p['asp'] in(0,45,315) else 'S' if p['asp'] in(135,180,225) else 'EW'
    L=sorted(p['L'],key=lambda l:l['d'] or 0)
    for i,l in enumerate(L):
        if CR(l['g']) and l['d'] and l['d']>=3:T[p['reg'],s][0]+=1;T[p['reg'],s][1]+=(i>0 and F(L[i-1]['g'])) or (i<len(L)-1 and F(L[i+1]['g']))
for k in sorted(T):print(*k,T[k][0],'%.0f%%'%(100*T[k][1]/T[k][0]))
