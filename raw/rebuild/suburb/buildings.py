"""Homes and other buildings past the city line, written to WORK/buildings.pkl.

    python buildings.py nsi      once: the structure inventory from PROP/nsi_*.json to small tables in WORK/homes
    python buildings.py          the list pack.py reads: (polygon, height, use, fronts) and the table of uses

Outlines and heights: Overture. Storeys, occupancy and units: National Structure
Inventory (one point a structure). Land use and town: DVRPC 2023. Trades: Overture
places. docs/suburb-homes.md says what is measured and what is judged."""
from common import *
import pickle
from collections import defaultdict
import pyarrow as pa,pyarrow.parquet as pq,pandas as pd
from net import WIDE,CLASS
from pack import width
COUNTIES='42045 42091 42029 42017 34007 34005 34015 10003'.split();HOMES=WORK/'homes'
count=Counter()
def nsi():
 HOMES.mkdir(parents=True,exist_ok=True)
 for c in COUNTIES:
  d=json.load(open(PROP/f'nsi_{c}.json'))['features'];t={k:[q['properties'].get(k) for q in d] for k in ('occtype','med_yr_blt','num_story','sqft','bldheight','source')}
  xy=np.array([q['geometry']['coordinates'][:2] for q in d],float);del d
  t['x']=(xy[:,0]+75.1636)*EAST;t['z']=(39.9524-xy[:,1])*NORTH;pq.write_table(pa.table(t),HOMES/f'nsi_{c}.parquet')
def unit(*a):
 """A steady number 0..1 from whole numbers, so every run gives the same homes."""
 h=2166136261
 for v in a:h=((h^(int(v)&0xffffffff))*16777619)&0xffffffff;h^=h>>13
 h=(h*2654435761)&0xffffffff;return (h^h>>16)%100003/100003

# ---------- where, and what the land is ----------
SMALL=14
def gather():
 t=table('building').to_pandas();g=shapes('building');P=set(pages());c=sh.get_coordinates(sh.centroid(g))
 ok=np.fromiter(((int(x//1024),int(z//1024)) in P for x,z in c),bool,len(c))&~sh.contains_xy(county(),c);t=t[ok].drop(columns='geometry');g=g[ok]
 count['outlines past the line']=len(t)
 bad=~sh.is_valid(g);g[bad]=sh.buffer(g[bad],0)
 many=np.flatnonzero(sh.get_type_id(g)!=3)
 for i in many:g[i]=max(sh.get_parts(g[i]),key=lambda q:q.area)
 a=sh.area(g);keep=(a>=SMALL)&~t['class'].isin(['roof','bridge_structure','carport','shelter','storage_tank']).values;count['too small, canopies and tanks']=int((~keep).sum())
 t=t[keep];g=g[keep];a=a[keep]
 # the same building mapped twice, or already standing in the city's own files
 T=sh.STRtree(g);i,j=T.query(g,'intersects');m=(a[i]<a[j])|(a[i]==a[j])&(i<j);i,j=i[m],j[m];dup=np.zeros(len(g),bool);dup[i[sh.area(sh.intersection(g[i],g[j]))>.5*a[i]]]=1
 own=[]
 for u,v in json.load(open(root/'map/index.json')):
  for tile in unpack(root/f'map/{u}_{v}.bin').values():own+=[sh.Polygon(o[1][0]) for o in tile['b'] if len(o[1][0])>2]
 own=np.array(own,dtype=object);own=own[sh.dwithin(sh.boundary(county()),own,400)];b=~sh.is_valid(own);own[b]=sh.buffer(own[b],0)
 i,j=T.query(own,'intersects');hit=sh.area(sh.intersection(own[i],g[j]))>.2*a[j];town=np.zeros(len(g),bool);town[j[hit]]=1
 count['mapped twice']=int(dup.sum());count['already in the city']=int((town&~dup).sum());k=~(dup|town)
 return t[k].reset_index(drop=True),g[k],own
def land(mid):
 d=json.load(open(PROP/'landuse.json'));G=metres(sh.from_geojson(np.array([json.dumps(f['geometry']) for f in d],dtype=object)));bad=~sh.is_valid(G);G[bad]=sh.buffer(G[bad],0)
 T=sh.STRtree(G);i,j=T.query_nearest(mid,max_distance=400,all_matches=False);sub=np.full(len(mid),'',object);town=np.full(len(mid),'',object)
 sub[i]=[d[k]['properties']['lu23sub'] for k in j];town[i]=[d[k]['properties']['mun_name'] for k in j]
 # parking lots around a shop belong to the shop
 sub=np.array([s[:4]+'0' if s.endswith('9') else s for s in sub],object);return sub,town
PLACES={k:v for v,l in {
 'church':'christian_place_of_worship catholic_place_of_worship place_of_worship jewish_place_of_worship muslim_place_of_worship buddhist_place_of_worship hindu_place_of_worship',
 'school':'elementary_school middle_school high_school preschool private_school place_of_learning','college':'college_university campus_building','library':'library museum theatre_venue performing_arts_venue',
 'station':'fire_station police_station','hospital':'hospital','bank':'bank_or_credit_union','gas':'gas_station fueling_station','auto':'automotive_service auto_dealer vehicle_dealer vehicle_parts_store',
 'food':'restaurant fast_food_restaurant casual_eatery coffee_shop cafe','bar':'bar brewery lounge','supermarket':'supermarket grocery_store food_and_beverage_store','bigbox':'department_store warehouse_club_store shopping_mall',
 'hotel':'hotel','storage':'storage_facility','rec':'gym sport_or_fitness_facility sports_and_recreation stadium_arena','transit':'train_station','hall':'community_center event_venue funeral_service labor_union'}.items() for k in l.split()}
OSM=dict(church='church',chapel='church',cathedral='church',temple='church',synagogue='church',mosque='church',school='school',kindergarten='school',university='college',college='college',hospital='hospital',library='library',retail='store',supermarket='supermarket',office='office',
 industrial='warehouse',warehouse='warehouse',hangar='warehouse',barn='warehouse',stable='warehouse',greenhouse='shed',farm_auxiliary='shed',train_station='transit',transportation='transit',parking='parking',hotel='hotel',fire_station='station',civic='civic',public='civic',government='civic',post_office='civic',
 stadium='rec',sports_centre='rec',grandstand='rec',garage='shed',garages='shed',shed='shed',outbuilding='shed',hut='shed',boathouse='shed',toilets='shed',kiosk='shed',service='shed')
USE=dict(church='civic',school='civic',college='civic',library='civic',station='civic',hospital='civic',civic='civic',hall='civic',rec='civic',transit='civic',bank='shop',gas='shop',auto='shop',food='shop',bar='shop',supermarket='shop',bigbox='shop',strip='shop',store='shop',office='office',medical='office',
 hotel='apartment',flats='apartment',storage='industrial',warehouse='industrial',factory='industrial',parking='unknown',shed='unknown')
NSI=dict(COM1='store',COM2='warehouse',COM3='store',COM4='office',COM5='bank',COM6='hospital',COM7='medical',COM8='food',COM9='library',COM10='parking',IND1='factory',IND2='warehouse',IND3='factory',IND4='factory',IND5='office',IND6='warehouse',REL1='church',GOV1='civic',GOV2='station',EDU1='school',EDU2='college',RES4='hotel',RES5='flats',RES6='flats')
def ground(sub,area):
 """What the land-use survey alone says of a building that is not a home."""
 return {'06020':'bigbox' if area>1700 else 'strip','06010':'bigbox' if area>1700 else 'strip','06030':'bigbox' if area>1700 else 'store','06050':'office','06060':'hotel','06070':'storage','06040':'store','06000':'store','03000':'warehouse','03010':'warehouse','03020':'warehouse',
  '07030':'church' if area>170 else 'hall','07020':'school','07010':'hospital' if area>3500 else 'medical','07000':'hall' if area<700 else 'civic','07040':'civic','07050':'hall','08000':'civic','09000':'rec' if area>250 else 'hall','09010':'rec' if area>250 else 'hall','04000':'transit','04020':'transit','04030':'warehouse'}.get(sub,'warehouse' if sub[:2] in('05','11') else '')

# ---------- which home ----------
MAIN={'Lower Merion Township','Narberth Borough','Radnor Township','Tredyffrin Township','Easttown Township','Newtown Township','Willistown Township','Rose Valley Borough','Bryn Athyn Borough'}
STONE={'Haverford Township','Cheltenham Township','Abington Township','Jenkintown Borough','Springfield Township','Swarthmore Borough','Whitemarsh Township','Nether Providence Township','Upper Providence Township','Upper Dublin Township','Wallingford','Haddonfield Borough','Moorestown Township','Ambler Borough'}
MILL={'Norristown Borough','Bridgeport Borough','Conshohocken Borough','West Conshohocken Borough','Chester City','Camden City','Gloucester City','Marcus Hook Borough','Upland Borough','Eddystone Borough','Trainer Borough','Burlington City','Riverside Township'}
def style(group,floors,year,town,h,area,wide,k,block):
 """k is this home's own number 0..1, block the one it shares with its neighbours."""
 # the year is the middle one of a few blocks: with a middle of 1950 many of the homes are older
 old=year<1946 or floors>1 and year<1958 and (block*7.31)%1<(1958-year)/16;main=town in MAIN;stone=main or town in STONE
 if group>2:
  if year>=1968:return 'modern' if year>1995 and k<.3 else 'colonial'
  if town in MILL:return ('italianate' if block<.4 and floors>1 and h>8.6 else 'worker' if block<.75 else 'porchrow')
  return 'porchrow' if year<1950 and block<.68 or year<1941 else 'airlite'
 if group==2:return 'twin' if year<(1972 if town.endswith(('Borough','City')) else 1957) else 'halves'
 if floors<1.5:
  if area<88 or year<1947:return 'cape'
  return 'split' if 1954<=year<=1978 and area>105 and block<.22 else 'ranch' if area>118 or block<.45 else 'cape'
 if old:
  if main:return 'manor' if k<.72 or area>260 else 'foursquare' if k<.86 else 'colonial'
  if stone:return 'manor' if block<.5 else 'foursquare' if k<.75 else 'colonial'
  return 'foursquare' if k<.7 else 'cape' if area<95 else 'colonial'
 if year<1980:
  if main and (area>230 or block<.25):return 'manor'
  if 1950<=year and 95<area<240 and block<(.34 if year<1972 else .2):return 'split'
  if area<92:return 'cape' if k<.7 else 'house'
  return 'colonial' if k<.45 else 'house'
 return 'newer'
def tall(floors,h,name,area):
 """The laser heights here are averages over a roof and run low, so a home keeps the
 measured height only inside the band its recorded storeys allow."""
 lo,hi={1:(4.6,5.6),2:(7.6,9.2)}.get(floors,(10.2,12.4))
 if name=='cape':lo,hi=5.6,6.8
 if name=='split':lo,hi=6.2,7.2
 if name in('manor','newer') and floors>1:lo+=.6+min(1.2,area/400);hi+=1.4
 if name in('airlite','porchrow','worker','modern','italianate'):lo,hi={1:(4.6,5.6),2:(6.8,8.2)}.get(floors,(9.4,11.4))
 return min(hi,max(lo,h*1.18 if h==h else (lo+hi)/2))

def cutup(g,pts,street):
 """One outline over several homes becomes one outline each, at even widths."""
 n=len(pts);r=sh.get_coordinates(sh.minimum_rotated_rectangle(g))[:4];a,b=r[1]-r[0],r[2]-r[1];L,W=np.hypot(*a),np.hypot(*b)
 if min(L,W)<1:return
 a/=L;b/=W;pa_,pb=np.ptp(pts@a),np.ptp(pts@b)
 if max(pa_,pb)>3:along=a if pa_/L>pb/W else b
 elif n>2:along=a if L>W else b
 else:along=a if abs(street@a)<abs(street@b) else b     # side by side, both facing the street
 across=np.array([-along[1],along[0]]);q=sh.get_coordinates(g);s=q@along;t=q@across;lo,w=s.min(),np.ptp(s)/n
 if not 3.9<=w<=15 or np.ptp(t)<5:return
 out=[]
 for i in range(n):
  e=[lo+w*i-(i==0),lo+w*(i+1)+(i==n-1)];box=sh.Polygon([along*x+across*y for x,y in((e[0],t.min()-1),(e[1],t.min()-1),(e[1],t.max()+1),(e[0],t.max()+1))])
  p=[q for q in sh.get_parts(sh.intersection(g,box)) if q.geom_type=='Polygon']
  if not p:return
  p=max(p,key=lambda q:q.area)
  if p.area<22:return
  out.append(p)
 return out

def main():
 t,g,own=gather();a=sh.area(g);mid=sh.point_on_surface(g);cen=sh.get_coordinates(sh.centroid(g));sub,town=land(mid)
 N=pd.concat([pd.read_parquet(HOMES/f'nsi_{c}.parquet') for c in COUNTIES],ignore_index=True);lo,hi=cen.min(0)-30,cen.max(0)+30;N=N[(N.x>lo[0])&(N.x<hi[0])&(N.z>lo[1])&(N.z<hi[1])].reset_index(drop=True)
 T=sh.STRtree(g);xy=N[['x','z']].values;p=sh.points(xy);at=np.full(len(N),-1);i,j=T.query(p,'intersects');at[i]=j;m=np.flatnonzero(at<0);i,j=T.query_nearest(p[m],max_distance=12,all_matches=False)
 taken=set(at);free=np.array([q not in taken and a[q]>45 for q in j],bool) if len(j) else np.zeros(0,bool);at[m[i[free]]]=j[free]
 rec=defaultdict(list);occ=np.array([o.split('-')[0] for o in N.occtype]);fl=N.num_story.values;yr=N.med_yr_blt.values;src=N.source.values
 for i,b in enumerate(at):
  if b>=0:rec[b].append(i)
 # trades standing in the building
 pl=table('place').to_pandas();pg=shapes('place');k=(pl.confidence>.55).values&pl.basic_category.isin(PLACES).values&(pl.operating_status!='permanently_closed').values;pl=pl[k];i,j=T.query(pg[k],'dwithin',4);trade=defaultdict(Counter);cat=pl.basic_category.tolist()
 for q,b in zip(i,j):trade[b][PLACES[cat[q]]]+=1
 ad=table('address').to_pandas();ag=shapes('address');i,j=T.query(ag,'dwithin',2);door=defaultdict(dict);nu,st=ad.number.tolist(),ad.street.tolist();axy=sh.get_coordinates(ag)
 for q,b in zip(i,j):door[b].setdefault((nu[q],st[q]),axy[q])
 del ad,ag,pl,pg
 # nearest recorded home, for outlines with no record of their own
 res=np.flatnonzero((at>=0)&np.char.startswith(occ,'RES'));near=sh.STRtree(p[res])
 net=pickle.load(open(WORK/'net.pkl','rb'));rows=net['rows'];main_=[sh.LineString(r[2]) for r in rows if not r[4] and r[0]!='service'];ST=sh.STRtree(main_)
 osm=t['class'].fillna('').tolist();high=t.height.values.astype(float)
 out=[]                                                                # polygon, height, kind, use, style info
 _,nb=near.query_nearest(mid,all_matches=False);nd=sh.distance(mid,p[res[nb]])
 tn=ST.query_nearest(mid,all_matches=False)[1];foot=sh.line_interpolate_point(np.array(main_,dtype=object)[tn],sh.line_locate_point(np.array(main_,dtype=object)[tn],mid));toward=sh.get_coordinates(foot)-sh.get_coordinates(mid);toward/=np.maximum(1e-6,np.hypot(*toward.T))[:,None]
 for b in range(len(g)):
  R=rec.get(b,[]);A=a[b];s=sub[b];h=high[b];O=[occ[i] for i in R];homes=[i for i in R if occ[i] in('RES1','RES2','RES3A','RES3B')];flat=[o for o in O if o in('RES3C','RES3D','RES3E','RES3F','RES5','RES6')];trade_=[o for o in O if o not in('RES1','RES2','RES3A','RES3B','AGR1') and o not in flat];tr=trade.get(b)
  o=OSM.get(osm[b],'');live=s[:3]=='010';kind='';how='record'
  if o=='shed' and (A<140 or not R):kind='shed';how='map class'
  elif o and o not in('store','office'):kind=o;how='map class'
  elif osm[b] in('house','detached','semidetached_house','terrace','bungalow','static_caravan') and (homes or not R):kind='home'
  elif osm[b] in('apartments','dormitory'):kind='flats';how='map class'
  elif homes and (not trade_ or live) and not (len(flat)>=len(homes)):kind='home'
  elif flat and (not trade_ or live):kind='flats'
  elif homes and trade_:kind='store' if s=='06040' or s=='06000' or s[:2]!='01' else 'home'
  elif trade_:
   if live and A<330 and trade_[0] in('COM1','COM3','COM4','COM7','GOV1','COM8','EDU1') and not (tr and tr.most_common(1)[0][0] in('church','school','station')):kind='home'
   else:
    kind=ground(s,A);
    if tr and tr.most_common(1)[0][0] in('church','gas','station','bank','library','hotel','school','college') or kind in('','store') and tr:kind=tr.most_common(1)[0][0];how='place'
    elif not kind or kind in('store','civic') and NSI[trade_[0]]!='civic':kind=NSI[trade_[0]]
    else:how='land use'
  elif homes or 'AGR1' in O:kind='home' if s[:2] in('01','14','12','10','09') else ground(s,A) or 'warehouse'
  else:                                                                # no record at all
   if A<58 or live and A<95 and nd[b]<26 or A<120 and nd[b]<16:kind='shed';how='size'
   elif live and A<420:kind='home';how='guess'
   elif live:kind='flats';how='guess'
   else:
    kind=tr.most_common(1)[0][0] if tr else ground(s,A);how='place' if tr else 'land use'
    if not kind:kind='home' if A<330 and s[:2] in('12','14') else 'warehouse' if A>330 else 'shed';how='guess'
  if kind=='supermarket' and A<900:kind='store'
  if kind=='gas' and A>450:kind='store'
  if kind=='bigbox' and A<1200:kind='strip'
  if kind=='hospital' and A<700:kind='medical'
  if kind=='store' and A>1500:kind='strip'
  if kind=='church' and A<110:kind='hall'
  if kind=='home' and A>620 and len(homes)<3:kind='flats'
  use='mixed' if homes and trade_ and kind=='store' else ''
  mine=homes or ([res[nb[b]]] if kind=='home' else R);F=[fl[i] for i in mine];floors=int(np.clip(round(np.median(F)),1,4)) if F else 0;year=int(np.median([yr[i] for i in mine])) if mine else 1965
  if kind=='home':
   count['homes: storeys from '+('parcel records' if any(src[i]=='P' for i in homes) else 'census estimate' if homes else 'the nearest home')]+=1
   # several homes under one outline: parcels first, addresses where no parcels were counted
   pts=xy[homes] if homes else np.zeros((0,2));doors=list(door.get(b,{}).values())
   if len(pts)<2 and 1<len(doors) and A/len(doors)>32:pts=np.array(doors)
   parts=cutup(g[b],pts,toward[b]) if len(pts)>1 and A/len(pts)>30 else None
   if parts:count['outlines cut into homes']+=1;count['homes cut out of them']+=len(parts)
   for q in parts or [g[b]]:out.append([q,h,'home','',how,floors,min(year,2024),town[b],len(parts or [0]),b])
  else:out.append([g[b],h,kind,use,how,floors,year,town[b],1,b])
 # ---------- clear of streets, decks and tracks ----------
 G=np.array([o[0] for o in out],dtype=object);G=sh.simplify(G,.3);cut=[]
 for r in rows:
  if not r[4]:cut.append(sh.LineString(r[2]).buffer(width(r)/2+.3,cap_style='flat'))
 for L in(net['decks'],net['fills']):
  for k,q,_ in L:cut.append(sh.LineString(q[:,:2]).buffer(width(rows[k],True)/2+.8,cap_style='flat'))
 road=len(cut)
 for r in net['rail']:
  if not r[2]:cut.append(r[0].buffer(1.9,cap_style='flat'))
 cut=np.array(cut,dtype=object);i,j=sh.STRtree(cut).query(G,'intersects');by=defaultdict(list);keep=np.ones(len(G),bool);extra=[]
 for q,c in zip(i,j):
  if c<road or out[q][2]!='transit':by[q].append(c)
 for q,c in by.items():
  old=G[q].area;left=[x for x in sh.get_parts(sh.difference(G[q],sh.union_all(cut[c]))) if x.geom_type=='Polygon' and x.area>SMALL];big=max(left,key=lambda x:x.area) if left else None
  if big is None or big.area<(28 if out[q][2]=='home' else SMALL) or big.area<.3*old and old<400:keep[q]=0;count['dropped: on a street, deck or track']+=1;continue
  if big.area<old-.5:count['trimmed at a street, deck or track']+=1
  G[q]=sh.simplify(big,.3)
  for x in left:
   if x is not big and x.area>60 and out[q][2]!='home':extra.append((sh.simplify(x,.3),out[q]));count['big buildings parted by a street']+=1
 out=[o for o,k in zip(out,keep) if k]+[o for _,o in extra];G=np.r_[G[keep],np.array([x for x,_ in extra],dtype=object)] if extra else G[keep]
 G=sh.set_precision(sh.orient_polygons(G),.1);ok=(sh.get_type_id(G)==3)&(sh.area(G)>SMALL-3);out=[o for o,k in zip(out,ok) if k];G=G[ok]
 # ---------- joined homes ----------
 from scipy.sparse import coo_matrix
 from scipy.sparse.csgraph import connected_components
 home=np.array([o[2]=='home' for o in out]);H=np.flatnonzero(home);T=sh.STRtree(G[H]);i,j=T.query(G[H],'dwithin',.45);m=i<j;i,j=i[m],j[m];m=sh.area(sh.intersection(sh.buffer(G[H[i]],.5),G[H[j]]))>1.2;_,lab=connected_components(coo_matrix((np.ones(m.sum()),(i[m],j[m])),(len(H),)*2),False);size=np.bincount(lab)[lab]
 group=np.ones(len(out),int);group[H]=size;row=np.zeros(len(out),int);row[H]=lab
 # ---------- names, heights, table ----------
 table_={};final=[];C=sh.get_coordinates(sh.centroid(G));kinds=Counter();styles=Counter();ways=Counter();A=sh.area(G);info=[]
 for n,o in enumerate(out):
  g_,h,kind,use,how,floors,year,tn_,_,b=o;x,z=C[n];ways[kind if kind=='home' else 'other',how]+=1
  if kind=='home':
   L=row[n];share=group[n]>1;block=unit(int(x//110),int(z//110),5) if not share else unit(int(x//70),int(z//70),6);own_=unit(b,17) if not share else unit(int(L),18);nm=style(group[n],floors,year,tn_,h if h==h else 0,A[n],0,own_,block)
   H_=tall(floors,h*(1 if not share else 1),nm,A[n])
   if share:H_=tall(floors,np.nan,nm,A[n])+(unit(int(L),21)-.5)*.8
   if not(h==h):count['homes with no measured height']+=1
   elif abs(H_-h)>1:count['homes whose height was moved over 1 m to fit their storeys']+=1
   key=('house','~'+nm,{1:'house',2:'twin'}.get(group[n],'row'),0);styles[nm]+=1
  else:
   if not(h==h):h=max(3.2,(floors or (1 if kind in('shed','gas') else 2))*3.4) if kind!='shed' else 3.1;count['other buildings with no measured height']+=1
   if kind=='shed':h=min(5.2,max(2.5,h))
   elif floors>1 and h<floors*3:h=floors*3.3;count['other buildings raised to fit their storeys']+=1
   elif kind in('warehouse','bigbox','strip','church') and h<4.6:h=4.6 if kind!='church' else 7
   else:h=max(3.4,h)
   if kind in('bigbox','strip','supermarket') and h>12.9:h=12.9;count['shops held to 12.9 m, the most a store model takes']+=1
   H_=min(h,130);key=(use or USE.get(kind,'unknown'),'',kind,int(kind=='shed'))
  kinds[key[2]]+=1;final.append((G[n],round(H_,1),table_.setdefault(key,len(table_))));info.append(key)
 # ---------- which walls face a street (the meaning of city.py) ----------
 rays=[];tag=[];Fr=[]
 for n,(q,_,_) in enumerate(final):
  c=sh.get_coordinates(q.exterior)[:-1];sign=1 if q.exterior.is_ccw else -1;Fr.append([0]*len(c));d=np.roll(c,-1,0)-c;w=np.hypot(*d.T)
  for k in np.flatnonzero(w>=1.25):
   x,z=(c[k]+c[(k+1)%len(c)])/2;dx,dz=sign*d[k,1]/w[k],-sign*d[k,0]/w[k];rays.append(((x+dx*.1,z+dz*.1),(x+dx*70,z+dz*70)));tag.append((n,k,sign,w[k]))
 rays=np.array(rays);tag=np.array(tag);L=sh.linestrings(rays);q=sh.points(rays[:,0]);who=tag[:,0].astype(int)
 def dist(tree,skip):
  D=np.full(len(L),200.)
  for s in range(0,len(L),200000):
   e=slice(s,s+200000);i,j=tree.query(L[e],'intersects')
   if skip:m=j!=who[e][i];i,j=i[m],j[m]
   np.minimum.at(D,i+s,sh.distance(q[e][i],tree.geometries[j]))
  return D
 street=dist(ST,0);everything=sh.STRtree(np.r_[G,own]);gap=dist(everything,1)
 for k,(n,e,sign,w) in enumerate(tag):Fr[int(n)][int(e)]=0 if gap[k]<.55 else int(sign*(2 if street[k]<min(gap[k],30) and w>2 else 1))
 # a home on a long lawn or behind another still has a front: the wide wall toward the street
 first=np.searchsorted(who,np.arange(len(final)+1));lost=[n for n in range(len(final)) if info[n][2]!='shed' and not any(abs(f)==2 for f in Fr[n])];tm=ST.query_nearest(sh.points(C[lost]),all_matches=False)[1];ln=np.array(main_,dtype=object)[tm];pt=sh.points(C[lost]);to=sh.get_coordinates(sh.line_interpolate_point(ln,sh.line_locate_point(ln,pt)))-C[lost]
 for n,v in zip(lost,to):
  best=None
  for k in range(first[n],first[n+1]):
   if gap[k]<.55 or tag[k,3]<2.4:continue
   r=(rays[k,1]-rays[k,0])/70;s=float(r@v)/max(1,np.hypot(*v))+min(1,tag[k,3]/12)*.6+(street[k]<gap[k])*.8
   if best is None or s>best[0]:best=s,k
  if best:Fr[n][int(tag[best[1],1])]=int(tag[best[1],2]*2)
 count['set back over 30 m or behind another: front chosen']=len(lost)
 build=[(q,h,u,f) for (q,h,u),f in zip(final,Fr)];pickle.dump((build,[list(k) for k in table_]),open(WORK/'buildings.pkl','wb'),4)
 print(len(build),'buildings,',len(table_),'uses')
 for c in(count,kinds,styles,ways):print(json.dumps({str(k):v for k,v in c.most_common()},indent=1))
if __name__=='__main__':nsi() if sys.argv[1:]==['nsi'] else main()
