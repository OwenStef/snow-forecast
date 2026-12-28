from gw import *; from gw2 import skill,ets
x24=L('table_x'); v=G['fitted']; print('\nFRESH: winter 2024-25, fitted weights, once')
for l,z in(('all',x24),('  near ski areas',x24[x24.id.isin(ski)]),('  exposed',x24[x24.id.isin(ex)])):
    sc(z,v,l); A,B=skill(z,E,45),skill(z,v,45); r=np.random.default_rng(0).integers(0,len(A),(2000,len(A))); q=ets(B[r].sum(1))-ets(A[r].sum(1)); print('      45 mph skill change',np.quantile(q,[.025,.975]).round(3))
print('\nweights',dict(zip(M,(v*9).round(2)))); C=pd.read_csv('/mnt/project-files/wind-test/lifts/../scripts/lpts2.csv'); P=pd.read_csv('big/points.csv')
for n,la,lo,cut in(('Palisades Tahoe',39.19,-120.24,29),('Mammoth',37.64,-119.03,34),('Heavenly',38.93,-119.91,36),('Kirkwood',38.68,-120.07,31),('Deer Valley',40.62,-111.49,28)):
    k=P.id[np.hypot((P.lat-la)*69,(P.lon-lo)*54)<=12]; z=pd.concat([t[t.id.isin(k)] for t in(f,w)]); o,c=av(z,E),av(z,v); s=o>=20; print(f'{n:16s} stations {z.id.nunique()}, windier days: new gust {100*(c[s].sum()/o[s].sum()-1):+.0f}%; days at the hold cutoff {(o>=cut).sum()} -> {(c>=cut).sum()}')
