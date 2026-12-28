# how much of the model's leftover pattern comes back in other winters at the same square (needs finer terrain or wind, not weather)
import numpy as np
from fix import *
import sys
d=dict(np.load(sys.argv[1]));d.pop('flights');u=(d['tree']<.1)&(d['half']==0)&(d['obs']>=0);D={k:v[u] for k,v in d.items()}
key=np.unique(np.stack([D['x'],D['y']]),axis=1,return_inverse=True)[1].ravel();ff=np.unique(D['fl'],return_inverse=True)[1];n=np.bincount(ff);M=lambda v:(np.bincount(ff,v)/n)[ff];o=M(D['obs']);big=o>40
e=(D['obs']-o-(D['mod']-M(D['mod'])))/o;base=[];got=[]
for w in np.unique(D['win']):
    a=(D['win']!=w)&big;s=np.bincount(key,e*a,key.max()+1);c=np.bincount(key,a,key.max()+1);t=(D['win']==w)&big&(c[key]>=2);p=(s/np.maximum(c,1))[key]
    base.append(np.abs(e[t]).mean());got.append(np.abs(e[t]-p[t]).mean());print(w,t.sum(),'pattern miss %.1f%%, with the same square in other winters %.1f%%, r %.2f'%(100*base[-1],100*got[-1],np.corrcoef(e[t],p[t])[0,1]))
