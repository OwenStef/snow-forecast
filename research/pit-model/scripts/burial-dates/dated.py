# layers whose observer wrote a date in the comment, in pits we ran
import json,re,datetime as D
ids={}
for s in('tw','tv','wlock','ext','wls'):
    for p in json.load(open(f'/tmp/w/{s}.json')): ids.setdefault(p['id'],s)
M={m:i+1 for i,m in enumerate('jan feb mar apr may jun jul aug sep oct nov dec'.split())}
pat=re.compile(r'(?<![\d/.\-])(1[0-2]|0?[1-9])/(3[01]|[12]\d|0?[1-9])(?![\d/]*\d)(?:/\d\d(?:\d\d)?)?|\b(jan|feb|mar|apr|nov|dec|oct)[a-z]*\.? ?(\d{1,2})(?:st|nd|rd|th)?\b',re.I)
out=[]
for q in json.load(open('/tmp/w/pits.json')):
    if q['id'] not in ids: continue
    t=D.date.fromisoformat(q['t'][:10])
    for l in q['L']:
        c=l.get('cm') or ''
        for m in pat.finditer(c):
            mo,da=(int(m[1]),int(m[2])) if m[1] else (M[m[3].lower()],int(m[4]))
            if not 1<=da<=31: continue
            try:x=D.date(t.year if mo<=t.month else t.year-1,mo,da)
            except ValueError: continue
            if (t-x).days<0 or (t-x).days>200: continue
            out.append(dict(id=q['id'],set=ids[q['id']],t=str(t),date=str(x),dir=q.get('dir'),d=l['d'],h=l.get('h'),g=l.get('g'),hs=q['hs'],c=c[:160]))
json.dump(out,open('/tmp/w/dated.json','w'));print(len(out),len({o['id'] for o in out}))
for o in out[::max(1,len(out)//45)]: print(o['t'],o['date'],o['d'],o['h'],o['g'],'|',o['c'].replace('\n',' '))
