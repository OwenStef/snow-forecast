# depth of old and new runs before any stretch, and the stretch the new ones want
import json,sys,numpy as np
from scipy.optimize import minimize
D=[]
for f,s in[x.split(':') for x in sys.argv[1:]]:
    P={p['id']:p for p in json.load(open(f'/tmp/w/{s}.json'))}
    for o in json.load(open(f'/tmp/w/{f}.json')):
        p=P[o['id']]
        if o['H']>10: D.append((o['H'],p['hs'],int(p['t'][5:7])))
D=list({tuple(d) for d in D});H,h,m=np.array(D,float).T;y=np.log(h/H);early=(m<=2)|(m>=10)
old=lambda H:1+(np.clip(np.exp(.066-.3*np.log(H/100)),1,1.35)-1)*np.clip((H-10)/20,0,1)
def say(n,k,w): e=np.log(H*k/h)[w];print(f"{n:22s} n{len(e)} median miss {np.median(abs(np.exp(e)-1)):.3f} mean |log| {np.minimum(1,abs(e)).mean():.3f} bias {np.median(e):+.3f}")
for lab,w in(('all',H>0),('Oct-Feb',early),('Mar on',~early)): say(lab+' none',1,w);say(lab+' old stretch',old(H),w)
for a,b in((0,45),(45,70),(70,100),(100,140),(140,200),(200,500)):
    w=(H>=a)&(H<b);print(f'model {a}-{b} cm n{w.sum()} pit/model {np.exp(np.median(y[w])):.2f}')
g=lambda t:np.minimum(1,abs(y-t[0]-t[1]*np.log(H/100))).mean();r=minimize(g,[0,-.2],method='Nelder-Mead');print('fit',r.x.round(3),r.fun.round(4))
