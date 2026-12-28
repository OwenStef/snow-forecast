from phfit2 import *
lg=lambda x:np.log((x+.03)/(1.03-x)); X=np.column_stack([A[U],lg(MF[U]),dz[I]]); q=~np.isnan(X).any(1)
c=LogisticRegression(max_iter=500).fit(X[q],y[q]); print('coef',c.intercept_.round(3),c.coef_.round(3))
import json; json.dump(dict(b=c.intercept_[0],w=c.coef_[0].tolist()),open('coef.json','w'))
