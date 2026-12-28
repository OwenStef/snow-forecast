import sys; sys.path.insert(0,'/tmp/w/py')
from obsfit import *
import pickle; R=pickle.load(open('/tmp/w/hist.pkl','rb')); A=[]
WET=[CL.index('C'),CL.index('M')]
for r in R:
    L=r['L']; n=len(L['g']); g=np.array([x=='C' for x in L['g']]); i=0; th=L['bot']-L['top']
    while i<n:
        if g[i]:
            k=i
            while k+1<n and g[k+1]: k+=1
            bot,top=L['bot'][i],L['top'][k]; z=(Z>=top/L['H'])&(Z<=bot/L['H']); near=(Z>=(top-6)/L['H'])&(Z<=(bot+6)/L['H']); o=r['o']
            if z.any(): A.append((bot-top,np.isin(o[z],WET).mean(),np.isin(o[near],WET).any(),(o[near]==C7).any(),L['rho'][i:k+1].mean(),top/L['H'],r['p']['r'] in('WA','OR','CA','ID'),r['p']['m'],near.mean(), np.nanmean(r['hd'][z])))
            i=k+1
        else: i+=1
A=np.array(A,float); base=np.mean([np.isin(r['o'],WET).mean() for r in R]); print('all snow wet/crust',base,len(A))
for lo,hi in((0,2),(2,5),(5,10),(10,20),(20,40),(40,200)):
    q=A[(A[:,0]>=lo)&(A[:,0]<hi)]
    if len(q)>5: print(f'run {lo}-{hi}cm n{len(q)} share crust/melt inside {q[:,1].mean():.2f} any near {q[:,2].mean():.2f} crust near {q[:,3].mean():.2f} hardness {np.nanmean(q[:,9]):.2f} rho {q[:,4].mean():.0f}')
for r_ in(0,1):
    q=A[(A[:,0]>=10)&(A[:,6]==r_)]; print('thick, coast+ID' if r_ else 'thick, other',len(q),q[:,1].mean().round(2),np.nanmean(q[:,9]).round(2))
q=A[A[:,5]<.02]; print('at the surface',len(q),q[:,1].mean(),q[:,2].mean())
