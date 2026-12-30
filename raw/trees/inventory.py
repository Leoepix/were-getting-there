"""inventory.py: the City's own tree list (PPR Tree Inventory 2023), for street.py. Run: python3 raw/trees/inventory.py <scratch folder>
Writes inventory.json there: [x, z, name, trunk inches] of every tree."""
import json, math, os, sys, time, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
B = 'https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer/11/query'; KX = 111320 * math.cos(math.radians(39.9524))
def q(**k):
    for n in range(5):
        try:
            j = json.load(urllib.request.urlopen(B, urllib.parse.urlencode({'f': 'json', **k}).encode(), timeout=90))
            if 'error' not in j: return j
            e = j['error']
        except Exception as x: e = x
        time.sleep(2 * n + 1)
    raise SystemExit(e)
n = q(where='1=1', returnCountOnly='true')['count']
page = lambda o: [f['attributes'] for f in q(where='1=1', outFields='TREE_NAME,TREE_DBH,LOC_X,LOC_Y', returnGeometry='false', orderByFields='OBJECTID', resultOffset=o, resultRecordCount=1000)['features']]
with ThreadPoolExecutor(4) as p: R = [a for r in p.map(page, range(0, n, 1000)) for a in r]
out = [[round((a['LOC_X'] + 75.1636) * KX, 1), round((39.9524 - a['LOC_Y']) * 110990, 1), a['TREE_NAME'], a['TREE_DBH']] for a in R if a['LOC_X'] and -75.3 < a['LOC_X'] < -74.9]
json.dump(out, open(os.path.join(sys.argv[1], 'inventory.json'), 'w')); print(n, 'listed,', len(out), 'with a place')
