from cap import *
d=pd.read_parquet('t3.parquet'); t=d[~d.live].reset_index(drop=True); D=d[d.live].reset_index(drop=True); A=['palisades','mammoth','heavenly','kirkwood','deervalley']; SD={1:1.7,2:2.6,3:3.6,4:5.0,5:6.7}
M=lowo(t,lambda:Cap(['mean'],2)); W=lowo(t,Warn); B=lowo(t,Base); c=Cap(['mean'],2).fit(t); w=Warn().fit(t); b=Base().fit(t); g=Cap(['avg'],2).fit(t)
N=np.array([-1.6,-.8,0,.8,1.6]); K=np.exp(-N**2/2); K/=K.sum()
def smear(x,sd): return sum(k*c.p(x.assign(mean=x['mean']+n*sd)) for n,k in zip(N,K))
D['p']=0.
for l,i in D.groupby('lead').groups.items(): D.loc[i,'p']=smear(D.loc[i],SD[l])
D['w']=w.p(D); D['b']=b.p(D); D['pg']=g.p(D); D['p0']=c.p(D)
print('December by lead, Brier x1000'); 
for nm,m in(('five',D.resort.isin(A)),('all',D.lead>0)): print(nm,pd.DataFrame({l:{k:round(1e3*br(D[m&(D.lead==l)],D[m&(D.lead==l)][k]),1) for k in('p','p0','pg','w','b')} for l in range(1,6)}).to_string())
x=D[D.lead==1]; print('resort, Dec day 1: holds/days, sum of chances, chance warn usual | five leads mean')
for r in sorted(x.resort.unique()):
    q=x[x.resort==r]; z=D[D.resort==r]; print(f'{r:14s} {q.y.sum()}/{len(q)} said {q.p.sum():.1f} | {1e3*br(q,q.p):.0f} {1e3*br(q,q.w):.0f} {1e3*br(q,q.b):.0f} | {1e3*br(z,z.p):.0f} {1e3*br(z,z.w):.0f} {1e3*br(z,z.b):.0f}')
print(x[x.resort.isin(A)&((x.p>.25)|(x.y==1))][['resort','day','n','lifts','avg','mean','p','y']].round(2).to_string())
q=pd.concat([t.assign(p=M,w=W,b=B),x]); q=q[q.resort.isin(A)]; k=pd.cut(q.p,[0,.1,.25,.4,.6,.8,1]); print(q.groupby(k).agg(n=('y','size'),said=('p','mean'),held=('y','mean')).round(2).to_string())
print('winter+Dec combined, chance beats warning / usual, by week'); 
for r in A+['jacksonhole','bigsky','parkcity','snowbird']: z=pd.concat([t.assign(p=M,w=W,b=B),x]); z=z[z.resort==r].reset_index(drop=True); print(r,int(z.y.sum()),len(z),[round(1e3*br(z,z[k]),1) for k in('p','w','b')],boot(z,z.p,z.w),boot(z,z.p,z.b))
import json; print(json.dumps({'k':c.th[2]/c.sd.iloc[0],'cap':1/(1+np.exp(-c.th[1])),'mid':{r:c.mu.iloc[0]-c.sd.iloc[0]*(c.th[0]+c.th[3+i])/c.th[2] for i,r in enumerate(c.R)}}))
