exec(open('nw.py').read().split("if __name__")[0]); A=np.arange(nf); print(nf); go('final form',A,.003,False)
m=make_pipeline(StandardScaler(),LogisticRegression(solver='lbfgs',C=.003,max_iter=800)).fit(np.concatenate([r['zx'] for r in R]),np.concatenate([r['zy'] for r in R])); s,l=m[0],m[1]; w=l.coef_[0]/s.scale_; b=l.intercept_[0]-(w*s.mean_).sum()
p='/home/user/snow-forecast/public/pit/far.mjs'; t=open(p).read(); import re
t=re.sub(r"export const NEAR = \[.*?\];","export const NEAR = ["+', '.join('%.4g'%v for v in [b,*w])+"];",t); open(p,'w').write(t); print(np.round([b,*w],3))
