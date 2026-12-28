from t9 import *
t=S['24-25']
for q in 'hl':
    print({'h':'HIGH','l':'LOW'}[q])
    for n in('T1','T2','T3','T4'):
        for k in list(S)[1:]: rep(n+' '+k,S[k],q,cross(n,S[k],q,t))
