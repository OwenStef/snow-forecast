import sys; sys.path.insert(0,'/tmp/w/py')
from obsfit import *
import pickle; R=pickle.load(open('/tmp/w/hist.pkl','rb')); w=np.array(json.load(open('/tmp/w/weights2.json'))); A=[]
for r in R:
    k,h,s=apply(w,r); L=r['L']; j=r['j']
    for i in range(0,N,2):
        if not np.isnan(r['hd'][i]): A.append((L['rho'][j[i]],r['S'][i,C7]>0,k[i]==C7,r['o'][i]==C7,h[i],r['hd'][i],L['hd'][j[i]],Z[i],r['o'][i]==CL.index('M')))
A=np.array(A,float); print(len(A))
for lo,hi in((0,300),(300,360),(360,420),(420,480),(480,600),(600,950)):
    m=(A[:,1]>0)&(A[:,0]>=lo)&(A[:,0]<hi); q=A[m]
    if len(q)>30: print(f'raw crust rho {lo}-{hi} n{len(q)} observer crust {q[:,3].mean():.2f} wet {q[:,8].mean():.2f} hardness seen {q[:,5].mean():.2f} (sd {q[:,5].std():.2f}) ours {q[:,4].mean():.2f} raw {q[:,6].mean():.2f} | when both crust: seen {q[q[:,3]>0,5].mean():.2f} ours {q[q[:,3]>0,4].mean():.2f}')
q=A[A[:,3]>0]; print('observer crusts: seen %.2f ours %.2f; model has crust there %.2f'%(q[:,5].mean(),q[:,4].mean(),q[:,1].mean()))
