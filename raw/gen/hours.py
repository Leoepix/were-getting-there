"""Hourly shares of foot and car traffic for js/hours.js, from DVRPC's public count API.

python3 raw/gen/hours.py <empty folder for the downloads>     (about 1,900 small files, four at a time)
Prints the lists. HIGHWAY is copied from PennDOT's 2024 Pennsylvania Traffic Data, Table 350, TPG 1 (urban interstate).
"""
import collections, datetime, json, os, random, sys, urllib.parse, urllib.request
from concurrent.futures import ThreadPoolExecutor
API = 'https://cloud.dvrpc.org/api/traffic-counts/v1/record/%d'
MAP = 'https://arcgis.dvrpc.org/portal/rest/services/transportation/%s/FeatureServer/0/query?'
HOURS = ['AM12'] + ['AM%d' % i for i in range(1, 12)] + ['PM12'] + ['PM%d' % i for i in range(1, 12)]
out = sys.argv[1]

def layer(name, where):
    q = dict(where=where, outFields='recordnum,setyear,type' + (',fc' if name == 'trafficcounts' else ''), returnGeometry='false', f='json')
    return [f['attributes'] for f in json.load(urllib.request.urlopen(MAP % name + urllib.parse.urlencode(q)))['features']]

def fetch(n):
    path = f'{out}/{n}.json'
    if not os.path.exists(path):
        try: data = urllib.request.urlopen(API % n, timeout=20).read()
        except OSError: return
        with open(path, 'wb') as f: f.write(data)

feet = {int(a['recordnum']): 'walk' for a in layer('pedestriancounts', "co_name like 'Phila%'")}
cars = {int(a['recordnum']): a['fc'] for a in layer('trafficcounts', "co_name like 'Phila%' and setyear>=2022") if a['type'] in ('15 min Volume', 'Class', 'Volume')}
random.seed(1)
wanted = list(feet) + random.sample(sorted(cars), min(600, len(cars)))
with ThreadPoolExecutor(4) as pool: list(pool.map(fetch, wanted))

groups = collections.defaultdict(lambda: [[0] * 24, 0])
for n in wanted:
    try: rec = json.load(open(f'{out}/{n}.json'))
    except (OSError, ValueError): continue
    if n in feet:
        lat, lon = rec.get('latitude') or 0, rec.get('longitude') or 0
        group = 'walk centre' if 39.944 < lat < 39.9625 and -75.183 < lon < -75.140 else 'walk rest'
    elif cars[n] in (11, 12): continue
    else: group = 'street'
    days = collections.defaultdict(list)
    for d in rec.get('counts') or []:
        if not all(isinstance(d.get(h), (int, float)) for h in HOURS): continue
        row = [d[h] for h in HOURS]
        # too few to say anything, or a counter that stood still in the daytime
        if sum(row) < 50 or sum(v == 0 for v in row[9:20]) > 2: continue
        days[datetime.date.fromisoformat(d['date'][:10]).weekday() > 4].append(row)
    for weekend, rows in days.items():
        g = groups[group + (' weekend' if weekend else ' weekday')]
        g[0] = [a + sum(c) / len(rows) for a, c in zip(g[0], zip(*rows))]
        g[1] += 1
for k, (v, n) in sorted(groups.items()): print(k, n, 'places', [round(100 * x / sum(v), 2) for x in v])
