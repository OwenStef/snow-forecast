# snow courses: height rate x rain-snow rule x melt
import json,numpy as np,datetime as dt,sys,itertools,os
sys.path.insert(0,'py'); import ifs; from hgt import grid
C=json.load(open('coef.json')); W={'CA','ID','MT','CO','OR','WY','WA','NV','UT','AZ','NM'}; P=[p for p in json.load(open('P.json')) if p['id'].split(':')[1] in W]
lg=lambda x:np.log((x+.03)/(1.03-x)); ND=158; D=[]
for p in P:
    i=ifs.idx(p['lat'],p['lon']); z=np.load(f'ifs/{i}.npz'); sf=np.load(f'sf/{i}.npy'); pr=json.load(open(f"prism/{p['id'].replace(':','_')}.json")); E=pr['meta']['elev']*.3048; me=float(z['elev'])
    if E<-500: continue
    for y in(2020,2021):
        o=(dt.date(y,10,1)-dt.date(2020,10,1)).days; s=slice(o*24+8,(o+ND)*24+8); T=z['temperature_2m'][s].reshape(ND,24);R=np.nan_to_num(z['precipitation'][s]).reshape(ND,24);F=np.nan_to_num(sf[s]).reshape(ND,24)
        x=np.array([v if v is not None and v>=0 else 0 for _,v,_ in pr['data'][o+1:o+1+ND]],float)*25.4
        if len(x)<ND: x=np.pad(x,(0,ND-len(x)))
        w=(R+.002)/(R+.002).sum(1,keepdims=True); dz=(p['el']-me)/1000; g=grid(p,y)
        ob=[((dt.date.fromisoformat(d)-dt.date(y,10,1)).days-1,v) for d,v in p['obs'].items() if f'{y}-10'<=d<=f'{y+1}-04' and v>=100]
        if ob and g: D.append(dict(id=p['id'],y=y,x=x,T=T.mean(1)-6.5*dz,Tw=(T*w).sum(1)-6.5*dz,Tx=T.max(1)-6.5*dz,sh=np.clip(F.sum(1)/(R.sum(1)+.048),0,1) if 0 else np.clip((F.sum(1))/np.maximum(R.sum(1),.05),0,1),dz=dz,h=(p['el']-E)/100,r=g[2][0],h4=(p['el']-g[4])/100,W4=g[5]/g[1],ob=ob,el=p['el']))
def frac(d,kind):
    if kind=='old': return np.clip((2-d['T'])/2,0,1)
    if kind=='half0': return np.clip((1-d['Tw'])/2,0,1)
    if kind=='air': return 1/(1+np.exp(.64*2*(d['Tw']-.01)))
    p=1/(1+np.exp(-(C['b']+C['w'][0]*d['Tw']+C['w'][1]*lg(d['sh'])+C['w'][2]*d['dz'])))
    return p if kind=='share' else np.clip((p-.5)*2+.5,0,1)
def height(d,k):
    if k=='4%': return np.exp(.04*d['h'])
    if k=='2%': return np.exp(.02*d['h'])
    if k=='0': return 1
    if k=='map': return np.exp((.005+.43*d['r'])*d['h'])
    if k=='between': return d['W4']*np.exp(.03*d['h4'])
def swe(d,h,f,mf,tm=0):
    p=d['x']*height(d,h); fr=frac(d,f); s=0; o=np.empty(ND); sn=p*fr
    for i in range(ND): s=max(0,s+sn[i]-mf*max(0,d['T'][i]-tm)); o[i]=s
    return o
def score(y,h,f,mf,tm=0,DD=None):
    e=[];g=[]
    for d in (DD or D):
        if d['y'] not in y: continue
        s=swe(d,h,f,mf,tm)
        for i,v in d['ob']: e.append((s[min(i,ND-1)]-v)/v); g.append(d['id'])
    return np.array(e),g
sm=lambda e:f'miss {100*np.median(abs(e)):.1f}%  capped mean {100*np.mean(np.minimum(1,abs(e))):.1f}%  third {100*np.mean(abs(e)<1/3):.0f}%  lean {100*np.median(e):+.0f}%'
if __name__=='__main__':
    print(len(D),'share',np.mean([d['sh'].mean() for d in D]).round(2))
    for f in('old','half0','air','share','sharp'):
        for mf in(.5,1,2): print(f'{f:6s} melt {mf}',sm(score((2020,2021),'4%',f,mf)[0]))
    for h in('0','2%','4%','map','between'): print('height',h,sm(score((2020,2021),h,'share',1)[0]))
