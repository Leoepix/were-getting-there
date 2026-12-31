"""Adds PennDOT's signals for the strip west of the old game's map to signals.json: python3 signals.py
The rest of that file came from js/signals.js of the main game."""
import json,math,urllib.parse,urllib.request
from pathlib import Path
F=Path(__file__).with_name('signals.json');URL='https://gis.penndot.gov/arcgis/rest/services/tsams/tsams/MapServer/3/query';EAST=111320*math.cos(math.radians(39.9524));EDGE=-18660
got=[]
while True:
 q=dict(where='1=1',geometry='-75.46,39.75,-75.38,40.16',geometryType='esriGeometryEnvelope',inSR=4326,outSR=4326,f='json',outFields='SIGNAL_ID,STATUS',orderByFields='SIGNAL_ID',resultOffset=len(got),resultRecordCount=1000)
 d=json.load(urllib.request.urlopen(URL+'?'+urllib.parse.urlencode(q),timeout=60));
 if 'error' in d:raise SystemExit(d['error'])
 got+=d['features']
 if len(d['features'])<1000:break
new=[[round((f['geometry']['x']+75.1636)*EAST,1),round((39.9524-f['geometry']['y'])*110990,1)] for f in got if f['attributes']['STATUS']=='Operational' and 'geometry' in f]
old=[p for p in json.loads(F.read_text()) if p[0]>=EDGE];new=[p for p in new if p[0]<EDGE]
F.write_text(json.dumps(sorted(old+new),separators=(',',':')));print(len(got),'records,',len(new),'new,',len(old),'kept')
