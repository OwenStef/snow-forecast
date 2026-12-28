import json,glob,numpy as np
from scipy.ndimage import map_coordinates,uniform_filter
def blow(f): # mean direction the wind comes from, over cold hours, strong wind counting far more
    r=json.load(open(f))['raw'];v,a,t=[np.array(r[k],float) for k in('vw','dw','ta')];w=v**3*(t<1);a=np.radians(a);x,y=(w*np.sin(a)).sum(),(w*np.cos(a)).sum();return np.degrees(np.arctan2(x,y))%360,np.hypot(x,y)/w.sum()
def shelter(G,az,far,C=10): # how far the horizon rises on that side, degrees, middle of three directions 30 apart
    I,J=np.mgrid[:G.shape[0],:G.shape[1]].astype('f4');o=0
    for d in(-30,0,30):
        a=np.radians(az+d);b=np.full(G.shape,-9.,'f4')
        for r in np.linspace(far/6,far,6): b=np.maximum(b,(map_coordinates(G,[I-np.cos(a)*r/C,J+np.sin(a)*r/C],order=1,mode='nearest')-G)/r)
        o=o+np.degrees(np.arctan(b))/3
    return o
def windy(G,az): return dict(up=shelter(G,az,900)/10,down=shelter(G,az+180,100)/10,wide=np.clip(G-uniform_filter(G,101),-150,150)/50)
if __name__=='__main__':
    for f in sorted(glob.glob('wx20*.json'))+sorted(glob.glob('aso/wx_*.json')): print(f,*[round(float(v),2) for v in blow(f)])
