"""Reconcile previously screened alignments with a refreshed base export."""
from streets import g,np,read,cache,json,area,base,lots,fixed,movable

rows=read('safe.json')
tree=g.STRtree(fixed+[p for p,r in zip(lots,base['lots']) if not movable(r,p)])
for i,row in enumerate(rows):
    line=g.LineString(row[3])
    width=row[4]
    if not tree.query(line,predicate='dwithin',distance=width+.3).size:continue
    choices=[]
    for delta in (0,.4,-.4,.8,-.8,1.2,-1.2,1.6,-1.6):
        path=line.offset_curve(delta)
        if path.is_empty:continue
        near=tree.query(path,predicate='dwithin',distance=width+.4)
        for part in g.get_parts(path.difference(g.union_all(g.buffer(tree.geometries[near],width+.4)))):
            if part.length<2 or not area.contains(part.buffer(width+.48)):continue
            coords=np.round(part.coords,2).tolist()
            if tree.query(g.LineString(coords),predicate='dwithin',distance=width+.31).size:continue
            choices.append((part.length-abs(delta),coords))
    if not choices:raise ValueError(row)
    row[3]=max(choices)[1]
    print(i,row)
(cache/'safe.json').write_text(json.dumps(rows))
