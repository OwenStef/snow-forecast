import re,warnings; warnings.filterwarnings('ignore')
src=open('final.py').read(); exec(src[:src.index("for g,(c1,c2) in C.items()")])
Bw=(B.start>='2025-11-01')&(B.start<'2026-05-01')&B.water.notna(); Aw=(A.start>=CUT)&A.water.notna(); lat=p.lat.values; sn=(p.src=='SNTL').values
WB={k:np.array(T['canada-bc'][k]['w']['fitted'][0]) for k in '12'}; print(dict(zip(MODELS,zip(WB['1'],WB['2']))))
def go(name,mb,ma,wt,b=1.,k=1.,which=(1,2)):
    q=np.where(Bw&mb)[0]; R=np.asarray(RB[q]); o=B.iloc[q]
    for z in which: cmp(name,f'winter 25-26 w{z}',R,o,wt[str(z)],k,b); mo=o.start.dt.strftime('%y-%m').values; x=abs(k*mix(R[:,:,0],wt[str(z)])-o.water.values); e=abs(b*mix(R[:,:,0],EQ)-o.water.values); rows[-1]['months']=sum(np.nanmean(x[mo==m])<np.nanmean(e[mo==m]) for m in np.unique(mo)); rows[-1]['st_better']=round(float(np.mean([np.nanmean(x[o.i.values==i])<np.nanmean(e[o.i.values==i]) for i in np.unique(o.i.values)])),2)
    q=np.where(Aw&ma)[0]; R=np.asarray(RA[q]); o=A.iloc[q]
    for L in range(4):
        if (1 if L==0 else 2) in which: cmp(name,f'day {L+1}',R[:,L],o,wt['1' if L==0 else '2'],k,b)
f=lambda m:(m[B.i.values],m[A.i.values])
go('BC, weights only',*f((p.g=='canada-bc').values),WB)
go('BC above 700 m',*f((p.g=='canada-bc').values&(p.elev>700).values),WB)
go('US snow pillows N of 47.8',*f(sn&(lat>47.8)&(lat<50)),WB)
ak={'1':W1,'2':W2}
go('AK pillows',*f((p.g=='alaska').values&sn),ak,.7,.7); go('AK other gauges',*f((p.g=='alaska').values&~sn),ak,.7,.7)
pd.set_option('display.width',330); pd.set_option('display.max_columns',50); print(pd.DataFrame(rows).drop(columns=['stormbias_old','stormbias_new','lo']).to_string()); rows=[]
# is the 70% cut in Alaska right? 1.0 (new) against 0.7 (old), equal weights
for n,m in (('AK pillows',(p.g=='alaska').values&sn),('AK other gauges',(p.g=='alaska').values&~sn)):
    for win,a,b in (('24-25','2024-11-01','2025-05-01'),('25-26','2025-11-01','2026-05-01')):
        q=np.where((B.start>=a)&(B.start<b)&B.water.notna()&m[B.i.values])[0]; cmp(n+' 0.7(new) v 1.0',win,np.asarray(RB[q]),B.iloc[q],EQ,.7,1.); y=B.swe.values[q]
        if 'pill' in n: print(n,win,'swe',compare(.7*mix(np.asarray(RB[q])[:,:,1],EQ),mix(np.asarray(RB[q])[:,:,1],EQ),y,B.start.dt.floor('D').values[q]))
print(pd.DataFrame(rows).to_string())
print('ROUNDED'); rows=[]; WR={'1':np.array([.3,.3,.7,3.6,2,.5,.4,1,1.3,.4,.5])}
go('BC rounded',*f((p.g=='canada-bc').values),WR,which=(1,)); go('BC rounded, pillows',*f(sn&(lat>47.8)&(lat<50)),WR,which=(1,)); print(pd.DataFrame(rows).to_string())
