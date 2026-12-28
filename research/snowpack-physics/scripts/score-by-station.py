# Station by station: does the new sky heat make snow water and depth closer? Bootstrap over stations.
import csv,collections,numpy as np,sys
R=collections.defaultdict(dict)
for r in csv.reader(open('x.csv')):
    d=r[3]
    if d[8:] in('01','15') and r[11] and r[12] and float(r[11])>3 and float(r[12])>15:R[(r[0],r[1],d)][r[2]]=(float(r[4])/float(r[11])/25.4,float(r[5])/float(r[12])/2.54)
rng=np.random.default_rng(1)
for lab,mm in(('Dec-Feb',('12','01','02')),('Mar-May',('03','04','05'))):
  q=[(k[0],*[abs(v[n][i]-1) for i in(0,1) for n in('base','cal2')]) for k,v in R.items() if k[2][5:7] in mm and len(v)==2]
  s=sorted({a[0] for a in q});by={a:np.array([b[1:] for b in q if b[0]==a]) for a in s};A=np.concatenate(list(by.values()))
  B=[np.median(np.concatenate([by[a] for a in rng.choice(s,len(s))]),0) for _ in range(1000)];B=np.array(B)
  for i,n in((0,'water'),(2,'depth')):print(lab,n,'days',len(A),'median miss now %.0f%% new %.0f%%'%(100*np.median(A[:,i]),100*np.median(A[:,i+1])),'change 95%% range %.0f to %.0f points'%tuple(100*np.percentile(B[:,i+1]-B[:,i],[2.5,97.5])))
