import sys,os,re,json,glob
from multiprocessing import Pool
import xml.etree.ElementTree as ET
def loc(t): return t.rsplit('}',1)[-1]
def one(f):
    try: r=ET.parse(f).getroot()
    except Exception: return None
    p={'id':r.attrib.get('{http://www.opengis.net/gml}id','').split('-')[-1]}
    layers=[];tests=[]
    def first(el,name):
        for e in el.iter():
            if loc(e.tag)==name: return e
    t=first(r,'timePosition'); p['t']=t.text if t is not None else None
    g=first(r,'locRef')
    if g is None: return None
    for n,k in (('name','name'),('country','c'),('region','r'),('pos','pos')):
        e=first(g,n); p[k]=e.text if e is not None else None
    for n,k in (('validElevation','el'),('validAspect','as'),('validSlopeAngle','sl')):
        e=first(g,n); q=first(e,'position') if e is not None else None; p[k]=q.text if q is not None else None
    op=first(r,'Operation'); 
    if op is not None: e=first(op,'name'); p['op']=e.text if e is not None else None
    m=first(r,'SnowProfileMeasurements')
    if m is None: return None
    p['dir']=m.attrib.get('dir')
    e=first(m,'profileDepth'); p['pd']=e.text if e is not None else None
    e=first(m,'hS'); e=first(e,'height') if e is not None else None; p['hs']=e.text if e is not None else None
    e=first(m,'windLoading'); p['wl']=e.text if e is not None else None
    for l in m.iter():
        if loc(l.tag)=='Layer':
            d={}
            for e in l:
                n=loc(e.tag)
                if n=='grainSize':
                    a=first(e,'avg'); d['gs']=a.text if a is not None else None
                elif n=='metaData':
                    a=first(e,'comment'); 
                    if a is not None: d['cm']=a.text
                else: d[{'depthTop':'d','thickness':'h','grainFormPrimary':'g','grainFormSecondary':'g2','hardness':'hd','hardnessTop':'ht','hardnessBottom':'hb','wetness':'w','layerOfConcern':'loc'}.get(n,n)]=e.text
            layers.append(d)
        elif loc(l.tag) in('ComprTest','ExtColumnTest','PropSawTest','RBlockTest') :
            d={'k':loc(l.tag)}
            for e in l.iter():
                if loc(e.tag) in('depthTop','testScore','fractureCharacter'): d[loc(e.tag)]=e.text
            tests.append(d)
        elif loc(l.tag)=='tempProfile':
            T=[]
            for o in l.iter():
                if loc(o.tag)=='Obs':
                    a,b=first(o,'depth'),first(o,'snowTemp')
                    if a is not None and b is not None: T.append([a.text,b.text])
            p['T']=T
    p['L']=layers;p['X']=tests
    return p
if __name__=='__main__':
    fs=glob.glob('/tmp/w/pits/**/*.xml',recursive=True)
    with Pool(4) as pool: out=pool.map(one,fs,500)
    seen={}
    for p in out:
        if p and p['id'] not in seen: seen[p['id']]=p
    json.dump(list(seen.values()),open('/tmp/w/pits.json','w')); print(len(fs),len(seen))
