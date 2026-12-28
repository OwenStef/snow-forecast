import json,os,numpy as np
P={p['id']:p for p in json.load(open('au2.json'))}; by=lambda h:1+(min(1.35,max(1,np.exp(.066-.3*np.log(max(h,5)/100))))-1)*min(1,max(0,(h-10)/20))
for w in('1.8','2.2','2.6'):
    R=[(P[f[:-5]],json.load(open(f'eo/au{w}/{f}'))['H']) for f in os.listdir(f'eo/au{w}') if f.endswith('.json')]
    for n,g in(('Spencers',1),('pits',0)): e=np.array([(h*by(h)-p['hs'])/p['hs'] for p,h in R if p['id'].startswith('auSp')==bool(g)]); print(w,n,len(e),'miss %.0f lean %+.0f'%(100*np.median(abs(e)),100*np.median(e)))
