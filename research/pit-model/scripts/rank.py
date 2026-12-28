# how the list of weak layers does with other lengths and rules, on tuning pits
import sys; sys.path.insert(0,'/tmp/w/py'); from score import *
P={p['id']:p for p in json.load(open('/tmp/w/dev.json'))}
def load(d):
    r=[]
    for f in glob.glob(d+'/*.json'):
        x=json.load(open(f)); p=P[x['id']]
        if x.get('stopped') or '1' not in x['prof']: continue
        M=mod(x['prof']['1'],0)
        if M and M[-1][1]>=10: r.append((p,M))
    return r
def ev(name,R,rule,n):
    h=[];c=[];pr=[];pc=[];k=[]
    for p,M in R:
        W=rule(M)[:n]; H=M[-1][1]; q=p['hs']/H; k.append(len(W)); O=obs(p); tol=max(10,.1*p['hs'])
        for x in conc(p): h.append(hit(x,W,q,p['hs'])); c.append(cover(W,q,p['hs']))
        S=[l for l in O if l[2] in PW and l[0]>=8]
        for w in W: pr.append(any(l[0]<=w[2]*q+tol and l[1]>=w[1]*q-tol for l in S)); 
        z=np.linspace(8,p['hs'],100)
        if len(W): 
            for w in W:
                t=(w[2]-w[1])*q; pc.append(np.mean([any(l[0]<=a+t+tol and l[1]>=a-tol for l in S) for a in np.linspace(8,max(9,p['hs']-t),60)]))
    print(f"{name:26s} top{n} listed {np.mean(k):.1f} hit {np.mean(h):.2f} chance {np.mean(c):.2f} gain {np.mean(h)-np.mean(c):+.2f} | listed is in pit {np.mean(pr):.2f} chance {np.mean(pc):.2f}")
if __name__=='__main__':
    R=load(sys.argv[1]); print(len(R),'pits')
    def r2(maxthick,basepen,hmax,dmin):
        def f(L):
            M=merge(L); H=M[-1][1]; c=[]
            for i,l in enumerate(M):
                if l[2] in PW and i and l[0]>=8 and (l[3]<=hmax or l[2]=='S'):
                    up=max(x[3] for x in M[max(0,i-3):i]); s=(up-l[3])+.5*min(l[4],3)+(1.5 if l[2]=='S' else .5 if l[2]=='D' else 0)-basepen*(l[0]/H)
                    if s<dmin: continue
                    a,b=l[0],min(l[1],l[0]+maxthick) # observers mark the top of a thick weak layer
                    c.append((s,a,b,l[2]))
            c.sort(reverse=True); return c
        return f
    for n in (1,2,3,4,6): ev('now',R,lambda L:weak0(L,99),n)
    for a in ((20,0,2.6,-9),(20,0,2.6,1),(20,1,2.6,-9),(20,-1,2.6,-9),(20,0,2,-9),(20,0,3.5,-9)):
        for n in (2,3,4): ev(str(a),R,r2(*a),n)
    def joined(gap,score='max',cap=1e9):
        def f(L):
            H=L[-1][1]; W=[]
            for w in weak0(L,99):
                t=next((x for x in W if w[1]<=x[2]+gap and w[2]>=x[1]-gap and max(w[2],x[2])-min(w[1],x[1])<=cap),None)
                if t: t[1]=min(t[1],w[1]); t[2]=max(t[2],w[2])
                else: W.append(list(w))
            return W
        return f
    print()
    for a in ((0,'max'),(2,'max'),(5,'max'),(2,'max',25),(5,'max',25),(5,'max',15)):
        for n in (2,3,4): ev('joined'+str(a),R,joined(*a),n)
