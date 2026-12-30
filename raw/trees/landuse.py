"""landuse.py: the City's industrial and transport land over 750 square metres, for street.py. Run: python3 raw/trees/landuse.py <scratch folder>"""
import json, math, os, sys, urllib.parse, urllib.request
B = 'https://services.pasda.psu.edu/server/rest/services/pasda/PhillyLULC/MapServer/0/query'; KX = 111320 * math.cos(math.radians(39.9524)); out = []
for c in (3, 5):
    n = 0
    while 1:
        k = dict(f='json', where=f'C_DIG1={c} AND Shape_Area>8000', outFields='C_DIG1', outSR=4326, resultOffset=n, resultRecordCount=1000, orderByFields='OBJECTID', maxAllowableOffset=.000005, geometryPrecision=6)
        F = json.load(urllib.request.urlopen(B, urllib.parse.urlencode(k).encode(), timeout=120)).get('features', []); n += len(F)
        if not F: break
        out += [[c, [[[round((x + 75.1636) * KX, 1), round((39.9524 - y) * 110990, 1)] for x, y in r] for r in f['geometry']['rings']]] for f in F if f.get('geometry')]
json.dump(out, open(os.path.join(sys.argv[1], 'landuse.json'), 'w')); print(len(out))
