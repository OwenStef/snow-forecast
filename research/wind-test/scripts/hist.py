import subprocess,sys,io,json,re,pandas as pd,html
repo,out=sys.argv[1:3]; g=lambda *a:subprocess.run(['git','-C',repo,*a],capture_output=True,text=True,errors='replace').stdout
C=[l.split(' ',1) for l in g('log','--reverse','--format=%H %cI').splitlines()]; L=[];R=[]
import collections
p=subprocess.Popen(['git','-C',repo,'cat-file','--batch'],stdin=subprocess.PIPE,stdout=subprocess.PIPE)
def cat(o):
    p.stdin.write((o+'\n').encode()); p.stdin.flush(); h=p.stdout.readline().split()
    if h[-1]==b'missing': return None
    n=int(h[2]); b=p.stdout.read(n); p.stdout.read(1); return b.decode('utf8','replace')
for h,t in C:
    a=cat(h+':lifts.csv'); r=cat(h+':report.html')
    if a:
        try: d=pd.read_csv(io.StringIO(a)); d['t']=t; L.append(d.reset_index(drop=True))
        except Exception as e: print(t,e)
    if r: R.append((t,re.sub(r'\s+',' ',html.unescape(re.sub('<[^>]+>',' ',r))).strip()))
L=pd.concat(L,ignore_index=True); L.to_parquet(out+'_lifts.parquet') if 0 else L.to_pickle(out+'_lifts.pkl'); json.dump(R,open(out+'_rep.json','w')); print(len(C),len(L),len(R),len(set(x[1] for x in R)))
print(L.groupby('name').t.agg(['min','max','size']).to_string()); print(L.status.value_counts().head(20)); 
for c in('opening','statusDetail','comment','notes','global_status'): 
    if c in L: print(c,L[c].astype(str).value_counts().head(12).to_dict())
