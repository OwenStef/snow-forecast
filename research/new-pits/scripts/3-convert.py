# LAWIS export zips and regObs JSON -> one common pit format (see example-pits.json). No observer names kept.
import zipfile,glob,json,gzip,re,sys,math
import xml.etree.ElementTree as ET
from collections import Counter
bad=[]
ASP={a:i*45 for i,a in enumerate('N NE E SE S SW W NW'.split())}
def loc(t):return t.split('}')[-1]
def fl(x):
    try:
        v=float(x);return v if math.isfinite(v) else None
    except (TypeError,ValueError):return None
def lawis():
    seen=set()
    for z in sorted(glob.glob('/tmp/pits/lw/z/*.zip')):
        try: Z=zipfile.ZipFile(z)
        except zipfile.BadZipFile: continue
        for n in Z.namelist():
            if not n.endswith('.xml') or n in seen: continue
            seen.add(n);b=Z.read(n)
            if b'<!DOCTYPE' in b or b'<!ENTITY' in b: continue
            b=re.sub(rb'[\x00-\x08\x0b\x0c\x0e-\x1f]',b'',b)
            try: r=ET.fromstring(b)
            except ET.ParseError:
                bad.append(n);continue
            def f(p,e=r):
                for x in e.iter():
                    if loc(x.tag)==p:return x
            def tx(p,e=r):
                x=f(p,e);return x.text.strip() if x is not None and x.text else None
            sub=lambda p:tx('position',f(p)) if f(p) is not None else None
            pos=tx('pos');m=f('SnowProfileMeasurements')
            L=[]
            for l in (f('stratProfile').iter() if f('stratProfile') is not None else []):
                if loc(l.tag)!='Layer':continue
                d,h=fl(tx('depthTop',l)),fl(tx('thickness',l))
                L.append({'d':d,'h':h,'g':tx('grainFormPrimary',l),'g2':tx('grainFormSecondary',l),'hd':tx('hardness',l),'gs':fl(tx('avg',l)),'loc':False,'wet':tx('wetness',l)})
            X=[]
            sb=f('stbTests')
            for t in (sb if sb is not None else []):
                k=loc(t.tag)
                if k in('metaData',):continue
                X.append({'k':k,'depthTop':tx('depthTop',t),'testScore':tx('testScore',t),'fractureCharacter':tx('fractureCharacter',t),'none':any(loc(q.tag)=='noFailure' for q in t.iter())})
            lon,lat=map(float,pos.split()[:2]) if pos else (None,None)
            hs=tx('height',f('hS')) if f('hS') is not None else None
            yield dict(id='lawis-'+re.search(r'L(\d+)\.xml',n).group(1) if re.search(r'L(\d+)\.xml',n) else n[:-4],t=(tx('timePosition') or '')[:19],lat=lat,lon=lon,el=fl(sub('validElevation')),asp=ASP.get(sub('validAspect')),sl=fl(sub('validSlopeAngle')),hs=fl(hs),pd=fl(tx('profileDepth')),dir=m.get('dir') if m is not None else None,c=tx('country'),r=tx('region'),L=L,X=X,src='https://lawis.at/profile/',lic='LAWIS: public and free to use (lawis_info_en.pdf); no named license')
def regobs():
    seen=set()
    for z in sorted(glob.glob('/tmp/pits/regobs-*.jsonl.gz')):
        with gzip.open(z,'rt') as fh:
            it=iter(fh)
            while True:
                try: ln=next(it)
                except (EOFError,StopIteration): break
                x=json.loads(ln)
                if x['RegId'] in seen: continue
                seen.add(x['RegId']);p=x['SnowProfile2'] or {};S=(p.get('StratProfile') or {});o=x['ObsLocation']
                c=lambda v:None if v is None else round(v*100,1)
                L=[{'d':c(l['DepthTop']),'h':c(l['Thickness']),'g':l['GrainFormPrimaryTName'],'g2':l['GrainFormSecondaryTName'],'hd':l['HardnessTName'],'hb':l['HardnessBottomTName'],'gs':None if l['GrainSizeAvg'] is None else round(l['GrainSizeAvg']*1000,2),'loc':bool(l['CriticalLayerTID']),'crit':l['CriticalLayerTName'],'wet':l['WetnessTName']} for l in S.get('Layers') or []]
                X=[{'k':t['PropagationName'],'ct':t['CompressionTestName'],'depthTop':c(t['FractureDepth']),'taps':t['TapsFracture'],'fractureCharacter':t['ComprTestFractureName'],'stab':t['StabilityEvalName']} for t in x['CompressionTest'] or []]
                a=p.get('Exposition');sl=p.get('SlopeAngle')
                a=None if a not in range(8) or (a==0 and not sl) else a*45  # 0 is north but also the form's default
                gr=p.get('IsProfileToGround')
                yield dict(id=f"regobs-{x['RegId']}",t=x['DtObsTime'][:19],lat=o['Latitude'],lon=o['Longitude'],unc=o['Uncertainty'],el=o['Height'],asp=a,sl=sl,hs=c(p.get('TotalDepth')) if gr else None,prof=c(p.get('TotalDepth')),ground=gr,c=o['CountryName'],r=o['ForecastRegionName'],L=L,X=X,src=f"https://www.regobs.no/Registration/{x['RegId']}",lic='NLOD, compatible with CC BY; credit regObs/Varsom and the observer')
if __name__=='__main__':
    import atexit;atexit.register(lambda:print('unreadable',len(bad)))
    for nm,F in(('lawis',lawis),('regobs',regobs)):
        P=list(F()) if nm=='lawis' or len(sys.argv)>1 else []
        if not P: continue
        json.dump(P,open(f'/tmp/pits/{nm}.json','w'))
        full=[p for p in P if len(p['L'])>=4]
        print(nm,len(P),'4+ layers',len(full))
        for k in('t','lat','el','asp','sl','hs'): print(' ',k,sum(p[k] not in(None,'') for p in full))
        print('  countries',Counter(p['c'] for p in full).most_common(12));print('  years',sorted(Counter(p['t'][:4] for p in full).items()))
        print('  test w/ depth',sum(any(x['depthTop'] not in(None,'') for x in p['X']) for p in full),'marked',sum(any(l['loc'] for l in p['L']) for p in full))
        print('  grains',Counter(l['g'] for p in full for l in p['L']).most_common(45));print('  hard',Counter(l['hd'] for p in full for l in p['L']).most_common(30));print('  tests',Counter(x['k'] for p in full for x in p['X']).most_common(12))
        print('  dir',Counter(p.get('dir') for p in full))
        print(json.dumps([x for p in full[:60] for x in p['X']][:6]))
