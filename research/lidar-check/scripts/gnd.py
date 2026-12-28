import numpy as np,os,json
from rasterio.warp import transform
from lid import X0,Y1,C5
S=json.load(open('/home/user/snow-forecast/public/pit/stations.json'));s=next(x for x in S if x[1]=='Mores Creek Summit');x,y=[v[0] for v in transform(4326,32611,[s[3]],[s[2]])];c,r=int((x-X0)//C5),int((Y1-y)//C5);print(s,r,c)
g=[]
for f in sorted(os.listdir('l')):
    q=np.load('l/'+f);d=f[:-4];g.append(np.where((q['sv']>.5)&(q['dv']>.5),q['dtm']-q['sd'],np.nan)) if len(g)<9 else 0
    w=int(d[:4])-(int(d[5:7])<9);p=json.load(open(f'wx{w}.json'))['st'][0]['days'].get(d,{}).get('depth');k=q['sd'][r-3:r+4,c-3:c+4];print(d,'SNOTEL',p and round(p*2.54),'cm; lidar within 15 m, 10-50-90%',(np.nanpercentile(k,[10,50,90])*100).round())
g=np.array(g);G=np.nanmedian(g,0).astype('f4');np.save('ground5.npy',G);print('ground spread between flights, m, 50 and 90%:',np.nanpercentile(np.nanstd(g,0),[50,90]).round(3))
