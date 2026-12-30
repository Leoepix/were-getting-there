import sys;sys.path.insert(0,'/tmp/air')
from planes import *
P0=[p for p in json.load(open('planes2.json')) if p[4] or p[5]>.72]
P0=[p for p in P0 if not(p[4] is None and p[1]<-7100 and p[2]<8560) and not(p[1]<-8600 and p[2]<9000 and p[2]>8700 and p[4] is None)]
def poly(t,x,z,h):
  c,q=math.cos(h),math.sin(h);return Polygon([(x+u*c-v*q,z+u*q+v*c) for u,v in shape(t).exterior.coords])
B=unary_union([Polygon(pts(w)).buffer(0) for w,e in W.items() if 'building' in e.get('tags',{}) and len(e['nodes'])>3])
K=[poly(*p[:4]) for p in P0];G=[(e['tags'].get('ref'),*P(e['lat'],e['lon'])) for e in N.values() if e.get('tags',{}).get('aeroway')=='gate']
new=[]
for ref,x,z in G:
  if not ref or any(k.distance(Point(x,z))<14 for k in K):continue
  b=(-1,)
  for h in np.arange(0,2*np.pi,np.pi/12):
    if B.contains(Point(x+22*math.cos(h),z+22*math.sin(h))):continue
    c=fit(x,z,h,['crj','e175','b738','a321'],np.arange(2,30,3.),np.arange(-12,13,3.),(0,))
    if c[0]>b[0]:b=c
  if b[0]>.35:
    b=fit(b[2],b[3],b[4],['crj','e175','a319','b738','a321','b752'],np.arange(-4,4.1,1),np.arange(-3,3.1,1),np.radians([-8,-5,-2,0,2,5,8]));q=poly(*b[1:5])
    if b[0]>.5 and q.intersection(B).area<8 and not any(q.intersection(k).area>8 for k in K):K.append(q);P0.append([b[1],round(b[2],1),round(b[3],1),round(b[4],3),ref,round(b[0],2)]);new.append((ref,b[1],round(b[0],2)))
print(len(P0),new);json.dump(P0,open('planes3.json','w'))
