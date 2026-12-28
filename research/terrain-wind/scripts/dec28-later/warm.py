import east; from east import *
def inchw(P1,t,E,r0,lo=5,*_):
    if E>=2.5: return P1/25.4*np.clip((2.5-t)/2,0,1)*np.clip(10-.55*t,8,18)
    r=np.where(t<=-3,np.clip(10-.55*t,8,18),np.maximum(r0-(11.65-r0)/3*t,lo)); return P1/25.4*np.clip((E-t)/2,0,1)*r
east.inch=inchw; PAR=[(2.5,10)]+list(itertools.product((2,1.5,1,.5),(9,8,7,6)))
if __name__=='__main__':
    d,S=winter('24-25',PAR); y,x=d.y.values,S[0]; day=d.u.values//86400; e0=abs(x-y)
    def best(k):
        r=[]; s0=sk(x[k],y[k])
        for q in range(1,len(PAR)):
            c=S[q]; e=abs(c-y); b=((y>=4)|(x>=4)|(c>=4))&k
            r.append((((e[k]**2).mean()/(e0[k]**2).mean()-1).round(3),PAR[q],bool(e[k].mean()<=e0[k].mean()),round(e[b].sum()/e0[b].sum()-1,3),round(sk(c[k],y[k])-s0,3),q))
        return sorted(r)
    B=best(np.ones(len(d),bool)); [print(z[:-1]) for z in B]; ok=[z for z in B if z[2] and z[3]<=0 and z[4]>=0]; print('pick',ok[:1])
    if ok: np.save('out/pickw.npy',np.array(ok[0][1])); rep('24-25 pick',y,x,S[ok[0][5]],day)
