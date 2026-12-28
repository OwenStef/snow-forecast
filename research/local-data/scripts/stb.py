import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('stev.py').read())
for reg in('AK','CH'):
    R=[]
    for p,d,o,y in D:
        if p['id'][:2]!=reg or not all(d[m] for m in three): continue
        for t,v in o:
            k=(dt.date.fromisoformat(t)-dt.date(y,10,1)).days-1; R.append((p['el'],d['ifs']['Tm'][60:k].mean(),int(t[5:7]),v)+tuple(pr(p,d,m,k) for m in(['ifs'],three,['dwd_icon'],['ncep_gfs013'])))
    R=np.array(R); f=lambda s,v:'%3.0f/%3.0f/%+3.0f'%(100*np.median(abs(s-v)/v),100*np.mean(np.minimum(1,abs(s-v)/v)),100*np.median((s-v)/v)); show=lambda n,b:print(reg,n.ljust(16),b.sum(),*[f'{l} {f(R[b,4+j],R[b,3])}' for j,l in enumerate(['ECMWF','three','ICON','GFS'])] if b.sum()>9 else '')
    for a,b in((0,500),(500,1000),(1000,1500),(1500,2000),(2000,3000)): show(f'{a}-{b} m',(R[:,0]>=a)&(R[:,0]<b))
    for a,b in((-30,-6),(-6,-3),(-3,-1),(-1,5)): show(f'{a} to {b} C',(R[:,1]>=a)&(R[:,1]<b))
    for m in(1,2,3,4): show(f'month {m}',R[:,2]==m)
