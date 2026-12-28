import csv,json,datetime as D,re,statistics as S,random,collections
random.seed(1)
R={}
for r in csv.reader(open('/tmp/mcs_daily.csv')):
  try:d=D.date.fromisoformat(r[0])
  except: continue
  R[d]=[float(x) if x else None for x in r[1:]]
one=D.timedelta(1)
def fall(d): # end-of-day convention
  a,b=R.get(d-one),R.get(d)
  if not a or not b or None in(a[2],b[2],a[0],b[0]):return 0
  return max(0,b[2]-a[2],b[0]-a[0])
def spells(d,minlen=4,thr=.1,look=75):
  out=[];x=d;run=0;end=None
  for i in range(look):
    x=d-one*i
    if x.month in(7,8,9,10):break
    if fall(x)<thr:
      if run==0:end=x
      run+=1
    else:
      if run>=minlen:out.append((end,run))
      run=0
  if run>=minlen:out.append((end,run))
  return out # newest first
def since(e,d):
  s=0;x=e+one
  while x<=d:s+=fall(x);x+=one
  return s
rows=[];seen=set()
no=re.compile('Big Creek|Brundage|Copper|Soldier|Anthony|Sargents|Cape Horn|Galena|Bogus|Tamarack|9220|Bob|Shafer|Mores Mountain|12th')
for f in('blog_a','blog_b'):
  for l in open(f'/tmp/agents/{f}.jsonl'):
    r=json.loads(l)
    if len(r['date'])!=10 or no.search(r['place']) or not r['concern_depth_cm'] or not r['concern_layer']:continue
    d=D.date.fromisoformat(r['date'])
    k=(d,round(r['concern_depth_cm'],-1))
    if k in seen or d not in R:continue
    seen.add(k);t=(r['concern_layer']+' '+str(r['why_it_formed'])).lower()
    pers=bool(re.search('facet|hoar|crust|persistent',r['concern_layer'].lower()))
    rows.append((d,r['concern_depth_cm'],pers,r['concern_layer'],d.year+(d.month>8)))
print('usable',len(rows),'persistent',sum(x[2] for x in rows),'winters',len({x[4] for x in rows}))
def depth_all(d,dens): return [(since(e,d)*2.54/dens,run,e) for e,run in spells(d) if since(e,d)>=.3]
def ev(rows,name,pred):
  E=[abs(pred(r)-r[1]) for r in rows if pred(r) is not None]
  print(f'{name:42s} n={len(E)} median err {S.median(E):.0f} cm, within 15 cm {sum(e<=15 for e in E)/len(E):.0%}')
for lab,sub in(('all',rows),('persistent',[r for r in rows if r[2]]),('storm/other',[r for r in rows if not r[2]])):
  print('==',lab)
  W={w:[r for r in sub if r[4]!=w] for w in{r[4] for r in sub}}
  med={w:S.median(r[1] for r in v) for w,v in W.items()}
  ev(sub,'guess usual depth',lambda r:med[r[4]])
  fr={w:S.median(r[1]/(R[r[0]][1]*2.54) for r in v if R[r[0]][1]) for w,v in W.items()}
  ev(sub,'same share of station depth',lambda r:fr[r[4]]*R[r[0]][1]*2.54)
  def newest(r,dens): 
    c=depth_all(r[0],dens); return c[0][0] if c else None
  def longest(r,dens):
    c=depth_all(r[0],dens); return max(c,key=lambda z:z[1])[0] if c else None
  def best(fn):
    o={}
    for w,v in W.items():
      o[w]=min([.1,.13,.16,.2,.25,.3],key=lambda q:S.median([abs((fn(r,q) if fn(r,q) is not None else med[w])-r[1]) for r in v]))
    return o
  for nm,fn in(('newest dry spell',newest),('longest dry spell',longest)):
    b=best(fn);ev(sub,nm+' (else usual)',lambda r:(fn(r,b[r[4]]) if fn(r,b[r[4]]) is not None else med[r[4]]))
  # storm total last 7 days
  def st(r,q): 
    s=sum(fall(r[0]-one*i) for i in range(7));return s*2.54/q
  b=best(st);ev(sub,'last 7 days of snow',lambda r:st(r,b[r[4]]))
  # any spell close?
  b=best(newest);h=[any(abs(c[0]-r[1])<=15 for c in depth_all(r[0],b[r[4]])) for r in sub]
  nc=S.mean(len(depth_all(r[0],b[r[4]])) for r in sub);print('any of the spells within 15 cm',f'{sum(h)/len(h):.0%}','mean spells',round(nc,1))
# base rates
per=sorted({r[0] for r in rows if r[2]});sto=sorted({r[0] for r in rows}-set(per))
winters={r[4] for r in rows}
allw=[d for d in R if d.month in(12,1,2,3) and d.year+(d.month>8) in winters]
def feat(d):
  sp=spells(d,look=30);last3=sum(fall(d-one*i) for i in range(3));w7=sum(fall(d-one*i) for i in range(7))
  T=[R[d-one*i][3] for i in range(7) if R.get(d-one*i) and R[d-one*i][3] is not None]
  Tn=[R[d-one*i][4] for i in range(14) if R.get(d-one*i) and R[d-one*i][4] is not None]
  return {'dry spell 4+ days in last 30, then 0.3in+':any(since(e,d)>=.3 for e,n in sp),'dry spell 7+ days in last 30, then 0.3in+':any(n>=7 and since(e,d)>=.3 for e,n in sp),'0.5in+ in last 3 days':last3>=.5,'1in+ in last 7 days':w7>=1,'day over 36F in last 7':bool(T) and max(T)>36,'night under 5F in last 14':bool(Tn) and min(Tn)<5,'station depth under 100 cm':(R[d][1] or 0)*2.54<100}
F={n:[feat(d) for d in x] for n,x in(('pers',per),('storm',sto),('all',allw))}
print({k:len(v) for k,v in F.items()})
for k in F['all'][0]: print(f'{k:45s}',*[f"{n} {S.mean(x[k] for x in v):.0%}" for n,v in F.items()])
