"""Fit compact street-facing rectangles to mapped buildings. Run after screen."""
from streets import (movable, cache, read, features, area, zoneIndex, names, regions, project,
                     base, fixed, lots, existing, widths, rectangle, g, np, json, math, Path)
from collections import defaultdict,Counter

roads=read('safe.json')
lines=[g.LineString(r[3]) for r in roads]
lane=g.STRtree([l.buffer(r[4]+.36) for l,r in zip(lines,roads)])
used=fixed.copy()
tiles=defaultdict(list)
counts=Counter()
def tile(x,z):
    return math.floor(x/128)*4096+math.floor(z/128)
def key(x,z):
    return f'{round(x*100)},{round(z*100)}'
remove=[]
shops=[]
dress={}
for p,r in zip(lots,base['lots']):
    x,z,w,d,a,k,protected,h=r[:8]
    if area.contains(p):
        counts['base']+=1
        if movable(r,p):
            if lane.query(p,predicate='intersects').size:
                remove.append(key(x,z))
                if r[8]: shops.append((x,z,r[8]))
                continue
            if k=='row' and not protected and w>=4.8 and d>=5:
                dress[key(x,z)]=int(zoneIndex.nearest(p.centroid))
    used.append(p)
counts['displaced']=len(remove)
counts['facades']=len(dress)
for line,width in zip(existing,widths):
    used.append(line.buffer(width+1.32,quad_segs=3))
used.extend(l.buffer(r[4]+.64,quad_segs=3) for l,r in zip(lines,roads))
static=g.STRtree(used)

# Heights in feet. Keep only anonymous geometry and dimensions, never parcel identifiers.
footprints=[]
height=[]
for f in features('LI_BUILDING_FOOTPRINTS'):
    if not f['geometry']: continue
    p=g.transform(g.geometry.shape(f['geometry']),project)
    if not p.is_valid or p.area<2 or not area.contains(p): continue
    footprints.append(p)
    t=f['properties']
    height.append(t['approx_hgt'] or 0)
    counts['parcel-linked' if t['parcel_id_num'] else 'unlinked']+=1
print(counts,flush=True)
evidence=g.STRtree(footprints)
# Parcel boundaries are an independent constraint. Several narrow parcels
# may share a game-scale module. Avoid public rights of way and empty yards.
parcels=[]
for page in sorted(cache.glob('PWD_PARCELS-*.json')):
    geoms=g.get_parts(g.from_geojson(page.read_text(encoding='utf8')))
    geoms=g.transform(geoms,project)
    parcels.extend(geoms[g.is_valid(geoms)&g.intersects(area,geoms)])
assert parcels, 'Run fetch.py first'
counts['parcels']=len(parcels)
parcel_index=g.STRtree(parcels)
# Adjacent sites share a straight frontage. Prefer a deep lot, then recede
# the rear wall to clear existing buildings or narrower triangular blocks.
occupied=defaultdict(list)
def fit(row,narrow=False):
    x,z,w,d,a=row
    p=rectangle(row)
    if not area.contains(p) or static.query(p,predicate='intersects').size: return False
    cells=[(i,j) for i in range(math.floor((x-12)/16),math.floor((x+12)/16)+1)
                 for j in range(math.floor((z-12)/16),math.floor((z+12)/16)+1)]
    if any(p.intersects(q) for cell in cells for q in occupied[cell]): return False
    ids=evidence.query(p,predicate='intersects')
    if not ids.size: return False
    overlap=g.area(g.intersection(p,evidence.geometries[ids]))
    if overlap.sum()<p.area*(.47 if narrow else .23): return False
    parcel_ids=parcel_index.query(p,predicate='intersects')
    if not parcel_ids.size: return False
    cover=g.area(g.intersection(p,parcel_index.geometries[parcel_ids])).sum()
    if cover<p.area*(.75 if narrow else .55): return False
    index=int(zoneIndex.nearest(p.centroid))
    h=height[ids[overlap.argmax()]]
    # Compress tower heights less than rowhouse heights relative to existing game models.
    floors=min(18 if index<len(regions[0].split()) and w>=6 else 6,max(2,round(h/11)))
    tiles[tile(x,z)].append(row+[floors,index])
    counts['infill']+=1
    counts[names[index]]+=1
    occupied[math.floor(x/16),math.floor(z/16)].append(p)
    return True

ends=[]
paths=[(l,r[4]) for l,r in zip(lines,roads) if r[1] not in ('walk','alley')]
paths.extend((l,w) for l,w,r in zip(existing,widths,base['roads']) if r[3] and area.intersects(l))
for line,half in paths:
    for (x,z),(X,Z) in zip(line.coords,list(line.coords)[1:]):
        size=math.hypot(X-x,Z-z)
        if size<3.1: continue
        ux,uz=(X-x)/size,(Z-z)/size
        central=abs(x)<500 and abs(z)<245 and half>=3
        n=max(1,int(size/(7 if central else 3.06)))
        pitch=size/n
        for side in [-1,1]:
            a=round(math.atan2(side*uz,-side*ux),5)
            built=set()
            for i in range(n):
                u=(i+.5)*pitch
                for d in ([10,7,4] if central else [6,4,2.9]):
                    f=side*(half+(.78 if half<3 else 1.52)+d/2)
                    row=[round(x+u*ux-f*uz,2),round(z+u*uz+f*ux,2),round(pitch-.045,2),d,a]
                    if fit(row):
                        built.add(i)
                        break
            # Revisit a short unfilled interval beside an established row.
            # Anchor to its party wall instead of centering a detached box.
            for i in sorted(built):
                for direction in (-1,1):
                    if not 0<=i+direction<n or i+direction in built:continue
                    ends.append((x,z,ux,uz,a,half,side,pitch,i,direction))

for x,z,ux,uz,a,half,side,pitch,i,direction in ends:
    for w,d in ((2.85,4.8),(2.45,4),(2.25,3.35)):
        u=(i+.5)*pitch+direction*(pitch/2+.035+w/2)
        f=side*(half+(.78 if half<3 else 1.52)+d/2)
        if fit([round(x+u*ux-f*uz,2),round(z+u*uz+f*ux,2),w,d,a],True):
            counts['row ends']+=1
            break
# Transfer the existing shop label to the closest uncovered frontage within
# one block. Keep label order deterministic even when two shops share a site.
sites=[r for rows in tiles.values() for r in rows]
fronts=g.STRtree([g.Point(r[0],r[1]) for r in sites])
for x,z,name in shops:
    pt=g.Point(x,z)
    nearby=fronts.query(pt,predicate='dwithin',distance=24)
    available=[i for i in nearby if len(sites[i])==7]
    if available:
        i=min(available,key=lambda i:(pt.distance(fronts.geometries[i]),i))
        sites[i].append(name)
        counts['shops moved']+=1
    else: counts['unplaced shops']+=1
out=dict(names=names,roads=roads,tiles=tiles,remove=remove,dress=dress)
Path('../../js/district-data.js').write_text('// Generated by raw/rebuild/blocks.py. See SOURCES.md.\nconst DISTRICTS='+json.dumps(out,separators=(',',':'))+';\n')
(cache/'buildings.json').write_text(json.dumps(counts,indent=2))
print(counts)
