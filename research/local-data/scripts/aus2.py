import json,os,numpy as np
P={p['id']:p for p in json.load(open('aus.json'))}; R=[(P[f[:-5]],json.load(open('eo/aus/'+f))['H']) for f in os.listdir('eo/aus') if f.endswith('.json')]
by=lambda h:1+(min(1.35,max(1,np.exp(.066-.3*np.log(max(h,5)/100))))-1)*min(1,max(0,(h-10)/20))
for n in('Sp','Th'):
    q=sorted([(p['id'][4:],p['hs'],h,h*by(h)) for p,h in R if p['id'][2:4]==n]); print(n,[(a,b,round(c),round(d)) for a,b,c,d in q]); a=np.array([z[1:] for z in q if z[1]>=30]); r=a[:,2]/a[:,0]; print(' total ratio %.2f median ratio %.2f'%(a[:,2].sum()/a[:,0].sum(),np.median(r)), len(a))
