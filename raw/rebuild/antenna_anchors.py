"""Where the guy wires of the Roxborough masts (js/antenna-farm.js) can come down:
   python antenna_anchors.py OSM_XML_FOLDER
The folder holds OpenStreetMap map.xml boxes round 40.030,-75.255 to 40.050,-75.215. For each mast it turns
the set of wires until no anchor stands on a building or a street. Needs shapely 2."""
import glob,math,sys,xml.etree.ElementTree as E
import shapely as sh
from shapely.strtree import STRtree
K=111320*math.cos(math.radians(39.9524));N={};seen=set();G=[]
P=lambda la,lo:((lo+75.1636)*K,(39.9524-la)*110990)
for f in glob.glob(sys.argv[1]+'/*.xml'):
    r=E.parse(f).getroot()
    for n in r.iter('node'):N[n.get('id')]=P(float(n.get('lat')),float(n.get('lon')))
    for w in r.iter('way'):
        if w.get('id') in seen:continue
        seen.add(w.get('id'));t={x.get('k'):x.get('v') for x in w.findall('tag')};p=[N[x.get('ref')] for x in w.findall('nd') if x.get('ref') in N]
        if 'building' in t and len(p)>3:G.append(sh.make_valid(sh.Polygon(p)).buffer(3))
        elif ('highway' in t or 'railway' in t) and len(p)>1:G.append(sh.LineString(p).buffer(4 if t.get('highway') in('footway','path','steps','service') else 9))
T=STRtree(G)
# name, x, z, height over the ground, wires round it
M=[('Fox',-6362.8,-9772.3,361,3),('Banks',-6470.9,-9936.6,310,3),('WCAU old',-6198.4,-9943.5,130,3),('WCAU',-6189.2,-9911.7,350,3),('3/6 digital',-6712.2,-10017.4,360,3),('3/6',-6699.6,-10044.9,310,3),('WFIL',-6685.3,-10105.9,155,4),('48',-6529.3,-10183.8,300,3),('Gross',-6253.6,-9589.5,345,3)]
def free(x,z):
    p=sh.Point(x,z);return not any(G[i].contains(p) for i in T.query(p))
for name,x,z,h,n in M:
    best=None
    for a in range(0,360//n,2):
        A=[]
        for k in range(n):
            t=math.radians(a+k*360/n);row=[]
            for ring in(.68,.4):
                # an anchor may sit a little nearer or farther along its own line
                for d in sorted((i/100 for i in range(-14,13,2)),key=abs):
                    r=h*(ring+d)
                    if free(x+math.cos(t)*r,z+math.sin(t)*r):row.append(round(r));break
                else:row.append(0)
            A.append(row)
        bad=sum(v==0 for r in A for v in r);off=sum(abs(r[0]-h*.68)+abs(r[1]-h*.4) for r in A)
        if best is None or (bad,off)<best[:2]:best=(bad,off,a,A)
    print(name,'base clear' if free(x,z) else 'BASE BLOCKED',best)
