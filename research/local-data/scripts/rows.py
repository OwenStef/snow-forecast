import numpy as np,re
def rows(f):
    g=np.load(f); mu,sd,B=g['mu'],g['sd'],g['B']; W=B[1:]/sd[:,None] if B.shape[0]==len(mu)+1 else None; return np.vstack([B[0]-(mu[:,None]*W).sum(0),W])
fmt=lambda W:',\n'.join('  ['+', '.join('0' if abs(v)<1e-9 else f'{v:.4g}' for v in r)+']' for r in W)
A=rows('/tmp/w/fitG2.npz'); t=open('/home/user/snow-forecast/public/pit/far.mjs').read(); K=eval(t[t.index('KIND = [')+7:t.rindex('];')+1]); print(np.abs(A-np.array(K)).max()); print(A[:3].round(3)); print(rows('/tmp/w/fitAlps.npz')[:3].round(3)); open('/tmp/w/alpsrows.txt','w').write(fmt(rows('/tmp/w/fitAlps.npz')))
