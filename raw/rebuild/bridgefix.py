"""Hand corrections to single street bridges and the ground at their ends.

    python bridgefix.py

Works on map/under after under.py, bridges.py, patch.py and unpit.py, and on
map/transit for MEDIAN. Every
entry sets fixed values, so it is safe to run again and on newer files.
"""
import math
from patch import root,unpack,pack,pairs,place
from unpit import inside
# Bridges drawn wider than they are, because a junction at one end was
# measured with them: [x, z, radius] of the pieces, then curb to the left and
# right of the line and the sidewalks, and if need be whether a parapet stands
# on either side (2: even where the middle of the deck rests on land).
WIDTH=[
 # The turning lane that forks off on this bridge had a second pair of
 # sidewalks, one of them in the middle of the road.
 (6782.45,-8828.1,.6,4,4,0,0,0,0),(6782,-8832.3,.6,4,4,0,0,0,0),
 (6775.5,-8841.7,.6,8.75,8.2,2.4,2.4,1,2), # here its edge still hangs over the ramp
 # Valley Green Road over the Wissahickon: the City's curbs are 7.3 m apart at
 # its west end, where a 10.4 m deck stood out past the road.
 (-4625,-11431,27,3.7,3.7,1,1),
 # Academy Road over I-95: each half had a sidewalk in the other's lanes.
 (14128,-10695,38,3.4,4.75,0,2.4,0,1),
]
# Pieces bridges.py left out: whole `ride` records.
ADD=[
 # The same turning lane goes on 5 m to the side; its edge broke the parapet.
 [6781.78,-8834.44,29.14,6781.33,-8838.67,29.11,4,4,0,0,0,0,1,1],
 # Past a creek bridge at the city limit the street has no land of its own.
 [15580.57,-12492.06,8.44,15586.4,-12493.6,8.07,6.95,6.5,2.4,2.4,'111111','111111',0,0,5.2,4.5,0],
 # The ramp from Roosevelt Boulevard to Broad Street, up to the City's pavement.
 [1505.65,-7460.48,37.3,1513.4,-7465.1,37.3,4,4,0,0,'000000000','000000000',0,0,4.3,4.3,0],
 # Cottman Avenue at Roosevelt Boulevard: bare corners between three decks.
 [2280.91,-12135.98,72.55,2278.8,-12131.9,72.48,13,5.72,0,0,'000','000',0,0,13,5.72,0],
]
# Ribbons of the map source that lie over a street of the City's, [ax, az, bx, bz].
FLAT=[
 # Cotton Street's bridge over the canal is there twice; this one hung 1.5 m
 # above the other and ended in the air.
 (-5074.5,-8003.5,-5071.63,-8009.14),(-5071.63,-8009.14,-5068.76,-8014.79),(-5068.76,-8014.79,-5065.89,-8020.43),(-5065.89,-8020.43,-5063.02,-8026.08),
 # US 1's ramp bridge at Fox Street: two pieces left standing 1 m up in the junction.
 (-1626.3,-6623.21,-1623.73,-6620.29),(-1623.73,-6620.29,-1619.44,-6615.41),
 # Broad Street at Roosevelt Boulevard, across the crosswalk.
 (1246.93,-7458.39,1250.22,-7457.84),(1250.22,-7457.84,1250.78,-7460.42),
 # A lane that left the street at Knights Road and ended in the grass.
 (15468.64,-11212.62,15465.55,-11210.65),(15465.55,-11210.65,15462.46,-11208.67),(15462.46,-11208.67,15459.37,-11206.7),(15459.37,-11206.7,15456.28,-11204.72),
]
# Single approach slabs: [x, z of the middle], then left, right and the
# sidewalks as above, and left and right at the far end.
SLAB=[
 (-4603.6,-11425.2,3.7,3.7,1,1,6,9), # Valley Green Road, out to the City's corner
 (14103.7,-10717,4.75,3.4,2.4,0,4.75,3.4),(14110.7,-10719.3,3.4,4.75,0,2.4,3.4,5), # Academy Road
]
# Outlines inside which the ground goes back to the survey.
PITS=[
 # A parking lot above US 1 at Fox Street slid down into the cut.
 [(-1662,-6554),(-1662,-6570),(-1654,-6582),(-1638,-6598),(-1618,-6598),(-1618,-6586),(-1626,-6582),(-1658,-6554)],
]
# Ground points in metres: [x, z, height].
GROUND=[
 # Ramp from Roosevelt Boulevard west of Broad Street: a pit where it reaches the land.
 *((x,-7464,y) for x,y in((1492,34.5),(1496,37.2),(1500,37.2),(1508,37.3),(1512,37.2),(1516,37.3),(1520,37.2),(1524,37.2),(1528,36.7))),
 *((x,-7460,y) for x,y in((1492,35),(1508,37.2),(1512,37.2),(1516,37.2),(1520,36.5),(1524,36),(1528,35),(1532,34.6),(1536,34.4))),
 *((x,-7456,y) for x,y in((1500,34.5),(1504,35.5),(1508,35.5),(1512,34.5),(1516,33.9),(1520,33.9))),
 # A trail passes below this bridge's west corner, and the street's land had
 # gone with it: back to the survey.
 (8816,-14828,26.8),(8820,-14828,26.4),(8820,-14824,27.6),(8828,-14816,27.6),(8828,-14808,25.4),(8832,-14812,23.7),
 (15584,-12484,8),(15588,-12484,7.8),(15592,-12484,7.7), # the street's edge at the creek
 (-944,-280,11.28), # JFK Boulevard over 21st Street: the land falls away under the sidewalk's edge
 (-4644,-11432,30.35), # a gap beside the deck's end, Valley Green Road
]
# Highways whose two halves overlap along the median, so that both barriers
# crossed each other: box x0, z0, x1, z1. Each inner edge moves to the middle.
MEDIAN=[
 (-548,-7312,-508,-7286), # Roosevelt Boulevard at Wissahickon Avenue
]
# One such end by hand: centre x, z of the cross line, then its inner end.
INNER={(-549.83,-7303.89):[-548.93,-7298.89]}
def medians():
 pages={}
 for f in (root/'map/transit').glob('*_*.bin'):
  a,b=map(int,f.stem.split('_'))
  if any(a*1024<X+150 and a*1024+1024>x-150 and b*1024<Z+150 and b*1024+1024>z-150 for x,z,X,Z in MEDIAN):pages[f]=unpack(f)
 for x,z,X,Z in MEDIAN:
  # inner edge of each half, node by node: the left end of every cross line
  side=({},{})
  for P in pages.values():
   for t in P.values():
    for w in t['way']:
     if w[5]!='motorway' or not w[8]:continue
     for p,e in zip(w[:2],w[8]):
      if x-20<p[0]<X+20 and z-20<p[2]<Z+20:side[w[1][0]>w[0][0]][p[0],p[2]]=(e[0],e[1])
  new=dict(INNER)
  for own,other in(side,side[::-1]):
   Q=sorted(other.values())
   for k,(u,v) in own.items():
    i=next((i for i in range(1,len(Q)) if Q[i-1][0]<=u<=Q[i][0]),0)
    if not i or not x<k[0]<X:continue
    (a,b),(c,d)=Q[i-1:i+1];y=b+(d-b)*(u-a)/((c-a) or 1);sg=1 if v>k[1] else -1
    if (v-y)*sg>-.2:new[k]=[round(u,2),round((v+y)/2-.1*sg,2)]
  for f,P in pages.items():
   n=0
   for t in P.values():
    for w in t['way']:
     if w[5]=='motorway' and w[8]:
      for p,e in zip(w[:2],w[8]):
       q=new.get((p[0],p[2]))
       if q and math.dist(e[:2],q)>.03:e[:2]=q;n+=1
   if n:f.write_bytes(pack(P));print('transit',f.stem,n,'edges moved')
def main():
 medians()
 for f in sorted((root/'map/under').glob('*_*.bin')):
  P=unpack(f);n=0
  for id,t in P.items():
   i,j=place(id)
   for q in ADD:
    if max(q[0],q[3])>i*4-16 and min(q[0],q[3])<i*4+144 and max(q[1],q[4])>j*4-16 and min(q[1],q[4])<j*4+144 and q not in t.get('ride',[]):t.setdefault('ride',[]).append(q);n+=1
   for q in map(list,FLAT):
    if i*4-20<q[0]<i*4+148 and j*4-20<q[1]<j*4+148 and q not in t.get('flat',[]):t.setdefault('flat',[]).append(q);n+=1
   for r in t.get('ride',[]):
    m=(r[0]+r[3])/2,(r[1]+r[4])/2
    for x,z,R,*w in WIDTH:
     if len(r)<15 and math.dist(m,(x,z))<R and r[6:6+len(w)]!=w:r[6:6+len(w)]=w;n+=1
    for x,z,*w in SLAB:
     if len(r)>14 and math.dist(m,(x,z))<1 and r[6:10]+r[14:16]!=w:r[6:10]=w[:4];r[14:16]=w[4:];n+=1
   for key in('h','lift'):
    d=pairs(t.get(key,[]));keep={q:v for q,v in d.items() if not any(inside((i+q%33)*4,(j+q//33)*4,p) for p in PITS)}
    if len(keep)<len(d):n+=1;t[key]=[w for q in sorted(keep) for w in(q,keep[q])]
   d=pairs(t.get('lift',[]));was=dict(d)
   for x,z,y in GROUND:
    u,v=x/4-i,z/4-j
    if 0<=u<=32 and 0<=v<=32:d[int(u+33*v)]=round(y*100)
   if d!=was:n+=1;t['lift']=[w for q in sorted(d) for w in(q,d[q])]
  if n:f.write_bytes(pack(P));print(f.stem,n,'records changed')
if __name__=='__main__':main()
