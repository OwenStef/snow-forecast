from fairw import *
n=pd.read_csv('ski_near.csv'); s=set(n[(n.km<3.3)&~n.region.str.startswith('bc-')].id); G=np.where([a in s for a in p.id],F,np.nan); print('SKI')
for t in sets: fair('at ski areas, '+t[0],*t[1:],G)
