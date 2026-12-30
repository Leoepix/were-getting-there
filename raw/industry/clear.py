"""Streets and open tracks, to keep everything placed here off them"""
import where
from decks import *
CARS=[14,14,12,9,6.8,4.5]
def lines():
  R=[];seen=set()
  for n in json.load(open(rt+'index.json')):
    for t in rd('_'.join(map(str,n))).values():
      for s in t['s']:
        w=CARS[s[0]]/2 if s[0]<6 else 2.6 if s[0]<16 else 1
        for a,b in zip(s[1],s[1][1:]):
          k=(*a,*b)
          if a!=b and k not in seen:seen.add(k);R.append((G.LineString([a,b]),w))
  for mode,_,v in ((q[0],q[1],q[2]) for q in rd('rails')['tracks']):
    x,y,z=v[:3];last=None
    for i in range(0,len(v),3):
      if i:x+=v[i];y+=v[i+1];z+=v[i+2]
      p=(x/100,z/100)
      if last and p!=last:
        g=H(*p)
        if g is not None and -1.5<y/100-g<4:R.append((G.LineString([last,p]),1.75))
      last=p
  return R
L=lines();LT=STRtree([a for a,_ in L])
def hit(g):
  """how far a shape reaches into a street or track, metres"""
  d=0
  for i in LT.query(g.buffer(8)):
    q=L[i][1]-g.distance(L[i][0])
    if q>d:d=q
  return d
def rect(x,z,deg,l,w):
  c,s=math.cos(math.radians(deg))/2,math.sin(math.radians(deg))/2
  return G.Polygon([(x+a*l*c-b*w*s,z+a*l*s+b*w*c) for a,b in((-1,-1),(1,-1),(1,1),(-1,1))])
