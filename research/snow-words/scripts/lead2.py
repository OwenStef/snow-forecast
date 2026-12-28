import re
s=open('/tmp/w/py/lead.py').read()
s=s.replace("read_parquet('feat.parquet')","read_parquet('low/feat.parquet')").replace("(w/25.4*np.clip(10-.55*t,8,18)).sum())","(w/25.4*np.clip(10-.55*t,8,18)).sum(),pp.sum()/25.4)").replace("return np.nan,np.nan","return np.nan,np.nan,np.nan").replace("(np.nan,0)","(np.nan,0,0)").replace("o[f't{L}'],o[f's{L}']=r.T","o[f't{L}'],o[f's{L}'],o[f'p{L}']=r.T").replace("'lead.parquet'","'low/lead.parquet'")
s=s.replace("o=o[(o.w==2027)].reset_index(drop=True)","o=o[(o.w==2027)&o.west&(o.fsnow>=.7)].sample(900,random_state=1).reset_index(drop=True)").replace('Semaphore(32)','Semaphore(48)')
s=s[:s.index("v=o[o.ratio")]
exec(s)
h=lambda x:np.maximum(0,x)
for L in(0,2,4):
    v=o[o.ratio.between(2,60)&(o[f's{L}']>=1)&o[f't{L}'].notna()&o.west];t=v[f't{L}'].clip(-16,2.5);l=np.log(v[f'p{L}'].clip(.08,1.2)/.3);f=lambda a,b:np.exp(a+b[0]*t+b[1]*h(t+8)+b[2]*h(t+1)+b[3]*l)
    lo,m,hi=f(2.678,[.0206,-.0673,-.3542,-.1851]),f(2.9164,[.02,-.0704,-.2228,-.1948]),f(3.1924,[.018,-.0776,-.1634,-.2172]);r=v.ratio
    print(L+1,'days',len(v),'band',round(((r>=lo)&(r<=hi)).mean(),2),'medians',[round(r[(m>=a)&(m<b)].median(),1) for a,b in((0,9),(9,12),(12,15),(15,99))],'wet denser',round((r[m<9]<12).mean(),2),'light lighter',round((r[m>=15]>=12).mean(),2),'blower',round((r[m>=16]>=20).mean(),2),int((m>=16).sum()),'else',round((r[m<16]>=20).mean(),2))
