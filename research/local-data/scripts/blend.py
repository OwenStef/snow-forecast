import os; 
from crs2 import *
S={}
for f in os.listdir('snd1'):
    for i,x in json.load(open('snd1/'+f)).items(): S[i,f[:-5]]=x
R=[]
for d in D:
    o=swe2(d,'share',.2,2,.5,0)*1.09
    for i,v in d['ob']:
        k=(d['id'],str(dt.date(d['y'],10,1)+dt.timedelta(i+1)))
        if k in S and S[k].get('swe',-1)>=0: R.append((o[min(i,ND-1)],S[k]['swe'],v,d['y'],d['id'],float((d['T'][30:120]).mean())))
a,b,v=[np.array([r[k] for r in R],float) for k in(0,1,2)]; y=np.array([r[3] for r in R]); r=lambda s,m:'miss %.1f mean %.1f lean %+.0f within third %.2f'%(100*np.median((abs(s-v)/v)[m]),100*np.mean(np.minimum(1,abs(s-v)/v)[m]),100*np.median(((s-v)/v)[m]),np.mean((abs(s-v)/v)[m]<.333))
for Y in(2020,2021):
    m=y==Y; print(Y,m.sum()); print('  PRISM M1',r(a,m)); print('  SNODAS',r(b,m))
    for w in(.2,.3,.4,.5,.6): print('  blend SNODAS',w,r(np.exp((1-w)*np.log(a+10)+w*np.log(b+10))-10,m), '| plain', r((1-w)*a+w*b,m))
print('error correlation',np.corrcoef(np.log((a+10)/(v+10)),np.log((b+10)/(v+10)))[0,1])
json.dump(R,open('blend.json','w'))
