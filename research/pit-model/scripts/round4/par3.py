import sys; sys.path.insert(0,'/tmp/w/py'); from learn import *
def rule(q,n=2): # the page's rule, as shares of the modeled depth
    L=lay(q); S,_=snow(L,Z); s=S[:,8]-.6*3*S[:,11]; H=L['H']; t=max(10,.1*H)/H; ok=Z*H>=8; o=[]
    for _ in range(n):
        if not ok.any(): break
        i=int(np.argmax(np.where(ok,s,-99))); o.append(Z[i]); ok&=np.abs(Z-Z[i])>2*t
    return o
if __name__=='__main__':
    o=json.load(open('/tmp/w/cmp3.json')); R=load([('dev','/tmp/w/r4/dev')]); bad=0
    for r in R:
        a,b=rule(r['q']),o[str(r['p']['id'])]; bad+=len(a)!=len(b) or any(abs(x-y)>1e-6 for x,y in zip(a,b))
    print(len(R),'pits',bad,'differ')
    R=load([('dev','/tmp/w/r4/dev'),('train2','/tmp/w/r4/train2')]); h=[(hit(c,[(0,z*r['p']['hs'],z*r['p']['hs'],0) for z in rule(r['q'])],1,r['p']['hs']),cover([(0,z*r['p']['hs'],z*r['p']['hs'],0) for z in rule(r['q'])],1,r['p']['hs'])) for r in R for c in r['c']]; print(np.mean(h,0))
