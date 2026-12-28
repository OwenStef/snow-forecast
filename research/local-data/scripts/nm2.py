exec(open('nm.py').read().split("if __name__")[0]); from prof import snowi
def zl(L): return (L['top']+L['bot'])/2/L['H']
XL=[np.concatenate([where2(r,zl(r['L']),'climate'),snowi(r['L'])],1) for r in R]
def named(P,L,t,T=3): # layer by layer, one thin crust per block of model crust, as observer.mjs does
    n=len(P); own=np.array(L['g']); Q=P.copy(); Q[:,6]=-1; c=Q.argmax(1); cr=np.where((own=='C')&(P[:,6]>=t),P[:,6],0); top,bot=L['top'],L['bot']; i=0
    while i<n:
        k=i
        if cr[i]:
            while k+1<n and cr[k+1]: k+=1
            a=i+int(np.argmax(cr[i:k+1])); b=a
            while bot[a]-top[b]<T and (a>i or b<k):
                if a>i: a-=1
                else: b+=1
            c[a:b+1]=6
        i=k+1
    return [CL[x] for x in c]
def ongrid(r,c): return [c[j] for j in r['j']]
if __name__=='__main__':
    rep('page now',page); M=json.load(open('nmtmp.json')) if 0 else None
    for near in(4,):
        o=[None]*len(R)
        for part in(0,1):
            for f in range(5):
                tr=[i for i in range(len(R)) if F[i]!=f]; w=np.concatenate([np.full(len(R[i]['o'][k]),near if NA[i]==part else 1.) for i in tr]); G=fit(np.concatenate([X[i][k] for i in tr]),np.concatenate([R[i]['o'][k] for i in tr]),8,1e-2,w)
                for i in range(len(R)):
                    if F[i]==f and NA[i]==part: o[i]=prob(G,XL[i])
        import pickle; pickle.dump({R[i]['p']['id']:o[i] for i in range(len(R))},open('nmP.pkl','wb'))
        for t in(.07,.15,.25): 
            g=[ongrid(r,named(p,r['L'],t)) for r,p in zip(R,o)]; rep(f'refit thin crust {t}',g); cr=lambda G,H:np.array([any(c=='C' for c,z in zip(x,Z*h) if z<100) for x,h in zip(G,H)]); a=cr(O,[r['p']['hs'] for r in R]); b=cr(g,[r['H'] for r in R]); q=cr(page,[r['H'] for r in R]); print('   crust top meter: pits %.2f refit %.2f right %.2f | page %.2f right %.2f'%(a.mean(),b.mean(),(a==b).mean(),q.mean(),(a==q).mean()))
