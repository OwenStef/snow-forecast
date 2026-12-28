import urllib.request,urllib.parse,json,sys
from concurrent.futures import ThreadPoolExecutor
def q(k):
    u='https://cmr.earthdata.nasa.gov/search/collections.umm_json?'+urllib.parse.urlencode({'keyword':k,'page_size':60,'bounding_box':'-170,30,-100,72','sort_key':'-usage_score'})
    j=json.load(urllib.request.urlopen(u,timeout=60));return k,j['hits'],j['items']
S=set()
for k,h,I in ThreadPoolExecutor(6).map(q,['snowex','airborne snow observatory','snow depth lidar','snow water equivalent reanalysis western','snow pit','snow density','snow cover daily viirs','snow stratigraphy','snow wetness melt','snow albedo grain size']):
    print('##',k,h)
    for i in I:
        u=i['umm'];n=u['ShortName']
        if n in S: continue
        S.add(n);t=u.get('TemporalExtents',[{}])[0];r=(t.get('RangeDateTimes') or [{}])[0]
        print(n,'|',u['EntryTitle'][:110],'|',r.get('BeginningDateTime','')[:10],r.get('EndingDateTime','now')[:10],'|',i['meta'].get('granule-count'))
