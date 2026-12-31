"""indego.py: every Indego bike station OpenStreetMap knows, through Overture Maps -> map/street/indego.json

Run: python3 raw/street/indego.py <scratch folder>   after raw/street/fetch.py put inf.parquet there (pip install pyarrow shapely)

Writes {release, source, stations:[[name, x, z, docks, flags]]}, metres east and south of City Hall. flags: 1 docks are an
estimate, 2 the name is ours (the record has none), 4 no kiosk according to the record. The record's point is
kept as it is; js/bike-share.js finds the row's place beside the road the map has."""
import json, math, sys, os
from pathlib import Path
import pyarrow.parquet as pq, shapely as sh
RELEASE = '2026-12-16.0'; EAST = math.cos(math.radians(39.9524)) * 111320; TYPICAL = 18  # the median of the 271 with a number
root = Path(__file__).resolve().parents[2]
# three records have no name; these are named after what stands beside them (Overture places)
NAMES = {(-11, -162): 'Municipal Services Building', (-4798, -8675): 'Fairview Park', (-4250, -7678): 'Terrace & Hermit'}
def main(folder):
    rows = []
    for r in pq.read_table(os.path.join(folder, 'inf.parquet')).to_pylist():
        t = dict(r['source_tags'] or [])
        if r['class'] != 'bicycle_rental' or 'indego' not in ' '.join(t.get(k, '') for k in ('brand', 'network', 'operator')).lower(): continue
        c = sh.from_wkb(r['geometry']).centroid; x, z = (c.x + 75.1636) * EAST, (39.9524 - c.y) * 110990
        name = (r['names'] or {}).get('primary'); docks = int(t['capacity']) if t.get('capacity', '').isdigit() else 0
        flags = (0 if docks else 1) | (0 if name else 2) | (4 if t.get('kiosk') == 'no' else 0)
        rows.append([name or NAMES.get((round(x), round(z))) or 'Indego station', round(x, 2), round(z, 2), docks or TYPICAL, flags, t.get('ref')])
    # the same station entered twice, a few metres apart or under an old name with the same Indego number (the depot's
    # point lies inside the depot): one stays
    rows.sort(key=lambda s: (not s[5], s[0])); out = []
    for s in rows:
        twin = next((o for o in out if math.dist(o[1:3], s[1:3]) < 15 or s[5] and s[5] == o[5]), None)
        if twin: print('twice:', s[0], s[3], 'docks; kept', twin[3])
        else: out.append(s)
    out = sorted((s[:5] for s in out), key=lambda s: s[0])
    (root / 'map/street/indego.json').write_text(json.dumps(dict(release=RELEASE, source='© OpenStreetMap contributors, ODbL, through Overture Maps', stations=out), ensure_ascii=False, separators=(',', ':')))
    print(len(rows), 'records', len(out), 'stations', sum(s[3] for s in out), 'docks', sum(s[4] & 1 for s in out), 'estimated')
    for s in out:
        if s[4] & 3: print(s)
main(sys.argv[1])
