"""Look for highway faults past the city line, on what the game draws.

    python clips.py [plain]      plain: map/suburb without map/highway

 buried   the ground stands above the road
 stacked  two ribbons overlap with .35 to 4.5 m between them
 same     two overlap at one height, more than 2 m2 (lanes drawn over lanes)
 jump     an edge moves sideways by over half a metre where two pieces meet
 step     the height changes by over 8 cm where two pieces meet
 steep    over 9% (highways and ramps) or 13% (streets)
 bump     the grade changes by over 5 points within one joint
 low      a ribbon less than 4.8 m over a street that passes under it
 rail     a ribbon less than 5.3 m over a track
 bank     ground over .3 m above the rails (js/rails.js cuts most of it back)"""
import sys
from highways import *
def main():
 plain='plain' in sys.argv;P=json.load(open(root/'map/suburb/index.json'));pool=mp.Pool(4);R=dict(pool.map(one,P['pages'],chunksize=16))
 land=Land(R);W=[];G=[]
 if plain:land.h=np.where(np.isnan(land.raw),land.h,land.raw)
 for (u,v),p in R.items():
  f=dest/f'{u}_{v}.bin';d=unpack(f) if f.exists() and not plain else {}
  for id,t in d.get('tiles',{}).items():
   if t.get('h'):land.over(int(id),t['h'])
   for r in t.get('way',[]):
    if isinstance(r[0],str):
     m,w,s,k,l,*c=r;c=[q/100 for q in c];W.append((m,k,c[0],c[1],c[2],c[3],c[4],c[5],*c[6:10],*c[12:16]))
    else:W.append((r[5],{'':0,'fill':1,'road':2}[r[7]],*r[0],*r[1],*r[8][0][:4],*r[8][1][:4]))
  if d.get('own'):continue
  ox,oz=u*1024,v*1024
  def add(m,w,k,a,b,y,Y):
   L=math.dist(a,b)
   if L<.03:return
   n=max(1,math.ceil(L/12)) if k==2 else 1;x=-(b[1]-a[1])/L*w/2,(b[0]-a[0])/L*w/2
   for i in range(n):
    p,q=[(a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f) for f in(i/n,(i+1)/n)]
    e=(float(land(np.array(p))),float(land(np.array(q)))) if k==2 else (y,Y);W.append((m,k,p[0],e[0],p[1],q[0],e[1],q[1],p[0]-x[0],p[1]-x[1],p[0]+x[0],p[1]+x[1],q[0]-x[0],q[1]-x[1],q[0]+x[0],q[1]+x[1]))
  for m,w,q in p['main']:
   for a,b in zip(q,q[1:]):
    c=(a+b)/2
    if ox<=c[0]<ox+1024 and oz<=c[1]<oz+1024:add(m,w,2,a,b,0,0)
  for m,w,k,q in p['way']:
   for a,b in zip(q,q[1:]):add(m,w,k,a[:2],b[:2],a[2],b[2])
 mode=np.array([w[0] for w in W]);kind=np.array([w[1] for w in W]);V=np.array([w[2:] for w in W]);n=len(W);A=(V[:,6:8]+V[:,8:10])/2;B=(V[:,10:12]+V[:,12:14])/2;ya,yb=V[:,1]+.075,V[:,4]+.075;hit=defaultdict(list);big=np.isin(mode,MODES[:5])
 worst=np.zeros(n)
 for f in(.03,.25,.5,.75,.97):
  for s in(.03,.25,.5,.75,.97):
   p=(V[:,6:8]*(1-s)+V[:,8:10]*s)*(1-f)+(V[:,10:12]*(1-s)+V[:,12:14]*s)*f;g=land(p);worst=np.maximum(worst,np.nan_to_num(g-(ya*(1-f)+yb*f),nan=-9))
 if plain:worst[kind==2]=0
 hit['buried']=[(worst[i],*A[i]) for i in np.flatnonzero(worst>.03)]
 L=np.maximum(np.hypot(V[:,3]-V[:,0],V[:,5]-V[:,2]),.05);s=(yb-ya)/L
 hit['steep']=[(abs(s[i]),*A[i]) for i in np.flatnonzero((np.abs(s)>np.where(big,.09,.13))&(L>1.5))]
 quad=sh.convex_hull(sh.multipoints(V[:,6:].reshape(n,4,2)));a,b=sh.STRtree(quad).query(quad,predicate='intersects');m=a<b;a,b=a[m],b[m];I=sh.intersection(quad[a],quad[b]);area=sh.area(I);m=area>.5;a,b,area=a[m],b[m],area[m];c=np.column_stack([sh.get_x(sh.centroid(I[m])),sh.get_y(sh.centroid(I[m]))])
 lev=lambda i:(lambda f:ya[i]*(1-f)+yb[i]*f)(along(i,c,A,B));dy=np.abs(lev(a)-lev(b))
 hit['stacked']=[(dy[i],*c[i]) for i in np.flatnonzero((dy>.35)&(dy<4.5))]
 key=lambda x,z:(round(x,1),round(z,1));N=defaultdict(list)
 for i in range(n):N[key(V[i,0],V[i,2])].append((i,0));N[key(V[i,3],V[i,5])].append((i,1))
 touch={tuple(sorted((i,j))) for q in N.values() for i,_ in q for j,_ in q if i!=j}
 hit['same']=[(area[i],*c[i]) for i in np.flatnonzero((dy<=.35)&(area>2)) if (a[i],b[i]) not in touch]
 for q in N.values():
  if len(q)!=2 or q[0][1]==q[1][1]:continue
  (i,e),(j,f)=q
  if (B[i]-A[i])@(B[j]-A[j])<0:continue        # the two halves of a divided road end here
  p,r=V[i,6+4*e:10+4*e],V[j,6+4*f:10+4*f];d=max(math.dist(p[:2],r[:2]),math.dist(p[2:],r[2:]))
  if d>.5:hit['jump'].append((d,*p[:2]))
  v=abs((yb if e else ya)[i]-(yb if f else ya)[j])
  if v>.08:hit['step'].append((v,*p[:2]))
  g=abs(s[i]-s[j])
  if g>.05 and min(L[i],L[j])>1:hit['bump'].append((g,*p[:2]))
 T=[];C=[]
 for p in R.values():
  for k,_,_,q in p['streets']:T.append(sh.LineString(q));C.append(k)
 T=np.array(T);inner=sh.buffer(quad,-1);i,t=sh.STRtree(T).query(inner,predicate='intersects');x=sh.intersection(T[t],inner[i]);m=sh.length(x)>2;i,x=i[m],x[m];c=np.column_stack([sh.get_x(sh.centroid(x)),sh.get_y(sh.centroid(x))]);d=lev(i)-land(c)
 hit['low']=[(d[k],*c[k]) for k in np.flatnonzero((d>.6)&(d<4.8))]
 # railways: a car is 4.6 m high and 3.2 wide
 for m_,k_,p in tracks(unpack(root/'map/suburb/rails.bin')):
  if k_==3:continue
  G.append(np.hstack([p[:-1],p[1:]]))
 K=np.vstack(G);i,t=sh.STRtree(sh.linestrings(K[:,[0,2,3,5]].reshape(-1,2,2))).query(sh.buffer(quad,1.4),predicate='intersects');c=[]
 x=sh.intersection(sh.linestrings(K[t][:,[0,2,3,5]].reshape(-1,2,2)),sh.buffer(quad[i],1.4));c=np.column_stack([sh.get_x(sh.centroid(x)),sh.get_y(sh.centroid(x))]);f=along(np.arange(len(t)),c,K[t][:,[0,2]],K[t][:,[3,5]]);gap=lev(i)-(K[t][:,1]*(1-f)+K[t][:,4]*f)
 hit['rail']=[(gap[q],*c[q]) for q in np.flatnonzero((gap>.4)&(gap<5.3))]
 q=np.vstack([K[:,:3],(K[:,:3]+K[:,3:])/2]);d=land(q[:,[0,2]])-q[:,1];hit['bank']=[(d[k],q[k,0],q[k,2]) for k in np.flatnonzero((d>.3)&(d<6))]
 for k in('rail','bank','buried','stacked','same','jump','step','steep','bump','low'):
  done=[]
  for d,x,z in sorted(hit[k],reverse=True):
   for g in done:
    if math.hypot(g[1]-x,g[2]-z)<40:g[3]+=1;break
   else:done.append([round(float(d),2),round(float(x)),round(float(z)),1])
  print(f'{k:8}{len(hit[k]):6} pieces in {len(done)} places',*(tuple(q[:3]) for q in done[:12]))
if __name__=='__main__':main()
