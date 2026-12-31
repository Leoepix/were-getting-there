"""poles.py: downloads the city's own street poles, junction controls, block numbers and Bigbelly bins as city.json, in map metres.

Run: python3 raw/street/poles.py <scratch folder> [all]   Without "all" it only takes Center City around the demo.
The host is services.arcgis.com. Pole codes (TYPE): CCP Center City pedestrian light, SLA/SLF aluminium/fibreglass street light,
C13/C20 traffic post by height in feet, D30 traffic post with a street light, MAP mast arm, WP wood pole, AEL alley light, SNP sign pole."""
import json, math, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
B = 'https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'; KX = 111320 * math.cos(math.radians(39.9524))
ALL = 'all' in sys.argv; BOX = '-75.1740,39.9480,-75.1670,39.9530'
def ask(name, **k):
    k = {'f': 'json', 'where': '1=1', **({} if ALL else dict(inSR=4326, geometry=BOX, geometryType='esriGeometryEnvelope')), **k}
    for n in range(4):
        try: d = json.load(urllib.request.urlopen(f'{B}{name}/FeatureServer/0/query?' + urllib.parse.urlencode(k), timeout=60)); break
        except OSError:
            if n == 3: raise
            time.sleep(2 ** n)
    if 'error' in d: raise SystemExit(f'{name}: {d["error"]}')
    return d
def rows(name, fields, point=True, step=2000):
    # by id range: skipping ahead by offset, or asking for the whole city as a box, times out on the server
    lo, hi = (ask(name, orderByFields='objectid ' + d, resultRecordCount=1, outFields='objectid', returnGeometry='false')['features'][0]['attributes']['objectid'] for d in ('asc', 'desc'))
    with ThreadPoolExecutor(6) as pool: got = [f for d in pool.map(lambda o: ask(name, where=f'objectid>={o} AND objectid<{o + step}', outFields=fields, outSR=4326, returnGeometry=str(point).lower()), range(lo, hi + 1, step)) for f in d['features']]
    return [{**({'x': round((f['geometry']['x'] + 75.1636) * KX, 2), 'z': round((39.9524 - f['geometry']['y']) * 110990, 2)} if point else {}), **{a: b for a, b in f['attributes'].items() if a != 'objectid' and b not in (None, '', ' ')}} for f in got if not point or f.get('geometry')]
D = {'poles': rows('Street_Poles', 'type,nlumin,height'), 'controls': rows('Intersection_Controls', 'stoptype,node_id'), 'bins': rows('WasteBaskets_Big_Belly', 'serialnumber,description'),
     'blocks': rows('Street_Centerline', 'fnode_,tnode_,l_hundred,r_hundred,class', False)}
json.dump(D, open(os.path.join(sys.argv[1], 'city.json'), 'w')); print({k: len(v) for k, v in D.items()})
