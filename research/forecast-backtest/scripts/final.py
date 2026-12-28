from tune import *
A=pd.read_parquet('out/oA.parquet'); RA=np.load('out/RA.npy',mmap_mode='r'); B=pd.read_parquet('out/oB.parquet'); RB=np.load('out/RB.npy',mmap_mode='r'); ga=p.g.values[A.i]; gb=p.g.values[B.i]
T=json.load(open('out/tune.json')); C={'alaska':('western',None),'canada-bc':('fitted+scale','fitted+scale'),'canada-alberta':('fitted','fitted'),'canada-east':('western','western'),'northeast':(None,'western'),'midwest':('western',None),'mid-atlantic':('western','drop2'),'japan':('western','western'),'spain':('fitted','fitted'),'scandinavia':('fitted','fitted')}
rows=[]
def cmp(g,part,R,o,w,k,b):
    y=o.water.values; d=o.start.dt.floor('D').values; r=compare(k*mix(R[:,:,0],w),b*mix(R[:,:,0],EQ),y,d); s=o.snow.values; m=np.isfinite(s)
    if m.sum()>300: q=compare(k*mix(R[m][:,:,2],w),b*mix(R[m][:,:,2],EQ),s[m],d[m],6); r.update(snow_n=q['n'],snow_pct=q['pct'],snow_hi=q['hi'],snowbias_old=q['bias_old'],snowbias_new=q['bias_new'],bigsnow=q['storm'])
    n=o[(y>=12.7)].groupby(o.start.dt.floor('D')).i.nunique(); rows.append(dict(g=g,part=part,stormdays=int((n>=3).sum()),st=o.i.nunique(),**r))
for g,(c1,c2) in C.items():
    b=.7 if g=='alaska' else 1.
    for part,which,c in ((1,1,c1),(2,2,c2)):
        if not c: continue
        w,k=T[g][str(which)]['w'][c]; w=np.array(w); k=.7 if g=='alaska' else k
        q=np.where((gb==g)&(B.start>='2025-11-01')&(B.start<'2026-05-01')&B.water.notna())[0]; R=np.asarray(RB[q]); o=B.iloc[q]; cmp(g,f'winter 25-26 w{which}',R,o,w,k,b)
        mo=o.start.dt.strftime('%y-%m').values; x=abs(k*mix(R[:,:,0],w)-o.water.values); e=abs(b*mix(R[:,:,0],EQ)-o.water.values); rows[-1]['months']=sum(np.nanmean(x[mo==m])<np.nanmean(e[mo==m]) for m in np.unique(mo))
        q=np.where((ga==g)&(A.start>=CUT)&A.water.notna())[0]
        if len(q)<100: continue
        R=np.asarray(RA[q]); o=A.iloc[q]
        for L in ([0] if which==1 else [1,2,3]): cmp(g,f'day {L+1}',R[:,L],o,w,k,b)
        if which==2: cmp(g,'days 2-4',np.concatenate([R[:,L] for L in (1,2,3)]),pd.concat([o]*3,ignore_index=True),w,k,b)
# West, day 5
for g in ('west','west-valley'):
    q=np.where((ga==g)&(A.start>=CUT)&A.water.notna())[0]; R=np.asarray(RA[q]); o=A.iloc[q]
    for L in (0,1,2,3): cmp(g,f'live weights v equal, day {L+1}',R[:,L],o,W1 if L==0 else W2,1.,1.)
    cmp(g,'days 2-4 weights on day 5',R[:,4],o,W2,1.,1.)
pd.set_option('display.width',330); pd.set_option('display.max_columns',50); d=pd.DataFrame(rows); d.to_csv('out/final.csv',index=False); print(d.drop(columns=['stormbias_old','stormbias_new']).to_string())
