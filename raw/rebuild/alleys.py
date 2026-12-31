"""Extract public shortcuts from BBBike Philadelphia, preserving way direction."""
import osmium, json, requests
from pathlib import Path

src=Path('cache/city.pbf')
if not src.exists():
    r=requests.get('https://download.bbbike.org/osm/bbbike/Philadelphia/Philadelphia.osm.pbf',timeout=150)
    r.raise_for_status()
    src.write_bytes(r.content)

ways=[]
class Shortcuts(osmium.SimpleHandler):
    def way(self,w):
        t=w.tags
        h=t.get('highway')
        if h not in ('living_street','pedestrian','service','footway'): return
        if h=='footway' and (not t.get('name') or t.get('footway')): return
        if h=='service' and t.get('service')!='alley' and not t.get('name'): return
        if any(t.get(k) in ('private','no','customers','delivery','permit') for k in ('access','foot')): return
        if any(t.get(k) not in (None,'no') for k in ('bridge','tunnel','area','indoor')): return
        if t.get('service') in ('parking_aisle','driveway','drive-through'): return
        p=[(n.lon,n.lat) for n in w.nodes]
        if p and -75.224<p[0][0]<-75.112 and 39.865<p[0][1]<40.032:
            kind='walk' if h in ('footway','pedestrian') else 'alley' if t.get('service')=='alley' else 'service'
            ways.append([t.get('name',''),kind,t.get('oneway',''),p])
Shortcuts().apply_file(str(src),locations=True)
Path('cache/shortcuts.json').write_text(json.dumps(ways))
print(len(ways))
