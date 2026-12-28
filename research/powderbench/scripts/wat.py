import pandas as pd,numpy as np
D=pd.read_pickle('D.pkl'); core=['STORM SENSE','ours, equal weights','baseline-consensus','deep-powder','house-gbm','open-powder-ml','baseline-openmeteo','baseline-ecmwf']
C=D.dropna(subset=core+['baseline-climatology']); y=C.truth_in; early=C.day<'20261208'
def mae(x,m): return (x-y)[m].abs().mean()
gs=np.arange(.4,1.21,.02)
for t in core:
    k=min(gs,key=lambda g:mae(C[t]*g,early)); print(f'{t:22} late raw {mae(C[t],~early):.3f}  late rescaled {mae(C[t]*k,~early):.3f} k={k:.2f}  climo {mae(C["baseline-climatology"],~early):.3f}')
