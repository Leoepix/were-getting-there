"""Bake offline world-grid land use and conservative park tree placement.
Usage: python raw/gen/landuse.py /path/to/downloaded-geojson-pages
See raw/gen/landuse-sources.md for queries and classification.
"""
import base64, json, math, pathlib, sys, zlib
from collections import Counter
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parents[2]
SRC = pathlib.Path(sys.argv[1])
X0,Z0,STEP,W,H = -7000,-6400,6,2334,2334
def xy(lon,lat):
    return ((lon+75.1636)*111320*math.cos(math.radians(39.9524))*.3-X0)/STEP, (-(lat-39.9524)*110990*.3-Z0)/STEP
def features(prefix):
    for p in sorted(SRC.glob(prefix+'-[0-9]*.json')):
        yield from json.loads(p.read_text())['features']
def polys(g):
    if not g: return []
    if g['type']=='Polygon': return [g['coordinates']]
    if g['type']=='MultiPolygon': return g['coordinates']
    return []
def paint(im,g,v):
    for p in polys(g):
        if not p or len(p[0])<4: continue
        d=ImageDraw.Draw(im)
        d.polygon([xy(*c[:2]) for c in p[0]],fill=v)
        for ring in p[1:]: d.polygon([xy(*c[:2]) for c in ring],fill=0)
def cityzone(code):
    if not code: return 0
    if code.startswith('CA'): return 3
    if code.startswith(('CMX','RMX','ICMX','IRMX')): return 2
    if code.startswith(('RSA','RSD','RTA','RM')): return 1
    if code.startswith('I'): return 6
    if code=='SPINS': return 5
    if code in ('SPCIV','SPSTA','SPAIR'): return 5
    if code=='SPENT': return 3
    if code in ('SPPOA','SPPOP'): return 7
    return 0
def current(p):
    d=p.get('c_dig1'); sub=str(p.get('c_dig2desc',''))[:2]
    return {'21':9,'22':10,'23':8}.get(sub,9) if d==2 else 12 if d==3 else 11 if d==4 else 0
land=Image.new('L',(W,H))
corridor=Image.new('L',(W,H))
counts=Counter()
for f in features('Commercial_Corridors'):
    counts['commercial_corridors']+=1;paint(corridor,f['geometry'],2)
for f in features('Zoning_BaseDistricts'):
    counts['philadelphia_zoning']+=1;paint(land,f['geometry'],cityzone(f['properties']['code']))
# County zoning, including both sides of City Avenue. Group names rather than guessing from street names.
def countyzone(p):
    if p.get('Type')!='District':return 0
    code=p.get('Code','')
    if code=='CAD-BCR':return 3
    if code=='CAD-RCA':return 4
    if code=='CAD-BV':return 2
    return {'Residential':1,'Mixed Use':2,'Commercial':3,'Business Park/Office':4,
            'Institutional':5,'Industrial':6,'Open Space/Recreation':7}.get(p.get('Category'),0)
for f in features('Montco_Zoning'):
    counts['montgomery_zoning']+=1
    v=countyzone(f['properties'])
    if v:paint(land,f['geometry'],v)
# Corridors set mixed use only where the zoning is not already a clear
# residential/industrial/institutional designation.
a=np.array(land); b=np.array(corridor)
a[(a==0)&(b>0)]=2
land=Image.fromarray(a)
for f in features('Land_Use'):
    counts['philadelphia_nonresidential']+=1
    v=current(f['properties'])
    if v:paint(land,f['geometry'],v)
# OSM park polygons: stitch complete outer/inner multipolygon rings. Do not
# infer a park from a cemetery, empty field, garden, or incomplete boundary.
def stitch(rings):
    rings=[r[:] for r in rings if len(r)>2]; out=[]
    while rings:
        r=rings.pop()
        while r[0]!=r[-1]:
            i=next((i for i,s in enumerate(rings) if s[0]==r[-1] or s[-1]==r[-1]),None)
            if i is None:break
            s=rings.pop(i)
            if s[-1]==r[-1]:s.reverse()
            r+=s[1:]
        if r[0]==r[-1]:out.append(r)
    return out
def osmgeom(e):
    pts=lambda a:[[p['lon'],p['lat']] for p in a]
    if e['type']=='way':
        r=pts(e.get('geometry',[]));return {'type':'Polygon','coordinates':[r]} if r and r[0]==r[-1] else None
    outer=stitch([pts(m['geometry']) for m in e.get('members',[]) if m.get('role')=='outer' and 'geometry' in m])
    inner=stitch([pts(m['geometry']) for m in e.get('members',[]) if m.get('role')=='inner' and 'geometry' in m])
    return {'type':'MultiPolygon','coordinates':[[r] for r in outer]+[]} , inner
park=Image.new('L',(W,H)); excluded=Image.new('L',(W,H))
def area(r):
    p=[xy(*c) for c in r];return abs(sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:])))/2
for e in json.loads((ROOT/'raw/parks.json').read_text())['elements']:
    t=e.get('tags',{})
    if t.get('leisure')!='park': continue
    g=osmgeom(e)
    if not g:continue
    counts['osm_parks']+=1
    inner=[]
    if isinstance(g,tuple):g,inner=g
    # Small parks get sparse trees; large park areas get semi-dense canopy.
    size=sum(area(p[0]) for p in polys(g) if p)
    val=2 if size>400 and not t.get('sport') and 'square' not in t.get('name','').lower() else 1
    if t.get('name')=='Penn Square':continue # City Hall hardscape, not woodland
    paint(park,g,val)
    for r in inner:paint(excluded,{'type':'Polygon','coordinates':[r]},1)
for f in features('LM_Parks'):
    counts['lower_merion_parks']+=1
    p=f['properties']; v=2 if str(p.get('ActOrPass','')).lower().startswith('p') else 1
    paint(park,f['geometry'],v)
for f in features('PPR_Properties'):
    counts['philadelphia_park_properties']+=1
    p=f['properties']; u=p['ppr_use']
    # Only actual park/nature properties. Sports grounds, plazas, farming and
    # recreation facilities are not treated as forests.
    if u=='SQUARE_PLAZA' and p.get('official_name') in ('Rittenhouse Square','Washington Square','Franklin Square','Logan Square'):
        paint(park,f['geometry'],1);continue
    if u in ('SPORTS_COMPLEX','SQUARE_PLAZA','GARDEN_FARM','RECREATION_SITE'):
        paint(excluded,f['geometry'],1);continue
    v=2 if u=='NATURE_AREA' else 1
    paint(park,f['geometry'],v)
# Erode a complete grid cell on all sides, including polygon holes. The game
# also checks crown-radius samples, so edge/road clipping cannot result from
# raster centre rounding.
p=np.array(park);p[np.array(excluded)>0]=0
park=Image.fromarray(p).filter(ImageFilter.MinFilter(3))
def encode(im):
    data=np.array(im).ravel(); cuts=np.flatnonzero(np.r_[True,data[1:]!=data[:-1],True])
    out=bytearray(); end=0
    def var(v):
        while v>=128:out.append((v&127)|128);v>>=7
        out.append(v)
    for a,b in zip(cuts,cuts[1:]):
        v=int(data[a])
        if v:var(int(a)-end);var(int(b-a));out.append(v);end=int(b)
    return base64.b64encode(zlib.compress(out,9,wbits=-15)).decode()
result=dict(x0=X0,z0=Z0,step=STEP,width=W,height=H,counts=dict(counts),runs=encode(land),parks=encode(park))
print(counts, 'land cells',Counter(np.array(land).ravel()),'park cells',Counter(np.array(park).ravel()))
(ROOT/'js/land-grid.js').write_text('/* Generated from public GIS polygons. See raw/gen/landuse-sources.md. */\nconst LAND_GRID = '+json.dumps(result,separators=(',',':'))+';\n')
