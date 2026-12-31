"""Fit rear setbacks to surveyed occupancy within validated envelopes."""
import json, math
from pathlib import Path
import numpy as np
import shapely as g

path=Path('../../js/district-data.js')
head,raw=path.read_text().split('DISTRICTS=')
data=json.loads(raw.strip(';\n'))
shapes={}
from functools import lru_cache
@lru_cache(maxsize=24)
def survey(i,j):
    page=Path('cache/overlay')/f'{i},{j}.json'
    if not page.exists(): return None
    polys=[g.Polygon(p) for p in json.loads(page.read_bytes()).get('footprints',[])]
    return g.STRtree(polys) if polys else None

for key,rows in data['tiles'].items():
    i=round(int(key)/4096)
    j=int(key)-4096*i
    tree=survey(i,j)
    if tree is None:continue
    for x,z,w,d,a,fl,h,*_ in rows:
        if d<3.35 or w<2.25 or fl>6 or d>7: continue
        # Keep the full street wall. Measure the left, center and right of
        # the rear third, with neighboring tile data when a footprint crosses a seam.
        c,s=math.cos(a),math.sin(a)
        pts=[(x+c*u*w+s*v*d,z-s*u*w+c*v*d)
             for u in [-.4,-.2,0,.2,.4] for v in [-.45,-.34,-.23,.12,.33]]
        occupied=np.zeros(25,int)
        sources={(math.floor(a/128),math.floor(b/128)) for a,b in pts}
        indexes=[survey(*k) for k in sources]
        if any(t is None for t in indexes):continue
        sample=g.points(pts)
        for t in indexes:occupied[t.query(sample,predicate='intersects')[0]]=1
        mask=occupied.reshape((5,5))
        if mask[:,3:].sum()<6: continue
        back=mask[:,:3].sum(axis=1)
        if back.sum()<=1: shape='yard'
        elif sum(back[:3])>=6 and sum(back[3:])<=1: shape='left'
        elif sum(back[2:])>=6 and sum(back[:2])<=1: shape='right'
        elif w>=3.6 and back[2]>=2 and back[0]+back[4]==0 and back.sum()>=5: shape='center'
        else: continue
        shapes[f'{round(x*100)},{round(z*100)}']=shape
data['rear']=shapes
path.write_text(head+'DISTRICTS='+json.dumps(data,separators=(',',':'))+';\n')
from collections import Counter
print(Counter(shapes.values()))
