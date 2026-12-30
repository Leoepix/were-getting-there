"""Download full city GIS snapshots, verify unique IDs against service totals."""
import json,gzip,concurrent.futures,subprocess,pathlib,time,sys
P=pathlib.Path
def fetch(url):
 for i in range(4):
  try:return json.loads(subprocess.check_output(['curl','-fsSL','--compressed','--max-time','100','--retry','2',url]))
  except Exception:
   if i==3:raise
   time.sleep(i+1)
def layer(l):
 url='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'+l+'/FeatureServer/0/query?where=1%3D1'
 total=fetch(url+'&returnCountOnly=true&f=json')['count']
 fields={'LI_BUILDING_FOOTPRINTS':'objectid,approx_hgt','Rail':'objectid,fnode_,tnode_'}.get(l,'*')
 def page(i):
  path=P(l+'-'+str(i)+'.gz')
  if path.exists():return json.loads(gzip.decompress(path.read_bytes()))
  rows=fetch(url+f'&orderByFields=objectid&resultOffset={i}&resultRecordCount=2000&outFields={fields}&outSR=4326&geometryPrecision=7&f=geojson')
  if 'features' not in rows:raise ValueError(str(rows)[:300])
  rows=rows['features']
  if len(rows)!=min(2000,total-i):raise ValueError((l,i,len(rows)))
  path.write_bytes(gzip.compress(json.dumps(rows,separators=(',',':')).encode(),3))
  print(l,i,len(rows),flush=True)
  return rows
 ids=set()
 with concurrent.futures.ThreadPoolExecutor(5) as pool:
  for row in pool.map(page,range(0,total,2000)):
   for f in row:ids.add(f['id'])
 assert len(ids)==total,(l,len(ids),total)
 print('verified',l,total,flush=True)
if __name__=='__main__':
 for l in sys.argv[1:]:layer(l)
