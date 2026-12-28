from tune import *
def run(g):
    ld=load(g); da,db=ld[2],ld[5]; blk=lambda d:((d-np.datetime64('2024-01-01'))/np.timedelta64(10,'D')).astype(int); base=.7 if g=='alaska' else 1.; res={}
    for which in (1,2):
        T={}
        for f in range(5):
            ta,tb=blk(da)%5!=f,blk(db)%5!=f; ss=sets(ld,which,ta,tb); c=cand(ss,which)
            if g=='alaska': c={n:(w,.7) for n,(w,k) in c.items() if 'scale' not in n}; 
            for s,(R,y) in enumerate(sets(ld,which,~ta,~tb)):
                e=base*mix(R,EQ)
                for n,(w,k) in c.items():
                    x=k*mix(R,w); st=(y>=12.7)|(e>=12.7); T.setdefault((n,s),[]).append(np.stack([abs(x-y),abs(e-y),x,y,e,st],1))
        out={}
        for n in {a for a,_ in T}:
            v=[]
            for s in sorted({b for a,b in T if a==n}):
                z=np.concatenate(T[n,s]); z=z[np.isfinite(z).all(1)]; q=z[z[:,5]>0]; v.append([(z[:,0].mean()/z[:,1].mean()-1)*100,(q[:,0].mean()/q[:,1].mean()-1)*100,abs(z[:,2].sum()/z[:,3].sum()-1)*100-abs(z[:,4].sum()/z[:,3].sum()-1)*100,(z[:,4].sum()/z[:,3].sum()-1)*100])
            out[n]=np.mean(v,0).round(1).tolist()+[len(v)]
        ok={n:v for n,v in out.items() if n!='equal' and v[1]<=0 and v[2]<=1 and v[0]<=-1}; res[which]=(min(ok,key=lambda n:ok[n][0]) if ok else None,out)
    return g,res
if __name__=='__main__':
    ch={}
    with P(4) as ex:
        for g,r in ex.map(run,['alaska','canada-bc','canada-alberta','canada-east','northeast','midwest','mid-atlantic','japan','alps','spain','scandinavia']):
            ch[g]={k:r[k][0] for k in r}
            for k in (1,2): print(g,'day 1' if k==1 else 'days 2-4','PICK',r[k][0],'| miss%, storm miss%, bias size change, bias of today:',{n:v for n,v in sorted(r[k][1].items())})
    json.dump(ch,open('out/choice.json','w'))
