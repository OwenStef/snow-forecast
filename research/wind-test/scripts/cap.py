from fit3 import *
from scipy.optimize import minimize
class Cap:  # floor + (cap-floor)/(1+exp(-k(x-m_r))): one steepness, floor and ceiling shared; each resort its own midpoint, pulled toward the shared one
    def __init__(s,cols=('mean',),tau=.5,capfix=None): s.cols=list(cols); s.tau=tau; s.cf=capfix
    def f(s,th,Z,I): 
        k=len(s.cols); cap=1/(1+np.exp(-th[1])) if s.cf is None else s.cf; e=th[0]+Z@th[2:2+k]+th[2+k:][I]; return np.clip(cap/(1+np.exp(-e)),1e-6,1-1e-6)
    def fit(s,d):
        s.mu,s.sd=d[s.cols].mean(),d[s.cols].std(); s.R=sorted(d.resort.unique()); Z=((d[s.cols]-s.mu)/s.sd).fillna(0).values; I=d.resort.map({r:i for i,r in enumerate(s.R)}).values; y=d.y.values; k=len(s.cols)
        def L(th): p=s.f(th,Z,I); return -(y*np.log(p)+(1-y)*np.log(1-p)).sum()+(th[2+k:]**2).sum()/(2*s.tau**2)+.02*(th[2:2+k]**2).sum()+.5*((th[1]-1.7)/.7)**2
        s.th=minimize(L,np.r_[-3,1.7,np.full(k,1.5/k),np.zeros(len(s.R))],method='L-BFGS-B').x; return s
    def p(s,d): I=d.resort.map({r:i for i,r in enumerate(s.R)}).values; return s.f(s.th,((d[s.cols]-s.mu)/s.sd).fillna(0).values,I)
