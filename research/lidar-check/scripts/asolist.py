import urllib.request,json,re
o=[]
for s in ('ASO_50M_SD','SNEX20_QSI_SD_3m'):
    j=json.load(urllib.request.urlopen(f'https://cmr.earthdata.nasa.gov/search/granules.umm_json?short_name={s}&page_size=500'))
    for i in j['items']:
        u=next(u['URL'] for u in i['umm']['RelatedUrls'] if u['URL'].startswith('https') and u['URL'].endswith('.tif'))
        m=re.search(r'_(US[A-Z]{4})_(\d{8})',u);g=i['umm'].get('SpatialExtent',{}).get('HorizontalSpatialDomain',{}).get('Geometry',{})
        o.append((m[1],m[2],u,i['umm']['DataGranule'].get('ArchiveAndDistributionInformation',[{}])[0].get('SizeInBytes')))
json.dump(o,open('aso/list.json','w'));w=[x for x in o if x[1]>='20161001'];print(len(o),len(w));print(sorted((a,b) for a,b,_,_ in w))
