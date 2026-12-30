"""Compare contact identities from the complete tunnel-inclusive triangle scan."""
from pathlib import Path
from collections import Counter
import json
def contacts(label):
    scan=json.loads(Path('cache','clip-'+label+'.json').read_bytes())
    assert scan['jobs'] and scan['tunnels']
    # Multiple triangles of the same colour can hit one vehicle sample.
    # Compare contacts by vehicle, station along line, coordinates and mesh.
    return Counter(tuple(row[:7]+[row[-1]]) for row in scan['hits'])
before,after=contacts('before'),contacts('after')
added=sorted(set(after)-set(before),key=str)
removed=sorted(set(before)-set(after),key=str)
summary={'original':len(before),'reconstructed':len(after),'added':added,'removed':removed}
print(len(before),len(after),len(added),len(removed),added[:5])
Path('evidence/clip-diff.json').write_text(json.dumps(summary,indent=2)+'\n')
