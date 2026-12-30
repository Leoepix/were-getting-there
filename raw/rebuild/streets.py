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

def join_ends(rows,blocked):
    # Close only short forward gaps. A nearby parallel road, a highway or a
    # gap across a protected site is not evidence of a through connection.
    lines=[g.LineString(r[3]) for r in rows]
    targets=lines+[l for l,r in zip(existing,base['roads']) if r[3]]
    tree=g.STRtree(targets)
    joined=0
    for i,line in enumerate(lines):
        w=rows[i][4]
        for end in [0,-1]:
            a=np.array(line.coords[end])
            u=a-line.coords[1 if end==0 else -2]
            u/=np.linalg.norm(u)
            tip=g.Point(a)
            ids=[j for j in tree.query(tip,predicate='dwithin',distance=6) if j!=i]
            if any(tip.distance(targets[j])<=1.5 for j in ids): continue
            ray=g.LineString([a,a+u*6])
            candidates=[]
            for j in ids:
                target=targets[j]
                cross=ray.intersection(target)
                b=target.interpolate(target.project(tip)) if cross.is_empty else g.Point(g.shortest_line(tip,cross).coords[-1])
                v=np.array(b.coords[0])-a
                if v@u<.86*b.distance(tip): continue
                link=g.LineString([a,b])
                if blocked.query(link,predicate='dwithin',distance=w+.38).size or not area.contains(link.buffer(w+.48)): continue
                candidates.append((link.length,np.round(b.coords[0],2).tolist()))
            if candidates:
                rows[i][3].insert(0 if end==0 else len(rows[i][3]),min(candidates)[1])
                joined+=1
    print('joined ends before terrain screen',joined)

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
            def clip(path,width):
                ids=blocked.query(path,predicate='dwithin',distance=width+.38)
                return path.difference(g.union_all([protected[i].buffer(width+.38) for i in ids]))
            original=line
            line=clip(original,w)
            # Retry constrained rights of way within two units of survey.
            # Never substitute a footpath for a vehicle street.
            if line.length<original.length*.85:
                def score(path):
                    return max((p.length for p in g.get_parts(path)),default=0)+path.length*.25
                best=score(line)
                for offset in (.6,-.6,1.2,-1.2,1.95,-1.95):
                    path=original.offset_curve(offset)
                    if path.geom_type!='LineString' or path.is_empty or not area.contains(path.buffer(w+.48)): continue
                    part=clip(path,w)
                    if score(part)>best+.35 and part.length>=line.length:
                        best=score(part)
                        line=part
        for part in g.get_parts(line):
            if part.length<1.6: continue
            out.append([name,kind,direction,np.round(part.coords,2).tolist(),w])
            stat['added']+=1
    join_ends(out,blocked)
    print(stats)
    (cache/'roads.json').write_text(json.dumps(out))
    (cache/'counts.json').write_text(json.dumps(stats,indent=2))

if __name__=='__main__': bake()
