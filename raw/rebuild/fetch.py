from pathlib import Path
import requests, concurrent.futures, time, json
cache = Path('cache')
cache.mkdir(exist_ok=True)
def fetch(url, dest, args=None):
    if dest.exists(): return json.loads(dest.read_bytes())
    for i in range(5):
        try:
            r=requests.get(url,params=args,timeout=90)
            doc=r.json()
            assert 'features' in doc, str(doc)[:200]
            dest.write_bytes(r.content)
            return doc
        except Exception:
            if i==4: raise
            time.sleep(2**i)

fetch('https://raw.githubusercontent.com/opendataphilly/odp-data-storage/master/philadelphia-neighborhoods/philadelphia-neighborhoods.geojson',cache/'districts.json')
for layer,fields in [('Street_Centerline','streetlabe,class,oneway,seg_id'),('LI_BUILDING_FOOTPRINTS','approx_hgt,parcel_id_num'),('PWD_PARCELS','objectid')]:
    def page(n):
        return fetch('https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'+layer+'/FeatureServer/0/query',
            cache/f'{layer}-{n:04}.json',dict(where='1=1', geometry='-75.224,39.865,-75.112,40.032',geometryType='esriGeometryEnvelope',
            inSR=4326,outSR=4326,outFields=fields,orderByFields='objectid',geometryPrecision=6,f='geojson',resultOffset=n*2000,resultRecordCount=2000))
    with concurrent.futures.ThreadPoolExecutor(5) as pool:
        for n in range(0,220,5):
            pages=list(pool.map(page,range(n,n+5)))
            print(layer,n,len(pages[-1]['features']),flush=True)
            if len(pages[-1]['features'])<2000: break
