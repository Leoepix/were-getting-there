"""poles.py: downloads the city's own street poles, junction controls and Bigbelly bins as city.json, in map metres.

Run: python3 raw/street/poles.py <scratch folder> [all]   Without "all" it only takes Center City around the demo.
The host is services.arcgis.com. Pole codes (TYPE): CCP Center City pedestrian light, SLA/SLF aluminium/fibreglass street light,
C13/C20 traffic post by height in feet, D30 traffic post with a street light, MAP mast arm, WP wood pole, AEL alley light, SNP sign pole."""
import json, math, os, sys, urllib.parse, urllib.request
B = 'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'; KX = 111320 * math.cos(math.radians(39.9524))
BOX = '-75.285,39.86,-74.95,40.14' if 'all' in sys.argv else '-75.1740,39.9480,-75.1670,39.9530'
def rows(name, fields):
    out = []
    while True:
        k = dict(f='json', where='1=1', outFields=fields, outSR=4326, inSR=4326, geometry=BOX, geometryType='esriGeometryEnvelope', orderByFields='objectid', resultOffset=len(out), resultRecordCount=2000)
        d = json.load(urllib.request.urlopen(f'{B}{name}/FeatureServer/0/query?' + urllib.parse.urlencode(k), timeout=60))
        if 'error' in d: raise SystemExit(f'{name}: {d["error"]}')
        out += d['features']
        if not d['features'] or not d.get('exceededTransferLimit'): break
    return [{'x': round((f['geometry']['x'] + 75.1636) * KX, 2), 'z': round((39.9524 - f['geometry']['y']) * 110990, 2), **{a: b for a, b in f['attributes'].items() if a != 'objectid' and b not in (None, '', ' ')}} for f in out]
D = {'poles': rows('Street_Poles', 'type,nlumin,height'), 'controls': rows('Intersection_Controls', 'stoptype,node_id'), 'bins': rows('WasteBaskets_Big_Belly', 'serialnumber,description')}
json.dump(D, open(os.path.join(sys.argv[1], 'city.json'), 'w')); print({k: len(v) for k, v in D.items()})
