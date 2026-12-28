import io,contextlib
with contextlib.redirect_stdout(io.StringIO()): exec(open('lag.py').read().split('for g,Ls in G.items()')[0])
P={}
for g,Ls in G.items():
    y,x,w,day=get(Ls,False)
    for kind,grid in(('trend',(.1,.2,.3,.4,.5)),('factor',(1.03,1.06,1.1,1.15))):
        best=(0,0)
        for b in grid:
            c=np.maximum(x+b*(x-w),0) if kind=='trend' else x*b; s,t=sc(f'day {g} {kind} {b}',y,x,c,day)
            if t<=0 and s<best[0]: best=(s,b)
        P[g,kind]=best[1]
print(P)
for g,Ls in G.items():
    y,x,w,day=get(Ls,True)
    if P[g,'trend']: sc(f'CHECK {g} trend {P[g,"trend"]}',y,x,np.maximum(x+P[g,'trend']*(x-w),0),day)
    if P[g,'factor']: sc(f'CHECK {g} factor {P[g,"factor"]}',y,x,x*P[g,'factor'],day)
