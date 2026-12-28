import subprocess,json,collections,re,datetime as dt,zoneinfo as z
R='/home/user/orlandocastiglioni/indiepeaks-lift-status'; H=collections.defaultdict(list); t=None
for l in open('/tmp/w/ir.txt'):
    if l[0]=='C': t=dt.datetime.fromisoformat(l[2:].strip())
    elif l[0]==':': a=l.split(); H[a[5][7:-5]].append((t,a[3]))
ids=sorted({b for v in H.values() for _,b in v}); p=subprocess.run(['git','-C',R,'cat-file','--batch'],input='\n'.join(ids).encode()+b'\n',capture_output=True).stdout; S={}; i=0
for b in ids:
    e=p.index(b'\n',i); w=p[i:e].split()
    if w[1]==b'missing': i=e+1; continue
    n=int(w[2]); 
    try: S[b]=json.loads(p[e+1:e+1+n])['lifts']['status']
    except Exception: pass
    i=e+2+n
TZ=collections.defaultdict(lambda:'America/New_York',{'timberline-lodge':'America/Los_Angeles','mthigh':'America/Los_Angeles','white-pass':'America/Los_Angeles','mission-ridge':'America/Los_Angeles','purgatory':'America/Denver','arizona-snowbowl':'America/Phoenix'}); B=json.load
for r,v in H.items():
    v.sort(); tz=z.ZoneInfo(TZ[r]); D=collections.defaultdict(lambda: collections.defaultdict(float)); O=collections.defaultdict(set); v.append((v[-1][0]+dt.timedelta(minutes=30),v[-1][1]))
    for (a,b),(c,_) in zip(v,v[1:]):
        x=a.astimezone(tz); c=c.astimezone(tz)
        while x<c:   # status stays as it was until the next change
            if 9<=x.hour<16:
                for k,s in S.get(b,{}).items():
                    if s=='hold': D[str(x.date())][k]+=.5
                    if s=='open': O[str(x.date())].add(k)
            x+=dt.timedelta(minutes=30)
    d=[q for q in D if O[q]]; print(f'{r}: changes {len(v)-1}, days running {sum(bool(q) for q in O.values())}, hold days 9-4 while something ran {len(d)}, 2+ lifts {sum(len(D[q])>1 for q in d)}'); print('   ',{q[5:]:{k[:16]:h for k,h in D[q].items()} for q in sorted(d)[-6:]})
