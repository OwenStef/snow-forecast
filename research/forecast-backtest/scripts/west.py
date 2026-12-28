from lib import *
A=pd.read_parquet('out/oA.parquet'); RA=np.load('out/RA.npy'); B=pd.read_parquet('out/oB.parquet'); RB=np.load('out/RB.npy',mmap_mode='r')
A['g']=p.g.values[A.i]; B['g']=p.g.values[B.i]; B['day']=B.start.dt.floor('D'); A['day']=A.start.dt.floor('D'); pd.set_option('display.width',250); out=[]
print('LIVE western weights against EQUAL, two winters, first hours')
for g in ('west','west-valley'):
    for n,a,b in (('24-25','2024-11-01','2025-05-01'),('25-26','2025-11-01','2026-05-01')):
        k=((B.g==g)&(B.start>=a)&(B.start<b)).values; R=np.asarray(RB[k]); d=B[k]
        for w,nm in ((W1,'day1w'),(W2,'day2w')): out.append(dict(g=g,win=n,w=nm,kind='water',**compare(mix(R[:,:,0],w),mix(R[:,:,0],EQ),d.water.values,d.day.values)))
        if g=='west': out.append(dict(g=g,win=n,w='day1w',kind='swe',**compare(mix(R[:,:,1],W1),mix(R[:,:,1],EQ),d.swe.values,d.day.values)))
        else: out.append(dict(g=g,win=n,w='day1w',kind='snow in',**compare(mix(R[:,:,2],W1),mix(R[:,:,2],EQ),d.snow.values,d.day.values,6)))
        mo=d.start.dt.strftime('%y-%m').values; x=mix(R[:,:,0],W1); e=mix(R[:,:,0],EQ); y=d.water.values; print(g,n,'months, day1 weights:',{m:round(float((np.nanmean(abs(x-y)[mo==m])/np.nanmean(abs(e-y)[mo==m])-1)*100),1) for m in np.unique(mo)})
print(pd.DataFrame(out).to_string()); out=[]
print('This autumn as issued: LIVE against EQUAL (tuned on this data), days 1-7')
for g in ('west','west-valley'):
    k=(A.g==g).values; d=A[k]
    for L in range(7):
        R=RA[k][:,L]; w=W1 if L==0 else W2; out.append(dict(g=g,lead=L+1,**compare(mix(R[:,:,0],w),mix(R[:,:,0],EQ),d.water.values,d.day.values)))
print(pd.DataFrame(out).to_string())
