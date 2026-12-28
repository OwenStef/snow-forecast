import pandas as pd,numpy as np
A=pd.read_parquet('feat.parquet');A=A[(A.fsnow>=1)&A.t.notna()&A.ratio.between(2,60)&(A.rain<.5)&(A.w<2027)]
for r in(True,False):
    for w in(2025,2026):
        x=A[(A.west==r)&(A.w==w)];print('West' if r else 'East',w,'heavy if t>',{h:(round((x[x.t>h].ratio<9).mean(),2),int((x.t>h).sum())) for h in(0,.25,.5,.75,1)},'\n   light if t<',{h:(round((x[x.t<h].ratio>15).mean(),2),round((x[x.t<h].ratio<9).mean(),2),int((x.t<h).sum())) for h in(-5,-6,-7,-8,-9,-10,-12)},'\n   >=12 if t<',{h:round((x[x.t<h].ratio>=12).mean(),2) for h in(-4,-5,-6,-7,-8)},'  <12 if t>',{h:round((x[x.t>h].ratio<12).mean(),2) for h in(-2,-1.5,-1,-.5,0)})
