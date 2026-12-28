from score import *
D=load('PR'); DS=load('SW'); y=o.PRCP.values
def show(nm,sel,leads=(0,1,2,4),full=True):
    for L in leads:
        ms=avail(D,L,sel&np.isfinite(y)); i=sample(D,y,sel,L,ms); a=np.mean([D[m][i,L] for m in ms if m!='nws'],0)
        rows=sorted([(round(stats(D[m][i,L],y[i])['err'],2),round(stats(D[m][i,L],y[i])['bias'],2),N[m]) for m in ms]+[(round(stats(a,y[i])['err'],2),round(stats(a,y[i])['bias'],2),'AVG')])
        print(nm,'day',L+1,'n',len(i),'obs in',round(y[i].sum()/25.4,1),' '.join(f'{n}:{e}/{b}' for e,b,n in rows))
k=S.index[S.id=='637:ID:SNTL'][0]; print(S.loc[k,['name','region','area','dist']].to_dict()); show('MCS',o.k.values==k)
i=np.where((o.k.values==k)&(y>7))[0]
print(pd.DataFrame({'date':pd.to_datetime(o.t0[i]-28800,unit='s').dt.date,'obs':y[i]/25.4,'swe':o.WTEQ.values[i]/25.4,'EC':D['ecmwf_ifs025'][i,0]/25.4,'AI':D['ecmwf_aifs025_single'][i,0]/25.4,'NWS':D['nws'][i,0]/25.4,'NBM':D['ncep_nbm_conus'][i,0]/25.4}).round(2).to_string())
near=[j for j in range(len(S)) if S.src[j]=='awdb' and np.hypot((S.lat[j]-43.93)*69,(S.lon[j]+115.67)*50)<45]; print(len(near)); show('45mi',np.isin(o.k.values,near))
sn=S.src.values[o.k.values]=='awdb'
for r in WEST+['alaska']: show(r,(reg==r)&sn,(0,2,4))
for r in ['canada-bc','canada-alberta','canada-east','midwest','vermont','new-england','new-york','mid-atlantic']: show(r,(reg==r),(0,2,4))
