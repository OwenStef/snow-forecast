import urllib.request,urllib.parse,re,sys,concurrent.futures as cf
def ls(b,p,d='/'):
    out=[];tok=''
    while 1:
        u=f'https://{b}.s3.amazonaws.com/?list-type=2&prefix={urllib.parse.quote(p)}'+(f'&delimiter={d}' if d else '')+(('&continuation-token='+urllib.parse.quote(tok,safe='')) if tok else '')
        x=urllib.request.urlopen(u,timeout=40).read().decode()
        out+=re.findall(r'<CommonPrefixes><Prefix>([^<]+)',x)+[(k,int(s)) for k,s in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',x)]
        m=re.search(r'<NextContinuationToken>([^<]+)',x)
        if not m: return out
        tok=m[1]
if __name__=='__main__':
    M='ecmwf_ifs025 ecmwf_aifs025_single ncep_gfs013 ncep_gfs025 ncep_nbm_conus ncep_hrrr_conus dwd_icon cmc_gem_gdps ukmo_global_deterministic_10km meteofrance_arpege_world025 jma_gsm cma_grapes_global'.split()
    def f(m):
        v=[x for x in ls('openmeteo',f'data/{m}/') if isinstance(x,str) and 'wind' in x and ('gust' in x or '10m' in x)]
        r=[]
        for y in [x for x in ls('openmeteo',f'data_run/{m}/') if isinstance(x,str)]:
            mm=[x for x in ls('openmeteo',y) if isinstance(x,str)]; r+= [q.split(m)[1] for q in (mm[:1]+mm[-1:])]
        return m,[x.split('/')[-2] for x in v],r
    with cf.ThreadPoolExecutor(12) as e:
        for z in e.map(f,M): print(*z)
    for d in ['2026/02/17/','2026/12/27/']:
        k=ls('noaa-ndfd-pds','wmo/wgust/'+d,''); print(d,len(k)); 
        import collections; c=collections.defaultdict(list)
        for a,s in k: c[a.split('/')[-1].split('_KWBN')[0]].append((a.split('_')[-1],s))
        for a in c: print(a,len(c[a]),c[a][:3],c[a][-1])
    print([x for x in ls('noaa-ndfd-pds','wmo/wgust/2026/') if isinstance(x,str)])
