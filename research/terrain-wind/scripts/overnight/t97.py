from t9 import *
D=pd.read_parquet('out/tf7.parquet'); D=D[D[['h_'+m for m in MODELS]].notna().sum(axis=1)>=6]
W={'h':np.array([1,.5,.5,3.6,.5,1.7,.5,.5,.6,.5,1.]),'l':np.array([1,.5,.5,5,.5,.6,.5,.8,.7,.5,.5])}
for q in 'hl':
    for k in list(S)[:2]: rep(q+' rounded '+k,S[k],q,av(XY(S[k],q)[0],W[q]))
    for L in range(1,8): d=D[D.L==L].reset_index(drop=True); rep(f'{q} rounded fall day {L}',d,q,av(XY(d,q)[0],W[q]))
print('HIGH weights +1.6')
for L in range(1,8): d=D[D.L==L].reset_index(drop=True); rep(f'fall day {L}',d,'h',av(XY(d,'h')[0],W['h'])+1.6)
