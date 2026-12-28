# Temperatures measured in pits against the grains found there. Only pits set aside for choosing are used.
import json,csv,collections,numpy as np
P=json.load(open('/mnt/project-files/pit-model/pits-elsewhere.json'))
u={r['pit id']:r['use'] for r in csv.DictReader(open('/mnt/project-files/local-data/elsewhere/pits-we-have.csv'))}
P=[p for p in P if u.get(p['id'])=='choosing' and p.get('T') and p.get('L')]
fl=lambda x:float(x) if x not in(None,'') else np.nan
K={'PP':'new','DF':'broken','RG':'round','FC':'facet','DH':'hoar','SH':'surface hoar','MF':'melt','IF':'melt'}
print(len(P),'pits with temperatures',collections.Counter(p['c'] for p in P).most_common(6))
R=[];G=[];nb=collections.Counter()
for p in P:
    try:T=sorted((fl(a),fl(b)) for a,b in p['T']);d=np.array([a for a,_ in T]);t=np.array([b for _,b in T])
    except Exception:continue
    ok=np.isfinite(d+t);d,t=d[ok],t[ok]
    if p.get('dir')=='bottom up':continue
    if len(d)<4 or t.max()>.5 or t.min()<-40:nb['skip']+=1;continue
    hs=fl(p.get('hs')); m=int(p['t'][5:7])
    if hs and abs(d[-1]-hs)<=5 and hs>30:G.append((hs,t[-1],m,(t[-1]-t[0])/hs*100))
    for l in p['L']:
        try:a,h=fl(l['d']),fl(l['h'])
        except Exception:continue
        g=K.get((l.get('g') or '')[:2]); 
        if not g or not h>0:continue
        if (l['g'] or '').startswith('MFcr'):g='crust'
        elif l['g']=='RGxf':g='rounding facets*'
        elif l['g']=='FCxr':g='rounding facets*'
        a1,b1=a+h/2-10,a+h/2+10
        if a1<d[0] or b1>d[-1]:continue
        x=np.interp([a1,b1],d,t);R.append((g,abs(x[1]-x[0])/.2,x.mean(),a+h/2,hs,m))
print('layers',len(R),nb)
print('gradient over 20 cm around the layer, C/m: share of layers by grain')
ks=['new','broken','round','rounding facets*','facet','hoar','surface hoar','crust','melt']
print('range      n   '+' '.join(k[:9].rjust(9) for k in ks))
gr=np.array([r[1] for r in R]);g=np.array([r[0] for r in R]);dep=np.array([r[3] for r in R])
for n,q in (('all depths',dep>0),('deeper than 40 cm',dep>40)):
    print(n)
    for lo,hi in((0,2),(2,5),(5,10),(10,15),(15,25),(25,200)):
        z=q&(gr>=lo)&(gr<hi)
        if z.sum()>20:print(f'{lo:3}-{hi:<4}{z.sum():6} ',' '.join('%8.0f%%'%(100*(g[z]==k).mean()) for k in ks))
f=np.isin(g,['facet','hoar']);z=dep>40
print('dry facets/hoar below 40 cm: share sitting now in a gradient under 10 C/m: %.0f%%, under 5: %.0f%%'%(100*(gr[f&z]<10).mean(),100*(gr[f&z]<5).mean()))
G=np.array(G);print('ground: pits',len(G),'median %.1f'%np.median(G[:,1]),'share within 1C of 0: %.0f%%'%(100*(G[:,1]>-1).mean()),'below -3: %.0f%%'%(100*(G[:,1]<-3).mean()))
for lo,hi in((30,80),(80,150),(150,500)):
    z=(G[:,0]>=lo)&(G[:,0]<hi);w=z&np.isin(G[:,2],[12,1,2]);print('depth',lo,hi,w.sum(),'Dec-Feb ground median %.1f, colder than -1: %.0f%%, whole-pack gradient %.0f C/m'%(np.median(G[w,1]),100*(G[w,1]<=-1).mean(),np.median(G[w,3])))
