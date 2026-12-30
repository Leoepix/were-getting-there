"""Validate the shipped, rounded geometry against the configured mask and original obstacles."""
from streets import Path,json,g,np,area,rectangle,base,lots,fixed,existing,widths
import collections
data=json.loads(Path('../../js/district-data.js').read_text().split('DISTRICTS=')[1].strip(';\n'))
buildings=np.array([rectangle(r) for rows in data['tiles'].values() for r in rows])
roads=[g.LineString(p).buffer(w+.3) for n,k,d,p,w in data['roads']]
retained=[p for p,r in zip(lots,base['lots']) if f'{round(r[0]*100)},{round(r[1]*100)}' not in data['remove']]
report={}
report['outside buildings']=int((~g.contains(area,buildings)).sum())
report['outside streets']=int((~g.contains(area,roads)).sum())
report['new pairs']=int((g.STRtree(buildings).query(buildings,predicate='intersects').shape[1]-len(buildings))//2)
report['street vs lot']=g.STRtree(retained+fixed).query(roads,predicate='intersects').shape[1]
report['new vs retained']=g.STRtree(retained+fixed).query(buildings,predicate='intersects').shape[1]
report['new vs roads']=g.STRtree(roads+[l.buffer(w) for l,w in zip(existing,widths)]).query(buildings,predicate='intersects').shape[1]
print(report)
assert not any(report.values())
