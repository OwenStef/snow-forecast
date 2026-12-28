# place, slope, aspect and height of each western US pit; nothing about the snow
import tarfile,sys,re,json
t=tarfile.open(sys.argv[1]); o=[]; W={'CA','OR','WA','ID','MT','WY','UT','CO','NV','NM','AZ','AK'}; S=set()
def g(b,k): m=re.search(rf'<caaml:{k}>(.*?)</caaml:{k}>',b,re.S); return m and re.sub(r'<[^>]+>',' ',m[1]).strip()
for m in t:
    if not m.name.endswith(('.xml','.caaml')): continue
    b=t.extractfile(m).read().decode('utf8','ignore'); r=g(b,'region') or ''; 
    if g(b,'country')!='US' or r not in W: continue
    q=re.search(r'<gml:pos>(.*?)</gml:pos>',b); i=re.search(r'gml:id="[^"]*?-?(\d+)"',b)
    if q and i and i[1] not in S: S.add(i[1]); o.append(dict(id=i[1],c='US',r=r,pos=q[1].strip(),el=g(b,'validElevation'),sl=g(b,'validSlopeAngle'),**{'as':g(b,'validAspect')}))
print(len(o),o[:2]); json.dump(o,open(sys.argv[2],'w'))
