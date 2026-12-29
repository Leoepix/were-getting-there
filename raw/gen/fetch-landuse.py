"""Download public GIS polygons for landuse.py. No private/owner fields."""
import concurrent.futures as futures
import json, pathlib, sys, time, urllib.parse, urllib.request
out=pathlib.Path(sys.argv[1]);out.mkdir(parents=True,exist_ok=True)
city='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'
county='https://gis.montcopa.org/arcgis/rest/services/Zoning/Montgomery_County_Municipal_Zoning/FeatureServer/11/query'
lm='https://services.arcgis.com/9eV9C7208z1qn7rs/arcgis/rest/services/TwpParklands/FeatureServer/0/query'
def query(url,**params):
    u=url+'?'+urllib.parse.urlencode({'where':'1=1','f':'json',**params})
    for i in range(3):
        try:
            with urllib.request.urlopen(u,timeout=60) as r:d=json.load(r)
            if 'error' in d:raise RuntimeError(d['error'])
            return d
        except Exception:
            if i==2:raise
            time.sleep(i+1)
def save(name,o,d):
    p=out/f'{name}-{o}.json';p.write_text(json.dumps(d,separators=(',',':')))
    print(name,o,len(d['features']),flush=True)
def city_job(name,where,fields):
    url=city+name+'/FeatureServer/0/query'
    n=query(url,where=where,returnCountOnly='true')['count']
    for o in range(0,n,1000):yield (url,name,o,dict(where=where,outFields=fields,outSR=4326,geometryPrecision=6,resultOffset=o,resultRecordCount=1000,orderByFields='objectid',f='geojson'))
jobs=[]
for a in [
    ('Zoning_BaseDistricts','1=1','code'),
    ('Commercial_Corridors','1=1','corridor_type'),
    ('PPR_Properties',"property_classification IN ('PARK','WATERSHED_PARK','CONSERVATION')",'property_classification,ppr_use,official_name'),
    ('Land_Use','c_dig1 IN (2,3,4)','c_dig1,c_dig2desc,c_dig3desc')]:
    jobs.extend(city_job(*a))
ids=query(county,geometry='-75.44,39.72,-74.88,40.15',geometryType='esriGeometryEnvelope',inSR=4326,spatialRel='esriSpatialRelIntersects',returnIdsOnly='true')['objectIds']
for o in range(0,len(ids),125):
    jobs.append((county,'Montco_Zoning',o,dict(objectIds=','.join(map(str,ids[o:o+125])),outFields='Name,Code,Type,Municipality,Category',outSR=4326,geometryPrecision=6,f='geojson')))
jobs.append((lm,'LM_Parks',0,dict(outFields='NAME,ActOrPass',outSR=4326,geometryPrecision=6,f='geojson')))
def download(j):
    url,name,o,kwargs=j
    d=query(url,**kwargs)
    if not d.get('features'):raise RuntimeError(f'empty GIS response {name}:{o}')
    save(name,o,d)
with futures.ThreadPoolExecutor(8) as pool:list(pool.map(download,jobs))
