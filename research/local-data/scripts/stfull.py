import json,os,sys,numpy as np
P={p['id']:p for p in json.load(open('sta.json'))}; A=[{f[:-5]:json.load(open(f'{d}/{f}')) for f in os.listdir(d)} for d in sys.argv[1:]]; ids=sorted(set.intersection(*map(set,A)))
for n,a in zip(sys.argv[1:],A):
    print(os.path.basename(n))
    for reg in('CH','SE','AK'):
        R=[(a[i]['g'][d][0 if P[i]['k']=='hs' else 1],v,a[i]['dec'],a[i]['above']) for i in ids if i[:2]==reg for d,v in P[i]['obs'].items() if v>=(20 if P[i]['k']=='hs' else 50) and d in a[i]['g']]
        if len(R)<10: continue
        s,v,t,ab=np.array(R).T; f=lambda b:'n%d miss %.0f mean %.0f lean %+.0f'%(b.sum(),100*np.median((abs(s-v)/v)[b]),100*np.mean(np.minimum(1,abs(s-v)/v)[b]),100*np.median(((s-v)/v)[b])) if b.sum()>7 else '-'
        print('  ',reg,f(v>0),'| Dec-Jan colder than -5:',f(t<-5),'| milder:',f(t>=-5))
