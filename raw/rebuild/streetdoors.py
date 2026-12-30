"""Where the real station entrances are, for stations.py.

  python streetdoors.py <folder>   reads station.osm files saved from
  api.openstreetmap.org (one 380 m square per underground station) and writes
  streetdoors.json: [x, z, way down or null, name] for every mapped entrance.

The way down is known where the stair itself is mapped too.
Map data (c) OpenStreetMap contributors, ODbL.
"""
import json,math,sys,xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np
OUT=Path(__file__).with_name('streetdoors.json');C=math.cos(math.radians(39.9524))*111320
# Which way a stair goes down where the map does not say, from photographs of it.
W,E=(-.986,-.167),(.986,.167)
SEEN={(-379.7,-165.2):W,(-506.4,-185.3):W,(-275.8,-148.4):E}   # Suburban Station: 17th, 18th and 16th at JFK
def main(folder):
 N={};E={};steps=[]
 for f in sorted(Path(folder).glob('*.osm')):
  for e in ET.parse(f).getroot():
   t={x.get('k'):x.get('v') for x in e.findall('tag')}
   if e.tag=='node':
    i=e.get('id');N[i]=np.array([(float(e.get('lon'))+75.1636)*C,-(float(e.get('lat'))-39.9524)*110990])
    if t.get('railway') in('subway_entrance','train_station_entrance') or t.get('highway')=='elevator':E[i]=t
   elif e.tag=='way' and t.get('highway')=='steps':steps.append([x.get('ref') for x in e.findall('nd')])
 out={}
 for i,t in E.items():
  d=None
  for w in steps:
   if i in(w[0],w[-1]):
    o=N[w[-1] if w[0]==i else w[0]]-N[i];l=np.hypot(*o)
    if l>1:d=(o/l).round(3).tolist()
  out[i]=[*N[i].round(1).tolist(),d,t.get('name',''),int(t.get('highway')=='elevator' or t.get('wheelchair')=='yes')]
 OUT.write_text('[\n'+',\n'.join(json.dumps(v) for v in sorted(out.values(),key=lambda v:v[:2]))+'\n]\n');print(len(out),'entrances')
def doors():
 rows=json.loads(OUT.read_text()) if OUT.exists() else []
 return [[x,z,SEEN.get((x,z),way),name,lift] for x,z,way,name,lift in rows]
if __name__=='__main__':main(sys.argv[1])
