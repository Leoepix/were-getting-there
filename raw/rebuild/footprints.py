"""Fit rear setbacks to surveyed occupancy within validated envelopes."""
import json, math
from pathlib import Path
import numpy as np
import shapely as g

path=Path('../../js/district-data.js')
head,raw=path.read_text().split('DISTRICTS=')
data=json.loads(raw.strip(';\n'))
shapes={}
for key,rows in data['tiles'].items():
    i=round(int(key)/4096)
    j=int(key)-4096*i
    page=Path('cache/overlay')/f'{i},{j}.json'
    if not page.exists(): continue
    polys=[g.Polygon(p) for p in json.loads(page.read_bytes()).get('footprints',[])]
    if not polys: continue
    tree=g.STRtree(polys)
    for x,z,w,d,a,fl,h,*_ in rows:
        if d<4 or w<2.85 or fl>6 or d>7: continue
        # Keep the full street wall. Measure the left, center and right of
        # the rear third, using only envelopes contained in this survey tile.
        c,s=math.cos(a),math.sin(a)
        pts=[(x+c*u*w+s*v*d,z-s*u*w+c*v*d)
             for u in [-.4,-.2,0,.2,.4] for v in [-.45,-.34,-.23,.12,.33]]
        if not all(i*128<a<(i+1)*128 and j*128<b<(j+1)*128 for a,b in pts): continue
        occupied=np.zeros(25,int)
        occupied[tree.query(g.points(pts),predicate='intersects')[0]]=1
        mask=occupied.reshape((5,5))
        if mask[:,3:].sum()<6: continue
        back=mask[:,:3].sum(axis=1)
        if back.sum()<=1: shape='yard'
        elif sum(back[:3])>=6 and sum(back[3:])<=1: shape='left'
        elif sum(back[2:])>=6 and sum(back[:2])<=1: shape='right'
        else: continue
        shapes[f'{round(x*100)},{round(z*100)}']=shape
data['rear']=shapes
path.write_text(head+'DISTRICTS='+json.dumps(data,separators=(',',':'))+';\n')
from collections import Counter
print(Counter(shapes.values()))
