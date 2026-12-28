import json,os,numpy as np
P={p['id']:p for p in json.load(open('/tmp/w/akp.json'))}; L={d:{f[:-5]:json.load(open(f'/tmp/w/eo/{d}/{f}')) for f in os.listdir('/tmp/w/eo/'+d) if f.endswith('.json')} for d in('akA','akE','akB','akC','akD') if os.path.isdir('/tmp/w/eo/'+d)}
N=dict(akA='as now',akE='with pillow check',akB='temperature only',akC='no station',akD='no 4%'); ids=[i for i in set.intersection(*[set(x) for x in L.values()]) if L['akA'][i]['src'][1]]
hs=np.array([P[i]['hs'] for i in ids]); st=np.array([json.load(open(f'/tmp/w/emap/{i}.json'))['near'][0]['name'] for i in ids]); print({d:len(x) for d,x in L.items()},len(ids),'pits in all')
for s in ['all']+sorted(set(st)):
    m=st==s if s!='all' else st!=''; print(s,m.sum())
    for d,x in L.items():
        H=np.array([x[i]['H'] for i in ids]); e=((H-hs)/hs)[m]; print('   ',N[d].ljust(20),'miss %3.0f%% mean %3.0f%% lean %+4.0f%%'%(100*np.median(abs(e)),100*np.mean(np.minimum(1,abs(e))),100*np.median(e)), 'factor %.2f'%np.median([x[i].get('f') or 1 for i,k in zip(ids,m) if k]) if d=='akE' else '')
