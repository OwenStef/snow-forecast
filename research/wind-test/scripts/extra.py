import pandas as pd,numpy as np
from score import line,boot
for tag in('fall','winter'):
    t=pd.read_csv(f'table_{tag}.csv'); a=t[(t.lead==1)&(t.exposed==True)]; print(tag,'models per day',a.nmod.value_counts().to_dict())
    # measured storm days (selection on the measurement favours whichever forecast runs higher)
    for lo in(40,55): line(f'measured {lo}+ exposed',a[a.obs>=lo]); line(f'  Tahoe',a[(a.obs>=lo)&(a.region=="tahoe")])
    line('ex Berthoud/Dakota/Red Cliff/Wolf (spot readings)',a[~a.id.isin(['0CO','C99','CCU','CPW'])]); line('Palisades SNOTEL 45+ fc',t[(t.lead==1)&(t.id=='784SNTL')&((t.nws>=45)|(t.avg>=45))])
    b=t[(t.lead==1)&(t.id=='784SNTL')]; line('Palisades SNOTEL measured 40+',b[b.obs>=40])
    print(a.groupby('id')[['nws','avg','obs']].corr().unstack()[[('nws','obs'),('avg','obs')]].mean().round(2).to_dict())
    x=a[a.region=='tahoe'].nlargest(8,'obs')[['id','day','obs','nws','avg']]; print(x.to_string(index=False))
