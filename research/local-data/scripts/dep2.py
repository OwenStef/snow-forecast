src=open('dep.py').read(); exec(src[:src.index("for g,n in")])
print(C.Counter((p['c'],round(p['lat']),round(p['lon'])) for p,_,_ in R if p['c'] in('IT','ES','BG','AU')).most_common(14))
for c in('ES','AU','BG','NZ','AR','CL','CH','SE','NO','FI'):
    q=[z for z in R if z[0]['c']==c]; hs=np.array([p['hs'] for p,_,_ in q]); H=np.array([h for _,h,_ in q]); B=np.array([h*b for _,h,b in q])
    if len(q)<10: continue
    for nm,key in(('squares',lambda p:p['cell']),('winters',lambda p:str(p['y']))):
        u=sorted({key(p) for p,_,_ in q}); s=B.copy(); w=B.copy(); by=lambda h:1+(np.clip(np.exp(.066-.3*np.log(np.maximum(h,5)/100)),1,1.35)-1)*np.clip((h-10)/20,0,1); fs=[]
        for v in u:
            te=np.array([key(p)==v for p,_,_ in q]); 
            if te.all(): continue
            m=lambda x:np.exp(-np.median(np.log(x[~te]/hs[~te]))*(~te).sum()/((~te).sum()+10)); a=m(B); s[te]=B[te]*a; fs.append(a)
            g=np.arange(.8,3,.05); e=[abs(np.median(np.log(H[~te]*k*by(H[~te]*k)/hs[~te]))) for k in g]; k=1+(g[int(np.argmin(e))]-1)*(~te).sum()/((~te).sum()+10); w[te]=H[te]*k*by(H[te]*k)
        print(c,len(q),nm,len(u),'page',f((B-hs)/hs),'| depth times %.2f'%np.median(fs),f((s-hs)/hs),'| before stretch',f((w-hs)/hs))
