"""Compile local streets separately so the numbered transit graph stays unchanged."""
from pathlib import Path
from collections import Counter
import json, math
import shapely as g
from shapely.geometry import shape
import numpy as np

regions = [
    "CENTER_CITY LOGAN_SQUARE RITTENHOUSE FITLER_SQUARE WASHINGTON_SQUARE OLD_CITY SOCIETY_HILL CHINATOWN",
    "GRAYS_FERRY GRADUATE_HOSPITAL POINT_BREEZE HAWTHORNE BELLA_VISTA QUEEN_VILLAGE DICKINSON_NARROWS PASSYUNK_SQUARE GREENWICH LOWER_MOYAMENSING WHITMAN INDUSTRIAL STADIUM_DISTRICT NAVY_YARD GIRARD_ESTATES PACKER_PARK PENNSPORT NEWBOLD WEST_PASSYUNK EAST_PASSYUNK",
    "NICETOWN TIOGA ALLEGHENY_WEST GLENWOOD FRANKLINVILLE HUNTING_PARK FAIRHILL MCGUIRE STANTON BREWERYTOWN SHARSWOOD NORTH_CENTRAL YORKTOWN LUDLOW HARTRANFT FAIRMOUNT FRANCISVILLE SPRING_GARDEN CALLOWHILL WEST_POPLAR EAST_POPLAR STRAWBERRY_MANSION"
]
names=' '.join(regions).split()
cache=Path('cache')
def read(p):
    return json.loads((cache/p).read_bytes())
def features(prefix):
    for p in sorted(cache.glob(prefix+'-*.json')):
        yield from json.loads(p.read_bytes())['features']
def project(p):
    return (p+[75.1636,-39.9524])*[33396*math.cos(math.radians(39.9524)),-33297]
districts={f['properties']['NAME']:g.transform(shape(f['geometry']),project) for f in read('districts.json')['features']}
zones=[districts[n] for n in names]
zoneIndex=g.STRtree(zones)
area=g.union_all(zones)
g.prepare(area)
base=read('base.json')
def rectangle(row):
    x,z,w,d,a=row[:5]
    c,s=math.cos(a),math.sin(a)
    return g.Polygon([(x+c*u+s*v,z-s*u+c*v) for u,v in [(-w/2,-d/2),(w/2,-d/2),(w/2,d/2),(-w/2,d/2)]])
fixed=[rectangle(row) for row in base['fixed']]
lots=[rectangle(row) for row in base['lots']]
existing=[g.LineString(p) for n,w,p,c in base['roads']]
widths=[w for n,w,p,c in base['roads']]
def inputs():
    for f in features('Street_Centerline'):
        t=f['properties']
        if t['class'] not in (2,3,4,5,18): continue
        yield (t['streetlabe'] or '').strip().title(),{2:'avenue',3:'avenue',4:'local',5:'small',18:'walk'}[t['class']],t['oneway'],f['geometry']['coordinates']
    yield from read('shortcuts.json')
half={'small':1.52,'local':2.06,'avenue':2.8,'alley':1.05,'service':1.32,'walk':.86}

def movable(r,p):
    # Keep landmark/civic models and churches. Storefront labels can move
    # with their businesses onto the nearest replacement frontage.
    return r[5] in ('row','big') and not r[9] and area.contains(p)

def bake():
    protected=fixed+[p for p,r in zip(lots,base['lots']) if not movable(r,p)]
    blocked=g.STRtree(protected)
    old=g.STRtree(existing)
    out=[]
    stats={k:Counter() for k in half}
    added=None
    for name,kind,direction,points in inputs():
        if len(points)<2: continue
        line=g.LineString(project(np.array(points))).simplify(.16)
        if line.length<1 or not area.intersects(line): continue
        w=half[kind]
        # Keep complete segments only, including room for both shoulders.
        if not area.contains(line.buffer(w+.48)): continue
        stat=stats[kind]
        stat['source']+=1
        samples=[line.interpolate(t,normalized=True) for t in (.18,.5,.82)]
        def covered(tree):
            return sum(tree.query(p,predicate='dwithin',distance=2.2).size>0 for p in samples)>=2
        if covered(old):
            stat['present']+=1
            continue
        if kind in ('walk','service','alley'):
            if added is None: added=g.STRtree([g.LineString(r[3]) for r in out])
            if covered(added):
                stat['duplicate']+=1
                continue
        # Try a narrower section before splitting at a protected obstacle.
        hits=blocked.query(line,predicate='dwithin',distance=w+.38)
        if hits.size:
            clearance=min(line.distance(protected[i]) for i in hits)
            w=min(w,max(min(w,1.22),math.floor((clearance-.38)*100)/100))
            line=line.difference(g.union_all([protected[i].buffer(w+.38) for i in hits]))
        for part in g.get_parts(line):
            if part.length<1.6: continue
            out.append([name,kind,direction,np.round(part.coords,2).tolist(),w])
            stat['added']+=1
    print(stats)
    (cache/'roads.json').write_text(json.dumps(out))
    (cache/'counts.json').write_text(json.dumps(stats,indent=2))

if __name__=='__main__': bake()
