import sys; sys.argv=['x']; exec(open('slr.py').read().split("for l,te in(('24-25'")[0])
F=[fit('R1',a[a.fold!=q]) for q in range(5)]; K=[]; 
def app(te,scale=True):
    c=np.zeros(len(te))
    for q in range(5):
        k=(te.fold==q).values; o=a[a.fold!=q]; s=o.I.sum()/ap(o,F[q]).sum() if scale else 1; c[k]=ap(te[k],F[q])*s; K.append(s)
    return c
if __name__=='__main__':
    rp('R4 24-25',a.y.values,a.I.values,app(a),a.u.values//86400); print('factor',np.round(K,3))
    c=app(b); rp('R4 25-26',b.y.values,b.I.values,c,b.u.values//86400)
    hi=(b.z>.0).values; rp('  above 6,900ft',b.y.values[hi],b.I.values[hi],c[hi],b.u.values[hi]//86400)
