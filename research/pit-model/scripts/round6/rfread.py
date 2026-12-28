# Reads the forest's numbers with stand-in classes only: nothing named in the file is imported or run
import pickle,pickletools,sys,json,numpy as np
from numpy.core.multiarray import _reconstruct,scalar
b=open(sys.argv[1],'rb').read()
class S:
    def __init__(s,*a): s.a=a
    def __setstate__(s,d): s.d=d
OK={('numpy.core.multiarray','_reconstruct'):_reconstruct,('numpy.core.multiarray','scalar'):scalar,('numpy','ndarray'):np.ndarray,('numpy','dtype'):np.dtype}
class W(S): pass
seen=set()
class U(pickle._Unpickler):
    def find_class(s,m,n):
        seen.add((m,n))
        if (m,n) in OK: return OK[m,n]
        if m=='joblib.numpy_pickle' and n=='NumpyArrayWrapper': return W
        if m.startswith('sklearn'): return type(n,(S,),{})
        raise pickle.UnpicklingError(f'{m}.{n}')
import io
    # an array's numbers follow its wrapper in the file, plain
def build(u):
    pickle._Unpickler.load_build(u)
    w=u.stack[-1]
    if type(w) is W:
        w=w.d; dt=w['dtype']; assert not dt.hasobject
        n=int(np.prod(w['shape'])); 
        if w.get('numpy_array_alignment_bytes'): F.read(F.read(1)[0])
        a=np.frombuffer(F.read(n*dt.itemsize),dt); u.stack[-1]=a.reshape(w['shape'],order=w['order'])
U.dispatch=dict(pickle._Unpickler.dispatch); U.dispatch[pickle.BUILD[0]]=build; F=io.BytesIO(b)
f=U(F).load(); print(seen); d=f.d; print({k:v for k,v in d.items() if not isinstance(v,list) or len(v)<10})
T=[]
for e in d['estimators_']:
    t=e.d['tree_'].d; n,v=t['nodes'],t['values']; v=v[:,0,:]; p=v[:,0]/v.sum(1)
    T.append([n['left_child'].tolist(),n['right_child'].tolist(),n['feature'].tolist(),n['threshold'].tolist(),p.tolist()])
print(len(T),sum(len(t[0]) for t in T)); json.dump(T,open('/tmp/w/rf/trees.json','w'))
