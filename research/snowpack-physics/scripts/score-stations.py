import csv,collections,numpy as np,sys
R=collections.defaultdict(dict)
for f in sys.argv[1:]:
  for r in csv.reader(open(f)):R[(r[0],r[1],r[2])][r[3]]=[float(x) if x else np.nan for x in r[4:]]
names=sorted({k[2] for k in R});md=['12-01','01-01','02-01','03-01','04-01','04-15','05-01','05-15']
sid=sorted({k[:2] for k in R});print(len(sid),'station winters')
for n in names:
  print('\n',n,'day | n | water model/measured median, abs err % | depth | density | melt-form share | facet share | wet share')
  for m in md:
    A=[]
    for s in sid:
      d=f"{int(s[1])+(m<'09')}-{m}";q=R.get((*s,n),{});v=q.get(d);ref=[R.get((*s,k),{}).get(d) for k in names]
      if any(x is None for x in ref):continue
      if v and v[7]>3 and v[8]>15 and v[1]>0:A.append((v[0]/(v[7]*25.4),v[1]/(v[8]*2.54),v[2],v[3],v[4]))
    A=np.array(A)
    if len(A)>4:print(m,len(A),'%.2f %.0f%% | %.2f %.0f%% | %.2f | %.2f %.2f %.2f'%(np.median(A[:,0]),100*np.median(abs(A[:,0]-1)),np.median(A[:,1]),100*np.median(abs(A[:,1]-1)),np.median(A[:,0]/A[:,1]),*A[:,2:].mean(0)))
  # peak date and melt-out errors
  P=[];O=[];
  for s in sid:
    q=R[(*s,n)];ds=sorted(q);w=np.array([q[d][0] for d in ds]);o=np.array([q[d][7]*25.4 for d in ds])
    if np.isnan(o).mean()>.1 or np.nanmax(o)<150:continue
    P.append(int(np.argmax(w))-int(np.nanargmax(o)))
    a=np.nanargmax(o);h=[i for i in range(a,len(o)) if o[i]<.5*np.nanmax(o)];b=np.argmax(w);g=[i for i in range(b,len(w)) if w[i]<.5*w.max()]
    if h:O.append((g[0] if g else len(w))-h[0])
  print('peak day error median',np.median(P),'| day half melted error median',np.median(O),'n',len(O),'spread',np.percentile(O,[25,75]))
