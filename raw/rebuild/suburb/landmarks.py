"""Outlines of the original game's landmarks past the city line: writes
map/suburb/landmarks.bin for js/landmarks-outer.js.

    python landmarks.py [--show]

Every row: model, a point inside the real outline, height of the walls in
metres, a point the front faces. The outline is Overture's. HEIGHT None takes
Overture's own. Rows with a list give the outline by hand where Overture has
none, and say why. A model's frame has its middle at the front: u to the right
of someone looking at it, d out toward them."""
import pickle
from common import *
L=[
 # model, x, z, height, front looks at
 # without the footbridges north of the hall, which cross the tracks
 ('terminal69',-8167,-1098,11,(-8175,-960),-80.6),
 ('tower69',-8074,-932,19,(-8135,-930)),
 ('mcclatchy',-8163,-1009,14,(-8160,-1080)),
 ('film',-13241,-7659,8.4,(-13225,-7690)),
 ('hospital',-13469,-7386,20,(-13330,-7350)),
 ('pembroke',-12786,-8213,10.5,(-12750,-8150)),
 ('taylor',-12772,-8321,11,(-12820,-8200)),
 ('founders',-12263,-6383,10,None),
 ('times',-10701,-6247,None,(-10730,-6200)),
 ('dept',-10643,-6208,11,(-10670,-6170)),
 ('shops',-10660,-6276,None,(-10680,-6200)),('shops',-10712,-6182,8,(-10690,-6240)),('shops',-10734,-6238,8,(-10745,-6205)),
 ('camden',3724,839,22,(3800,850)),
 ('montco',-15333,-18099,14,(-15400,-18125)),
 ('delco',-19465,3634,14,(-19480,3700)),
 ('mediatheatre',-19090,3883,10,(-19085,3840)),
 ('villanova',-15335,-9277,13,(-15345,-9240)),
 ('parrish',-16264,5238,13,(-16240,5300)),
 ('indianking',11363,5924,9.2,(11385,5960)),
 ('scottishrite',6735,4210,12,(6650,4200)),
 ('cabin',-11752,1569,2.9,(-11755,1580)),
 ('lansdowne',-9244,1446,12,(-9290,1440)),
 ('nitre',-10687,-3747,6.4,(-10680,-3775)),
 ('merion',-7749,-6356,4.6,(-7743,-6320)),
 ('brynmawrstation',-12985,-7690,4.6,(-12995,-7665)),
 ('norristown',-15479,-17870,None,(-15465,-17900)),
 ('rand',3815,1032,None,(3780,1032)),('rand',3815,1056,None,(3780,1056)),('randlow',3743,1035,None,(3780,1035)),
 # King of Prussia: the Court and the Plaza, their department stores and the garage
 ('mall',-19521,-15035,14,(-19560,-14800)),('mall',-19241,-15143,16,(-19200,-14900)),('mall',-18972,-15182,None,(-18900,-15100),"BLOOMINGDALE'S"),('mall',-19112,-15105,None,(-19080,-15000),"MACY'S"),
 ('mall',-19497,-14921,None,(-19480,-14800),'NORDSTROM'),('mall',-19304,-15038,None,(-19200,-15000)),('mall',-19305,-14911,None,(-19280,-14800),'NETFLIX HOUSE'),
 ('garage',-19619,-14891,None,(-19600,-14800)),
 # No outline in the source. The site is the theatre's own map point beside 105 West Lancaster Avenue; its size is a guess.
 ('waynetheatre',[(-19197,-10191.5),(-19177,-10190.8),(-19178,-10231),(-19198,-10231.7)],None,10,(-19185,-10170)),
 # A bronze on a small plaza off Kings Highway: the plinth only. Placed from the original game's coordinates, moved to the mouth of the lane between the shops.
 ('haddy',[(11306,5975.2),(11311.5,5971.8),(11312.7,5973.8),(11307.2,5977.2)],None,.55,(11322,5992)),
]
def local(g,front):
 """The box of an outline along its walls: middle of its front edge, u to the right, d outward."""
 c=np.array(g.centroid.coords[0]);p=sh.get_coordinates(g.exterior);e=np.diff(p,axis=0);a=np.angle(np.sum(np.hypot(*e.T)*np.exp(4j*np.arctan2(e[:,1],e[:,0]))))/4
 look=np.array(front)-c;n=max((np.array([math.cos(a+k*math.pi/2),math.sin(a+k*math.pi/2)]) for k in range(4)),key=lambda n:n@look);u=np.array([n[1],-n[0]])
 q=(p-c)@np.array([u,n]).T;return c+u*(q[:,0].min()+q[:,0].max())/2+n*q[:,1].max(),u,n
def main(show=False):
 t=table('building',['id','geometry','height','names']);G=shapes('building',t);T=sh.STRtree(G);out=[]
 # streets that pass under a building, as wide as both kerbs and a walk
 roads=[sh.LineString(r[2]) if len(r[2][0])==2 else sh.LineString([p[:2] for p in r[2]]) for r in pickle.load(open(WORK/'net.pkl','rb'))['rows'] if r[0] in('tertiary','unclassified') and len(r[2])>1];R=sh.STRtree(roads)
 for m,x,z,h,front,*cut in L:
  if isinstance(x,list):g=sh.Polygon(x)
  else:
   I=[i for i in T.query(sh.Point(x,z)) if G[i].covers(sh.Point(x,z))]
   if not I:print('no outline',m,x,z);continue
   i=min(I,key=lambda i:G[i].area);g=G[i];g=max(sh.get_parts(g),key=lambda p:p.area);h=h or t['height'][i].as_py()
  g=sh.simplify(g,.25);front=front or (g.centroid.x+30,g.centroid.y);o,u,n=local(g,front);name=cut.pop() if cut and isinstance(cut[-1],str) else ''
  if cut:g=max(sh.get_parts(g.intersection(sh.Polygon([o+u*a+n*c for a,c in((-300,9),(300,9),(300,cut[0]),(-300,cut[0]))]))),key=lambda p:p.area)
  parts=[(m,g)]
  if m=='mall':
   way=[roads[i] for i in R.query(g) if roads[i].intersection(g).length>3]
   if way:
    way=sh.union_all([w.buffer(8,cap_style='flat') for w in way]).buffer(6).buffer(-6);part=lambda q,k:[p for p in sh.get_parts(sh.simplify(q,.25)) if p.geom_type=='Polygon' and p.area>k]
    parts=[('mall',p) for p in part(g.difference(way),40)]+[('mallbridge',p) for p in part(g.intersection(way),20)]
  for m,g in parts:
   rings=[np.round(sh.get_coordinates(q)[:-1],1).tolist() for q in(g.exterior,*[q for q in g.interiors if sh.Polygon(q).area>20])]
   q=(np.array(rings[0])-o)@np.array([u,n]).T;w=[float(v) for v in(q[:,0].min(),q[:,0].max(),q[:,1].min(),q[:,1].max())]
   out.append([m,round(h,1),rings,[round(float(v),4) for v in(*o,*u)],[round(v,1) for v in w],name])
  if show:print(m,'area',round(g.area),'h',h,'u',w[0].__round__(1),w[1].__round__(1),'d',w[2].__round__(1),'at',np.round(o),'n',np.round(n,2),'\n   ',' '.join(f'{a:.1f},{b:.1f}' for a,b in q) if len(q)<45 else len(q))
 c=zlib.compressobj(9,zlib.DEFLATED,-15,9);b=c.compress(json.dumps(out,separators=(',',':')).encode())+c.flush();(dest/'landmarks.bin').write_bytes(b);print(len(out),'landmarks',len(b),'bytes')
if __name__=='__main__':main('--show' in sys.argv)
