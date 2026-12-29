import json,sys,re
K={'New':'N','Rounded':'R','Rounding':'X','Facets':'F','Depth':'D','Surface':'S','Crust':'C','Wet':'M'}
def P(s):
    m=re.match(r'\s*(.+?) to (.+?) (New snow|New or recent snow|Rounded grains|Rounding facets|Facets|Depth hoar|Surface hoar|Crust or ice|Wet or melted grains), (.*)',s);f=lambda x:float(re.sub(r'[^\d.]','',x) or 0)
    return (f(m[1]),f(m[2]),K[m[3].split()[0]],m[4]) if m else print('??',s)
for f in sys.argv[1:]:
    d=json.load(open(f));tot=0;c=dict(NC=0,crusts=0,both=0,one=0,none=0,DF=0,RN=0,n=0);ex=[]
    for x in d:
        for s,g in x['got'].items():
            L=[]
            for l in filter(None,map(P,g['L'])):
                if L and L[-1][2]==l[2]: L[-1]=(L[-1][0],l[1],l[2],L[-1][3])
                else: L.append(l)
            tot+=1;c['n']+=len(L);k=''.join(l[2] for l in L)
            nc='CN' in k;c['NC']+=nc;c['DF']+='DF' in k;c['RN']+='RN' in k
            if nc: ex.append((x['id'],s,[l for i,l in enumerate(L) if k[max(0,i-1):i+1]=='CN' or k[i:i+2]=='CN']))
            for i,q in enumerate(k):
                if q=='C' and 0<i<len(k)-1:
                    c['crusts']+=1;z=(k[i-1] in 'XFDS')+(k[i+1] in 'XFDS');c[['none','one','both'][z]]+=1
    print(f,len(d),'places',tot,'pits',c)
    for e in ex[:6]: print('  ',e)
