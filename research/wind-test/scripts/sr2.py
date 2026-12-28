from fitlift import *
A=pd.read_pickle('sr/A.pkl'); az={'Aurora Peak Quad':196,'Barker':212,'Chondola':254,'Jordan Express':223,'White Heat Quad':220,'Spruce Peak Triple':237,'White Cap Quad':240,'Little White Cap Quad':200,'Locke Mountain Triple':197}
go(A,az,list(az))
q=A[(A.sp>=30)&(A.sp<50)&A.lift.isin(list(az))]; print('30-50 mph, equal speed'); f=lambda g:f'{int(g.y.sum())}/{len(g)}'
print(q.groupby(['lift',pd.cut(q.dir,[-1,60,150,195,285,361],labels=['N-NE','E-SE','S','SW-W','WNW-N'])]).apply(f).unstack().to_string())
# winter left out, all lifts
for n in('speed','compass'):
    o=[]
    for w in range(2020,2024):
        T=B=0;h=e=0
        for l in az:
            q=A[A.lift==l]; s=q.sp.values; r=np.radians(q.dir.values); M=s[:,None] if n=='speed' else np.c_[s,s*np.sin(r),s*np.cos(r)]; t=(q.win!=w).values; y=q.y.values
            if (~t).sum()<5: continue
            p=mp(SS(),LR()).fit(M[t],y[t]).predict_proba(M[~t])[:,1]; T+=ll(y[~t],p).sum(); B+=ll(y[~t],np.full((~t).sum(),y[t].mean())).sum(); h+=y[~t].sum(); e+=p.sum()
        o.append(f'{w}: skill {1-T/B:.2f} held {h} said {e:.0f}')
    print(n,o)
