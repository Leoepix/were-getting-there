"""osm.py: fetch the OpenStreetMap tags that say what is a bridge, a tunnel, a cutting or a ramp.
python osm.py <output folder>   (© OpenStreetMap contributors, ODbL)"""
import sys, os, time, urllib.request, urllib.parse, json
OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True); BB = '39.72,-75.42,40.155,-74.94'
Q = {
    'rail': f'way[railway~"^(rail|subway|light_rail|tram|narrow_gauge)$"]({BB});',
    'links': f'way[highway~"^(motorway_link|trunk_link)$"]({BB});',
    'resbr': f'(way[highway~"^(residential|unclassified|living_street)$"][bridge]({BB});way[highway~"^(residential|unclassified|living_street)$"][tunnel]({BB}););',
}
HOSTS = ['https://overpass-api.de/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']
for n, q in Q.items():
    f = f'{OUT}/{n}.json'
    if os.path.exists(f) and open(f, 'rb').read(1) == b'{': print(n, 'have'); continue
    for k in range(6):
        try:
            r = urllib.request.Request(HOSTS[k % 2], data=urllib.parse.urlencode({'data': '[out:json][timeout:240];' + q + 'out tags geom;'}).encode(), headers={'User-Agent': 'python'})
            b = urllib.request.urlopen(r, timeout=300).read(); d = json.loads(b); open(f, 'wb').write(b); print(n, len(d['elements']), len(b), flush=True); break
        except Exception as ex: print(n, 'retry', ex, flush=True); time.sleep(15 * (k + 1))
