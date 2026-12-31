"""Run with a BBBike Philadelphia.osm.pbf extract and pyosmium.

Writes the mapped signal heads to signals-osm.json. official-signals.py then
decides from city and state records which corners have a signal."""
import json, math, osmium, sys
from pathlib import Path

class Signals(osmium.SimpleHandler):
    def __init__(self):
        super().__init__()
        self.points = []
    def node(self, n):
        if n.tags.get('highway') != 'traffic_signals': return
        x = (n.location.lon + 75.1636)*111320*math.cos(math.radians(39.9524))*.3
        z = (39.9524 - n.location.lat)*33297
        if abs(x)<5600 and abs(z)<6700:
            self.points.append([round(x,1), round(z,1)])

signals = Signals()
signals.apply_file(sys.argv[1])
print(len(signals.points))
Path('raw/gen/signals-osm.json').write_text(json.dumps(signals.points,separators=(',',':'))+'\n')
