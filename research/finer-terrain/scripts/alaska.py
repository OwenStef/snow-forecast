import sys; sys.argv=['x']; sys.path.insert(0,'/mnt/project-files/finer-terrain/scripts'); from slope import *
P=[p for p in json.load(open('else.json')) if p['c']=='US' and p['lat']>54]+[]
allp=json.load(open('/mnt/project-files/pit-model/pits-elsewhere.json')); w=json.load(open('west.json')); S={p['id'] for p in P}; seen=set()
extra=[]
for p in allp+w:
    try:
        la,lo=map(float,p['pos'].split()); sl=float(p['sl']); el=float(p['el'])
        if p['c']!='US' or la<54 or p['id'] in S or not 10<=sl<=50 or p['as'] not in AS: continue
        c=(round(la*1112),round(lo*500)); 
        if c in seen: continue
        seen.add(c); extra.append(dict(id=p['id'],c='US',r='AK',lat=la,lon=lo,el=el,sl=sl,asp=AS[p['as']]))
    except Exception: pass
with cf.ThreadPoolExecutor(24) as x: R=[r for r in x.map(one,extra) if r]
api(R); P+=[r for r in R if 'a' in r]; print(len(P))
def usgs(p):
    n=65; s=160/math.cos(math.radians(p['lat'])); X=(p['lon'])/180*20037508.342789; Y=math.log(math.tan(math.pi/4+math.radians(p['lat'])/2))*6378137
    b=get(f"https://elevation.nationalmap.gov/arcgis/rest/services/3DEPElevation/ImageServer/exportImage?bbox={X-s/2:.2f},{Y-s/2:.2f},{X+s/2:.2f},{Y+s/2:.2f}&bboxSR=3857&imageSR=3857&size=64,64&format=tiff&pixelType=F32&interpolation=RSP_BilinearInterpolation&f=image")
    H=tifffile.imread(io.BytesIO(b)).astype('f8')
    from scipy.ndimage import map_coordinates as mc
    p['uE']=float(H[31:33,31:33].mean()); f=lambda e,n:mc(H,[31.5-n/2.5,31.5+e/2.5],order=1); p['u']=[plane(f,w) for w in(10,20,30,50,80)]; return p
with cf.ThreadPoolExecutor(6) as x: P=list(x.map(usgs,P))
P=[p for p in P if abs(p['el']-(p['mE']+p['bE']+p['aE'])/3)<=60]; d=lambda a,b:abs((a-b+180)%360-180); print(len(P),'fit; zooms',{z:sum(p['z']==z for p in P) for z in(12,13,14)},'height gap usgs-mapterhorn',np.median([abs(p['uE']-p['mE']) for p in P]))
sl=np.array([p['sl'] for p in P]); a=np.array([p['asp'] for p in P])
for n,v in [('today',[p['a'] for p in P]),('aws',[p['b'] for p in P])]+[(f'map {w}',[p['m'][i] for p in P]) for i,w in enumerate(WS)]+[(f'usgs {w}',[p['u'][i] for p in P]) for i,w in enumerate((10,20,30,50,80))]:
    v=np.array(v); e=v[:,0]-sl; q=d(v[:,1],a); print(f'{n:8} slope med {np.median(abs(e)):.1f} mean {abs(e).mean():.1f} bias {e.mean():+.1f} 30+ {(v[sl>=30,0]>=30).mean():.2f} aspect med {np.median(q):.0f} in45 {(q<=45).mean():.2f}')
