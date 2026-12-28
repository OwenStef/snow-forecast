# made-up flights with a known answer, to test prep.py and score.py: depth = 100 cm + 5 cm per 100 m, 40 cm less on south slopes
import numpy as np,math,os
from rasterio.warp import transform
from scipy.ndimage import map_coordinates
from lid import X0,Y0,X1,Y1,C5
q=np.load('mt14.npz');x=X0+(np.arange((X1-X0)//C5)+.5)*C5;y=Y1-(np.arange((Y1-Y0)//C5)+.5)*C5;X,Y=np.meshgrid(x,y)
lo,la=map(np.array,transform(32611,4326,X.ravel(),Y.ravel()));n=512*2**14;s=np.sin(np.radians(la))
H=map_coordinates(q['h'],[(.5-np.log((1+s)/(1-s))/4/np.pi)*n-.5-q['y0'],(lo+180)/360*n-.5-q['x0']],order=1,mode='nearest').reshape(X.shape).astype('f4');np.save('mt14_utm5.npy',H)
gy,gx=np.gradient(H,5);asp=np.arctan2(-gx,gy);ang=np.arctan(np.hypot(gx,gy))
sd=(1+.0005*(H-2000)-.4*np.maximum(0,-np.cos(asp))*(ang>.17)).astype('f4');o=np.ones_like(H);os.makedirs('lf',exist_ok=True)
for i,d in enumerate(['2022-02-17','2022-03-17','2022-04-07']): np.savez(f'lf/{d}.npz',sd=sd,sv=o,dtm=H+sd,dv=o,ch=o*0,cv=o,hi=(X%700<200)*1.)
