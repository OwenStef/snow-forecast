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

new=lambda a,b:(lambda H:1+(np.clip(np.exp(a-b*np.log(H/100)),1,1.35)-1)*np.clip((H-10)/20,0,1))
for a,b in((.066,.3),(.044,.34),(.03,.3),(.02,.3),(.0,.3),(0,.25)): say(f'stretch {a} {b}',new(a,b)(H),H>0)
