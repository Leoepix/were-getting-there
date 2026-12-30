"""Recorded use, zoning and building kind for every outline in map/*.bin.

  python3 raw/rebuild/uses.py fetch /tmp/uses     # run again until every line says "left 0"
  python3 raw/rebuild/uses.py build /tmp/uses     # writes map/uses.bin

Needs numpy and shapely. fetch asks the City feature service only for the columns
in LAYERS: no owners, mailing addresses or sales. SOURCES.md has the dataset names."""
import collections,glob,gzip,json,math,os,re,subprocess,sys,time,zlib
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
MAP=Path(__file__).resolve().parents[2]/'map'
SERVICE='https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/'
LAYERS={
 'OPA_PROPERTIES_PUBLIC':'objectid,parcel_number,pin,category_code_description,building_code_description,building_code_description_new,zoning,number_stories,year_built',
 'PWD_PARCELS':'objectid,brt_id,pin,bldg_desc,num_accounts',
 'Land_Use':'objectid,c_dig2,c_dig3,c_dig3desc,pin',
 'Zoning_BaseDistricts':'objectid,code,long_code'}

# ---------- download, 2,000 rows a file, resumable ----------
def fetch(limit=45):
 start=time.time()
 def ask(layer,**k):
  a=['curl','-s','-m','40','--compressed','-G',SERVICE+layer+'/FeatureServer/0/query']
  for x,y in dict(k,f='json').items():a+=['--data-urlencode',f'{x}={y}']
  for i in range(3):
   try:
    d=json.loads(subprocess.run(a,capture_output=True).stdout)
    if 'features' in d:return d
   except ValueError:pass
   time.sleep(1+i)
 def page(job):
  layer,a=job;p=f'{layer}-{a:08d}.gz'
  if os.path.exists(p):return 0
  if time.time()-start>limit:return 1
  d=ask(layer,where=f'objectid>={a} and objectid<{a+2000}',outFields=LAYERS[layer],outSR=4326,geometryPrecision=6)
  if d is None or d.get('exceededTransferLimit'):return 1
  with gzip.open(p+'.t','wt') as f:json.dump(d['features'],f)
  os.rename(p+'.t',p);return 0
 for layer in LAYERS:
  if not os.path.exists(layer+'.max'):
   top=ask(layer,where='1=1',outFields='objectid',orderByFields='objectid DESC',resultRecordCount=1,returnGeometry='false')
   Path(layer+'.max').write_text(str(top['features'][0]['attributes']['objectid']))
  jobs=[(layer,a) for a in range(0,int(Path(layer+'.max').read_text())+1,2000)]
  with ThreadPoolExecutor(4) as pool:print(layer,'left',sum(pool.map(page,jobs)),flush=True)

# ---------- what the assessor's words mean ----------
# First match wins: pattern, use, kind. Tried on the new description, then the old one.
WORDS=[(re.compile(a),b,c) for a,b,c in [
 (r'CONDO PARK|PKG LOT|CAR LOT NO BUILD|^VACANT|BILLBOARD|AIR RIGHTS|^OTHER$|JUNKYARD|CONDO STORAGE|MISC NOT|PIERS','',''),
 (r'MXD-COM|MIXED|W/OFF STR|OFF/STR|OFF-STR|STR/OFF\+APT|DOWNTOWN ROW|CONVERTED DWELLING','mixed','store'),
 (r'GAS|SERVICE STATION|CONV FOOD MARKET W/','shop','gas'),
 (r'^AUTO|CAR WASH','shop','auto'),
 (r'SUPERM','shop','supermarket'),
 (r'DEPT STORE|DEPARTMENT STORE|SHOPPING MALL','shop','bigbox'),
 (r'SHOPPING CENTER|SHOP CENT','shop','strip'),
 (r'^BANK','shop','bank'),
 (r"RESTAUR|REST'RNT|FRANCHISE FOOD|DRIVE IN",'shop','food'),
 (r'BAR/LOUNGE|TAVERN|NITECLB','shop','bar'),
 (r'CONV FOOD MARKET|RETAIL|^STORE|STR/OFF|CLEANING|COM CONDO','shop','store'),
 (r'HOTEL|MOTEL','apartment','hotel'),
 (r'PARKING GARAGE','unknown','parking'),
 (r'MEDICAL|DIALYSIS|VETERINARY|HEALTH FAC','office','medical'),
 (r'OFFICE WAREHOUSE|WAREHOUSE - |PREFAB WARE|TRUCK|LUMBER STOR|HANGER|COLD','industrial','warehouse'),
 (r'MINI WAREHOUSE','industrial','storage'),
 (r'LOFT','industrial','loft'),
 (r'WAREHOUSE|MARINE TERM','industrial','warehouse'),
 (r'^IND|MANUFACTURING|HEAVY IND|ASPHALT|TELCO|TELEPHONE|WATER TREAT|PUB UTIL|POWRHSE|FILT','industrial','factory'),
 (r'OFFICE|^OFF BLD|RESEARCH|LABORATORY|RADIO/TV|TV/RADIO|MISC ADMIN','office','office'),
 (r'RELIGIOUS|WORSHIP','civic','church'),
 (r'COLLEGE|UNIVERSITY','civic','college'),
 (r'DORMITORY','apartment','flats'),
 (r'SCHOOL|DAY CARE','civic','school'),
 (r'HOSPITAL','civic','hospital'),
 (r'POLICE','civic','station'),
 (r'LIBRARY','civic','library'),
 (r'CULTURAL|THEAT|MUSEUM|AUDITORIUM|CONVENTION CENTER|AMUSE HALL','civic','culture'),
 (r'FUNERAL|SOCIAL|CLUB HOUSE|PRIV CLUB|LODGE|YMCA','civic','hall'),
 (r"GOV'T|POST OFFICE|MILIT|CORRECTIONAL|CEMETERY",'civic','civic'),
 (r'TERMINAL|RR STA|MISC BUS|SEPTA|AMUSE TRANS','civic','transit'),
 (r'^AMUS|RECREAT|FITNESS|GYMNAS|STADIUM|ARENA|SPORTS|BOWLING|SKATING|SWIM|CLUB|CASINO|HEALTH SPA','civic','rec'),
 (r'PRIV GAR|^GAR ','unknown','shed'),
 (r'HIGH RISE|APTS 100','apartment','highrise'),
 (r'NURSING|LIFE CARE|BOARDING|^APT|CONDO|CONV/APT|CONV APT','apartment','flats'),
 (r'^TWIN|^SEMI|^S/D','house','twin'),
 (r'^ROW|TOWNHOUSE','house','row'),
 (r'CONVENTIONAL|SPLIT|OLD STYLE|COLONIAL|RANCH|CAPE|CONTEMP|TUDOR|BUNGALOW|BI LEVEL|LOG HOME|MANUFACTURED|^DET|DWELL','house','house')]]
seen={}
def words(text):
 if text not in seen:
  seen[text]=next(((b,c) for a,b,c in WORDS if a.search(text)),('','')) if text else ('','')
 return seen[text]
def account(cat,old,new):
 cat=cat or ''
 use,kind=words((new or '').strip())
 if not kind:use,kind=words((old or '').strip())
 if cat=='MULTI FAMILY' and use=='house' or cat.startswith('APARTMENTS') and use=='house':use='apartment'
 if cat=='MIXED USE' and use in('house','apartment','shop',''):use,kind='mixed','store' if kind in('row','twin','house','store','') else kind
 if cat in('COMMERCIAL','RETAIL') and use=='house':use,kind='shop','store'
 if not kind:
  use,kind={'SINGLE FAMILY':('house','house'),'MULTI FAMILY':('apartment','flats'),'COMMERCIAL':('shop','store'),'RETAIL':('shop','store'),'OFFICES':('office','office'),'HOTEL':('apartment','hotel'),
   'INDUSTRIAL':('industrial','warehouse'),'GARAGE - COMMERCIAL':('unknown','parking'),'GARAGE - RESIDENTIAL':('unknown','shed')}.get(cat,('apartment','flats') if cat.startswith('APART') else ('',''))
  if (new or old or '').startswith(('VACANT','NON PD','PKG LOT','PD PKG')):use=kind=''
 return use,kind
# the most telling account speaks for a parcel or a building that has several
RANK=['hospital','college','transit','school','church','library','station','culture','supermarket','bigbox','strip','gas','hotel','highrise','office','medical','bank','food','auto','bar','hall','civic','rec','loft','factory','storage','warehouse','flats','store','parking','twin','row','house','shed']
RANK={k:i for i,k in enumerate(RANK)}
def settle(items):
 """items: [(use,kind,stories)] -> use,kind"""
 items=[i for i in items if i[1]]
 if not items:return '',''
 n=collections.Counter((u,k) for u,k,_ in items);homes=sum(c for (u,k),c in n.items() if u in('house','apartment') and k!='hotel');trade=sum(c for (u,k),c in n.items() if u in('shop','office'))
 use,kind=min(n,key=lambda q:(RANK[q[1]],-n[q]))
 if homes>=5:
  big=any(k=='highrise' for _,k in n) or homes>=120
  if trade or ('mixed','store') in n:return 'mixed','highrise' if big else 'flats'
  if RANK[kind]>=RANK['flats'] or kind=='highrise':return 'apartment','highrise' if big else 'flats'
 if homes and trade and homes<5 and kind in('store','office','food','medical','bank'):return 'mixed','store' if kind!='office' else 'office'
 if kind=='row' and homes>1 and use=='house':return 'apartment','flats'
 return use,kind
def landuse(code,desc):
 d=(desc or '')[:3]
 fine={'121':('house','row'),'124':('apartment','row'),'122':('apartment','house'),'111':('house','house'),'112':('house','twin'),'123':('apartment','twin'),'133':('apartment','flats'),'135':('apartment','hotel'),
  '213':('shop','auto'),'212':('shop','food'),'222':('shop','store'),'311':('industrial','factory'),'312':('industrial','factory'),'313':('industrial','factory'),
  '411':('office','medical'),'412':('civic','school'),'413':('civic','school'),'414':('civic','library'),'416':('civic','station'),'417':('civic','church'),'418':('civic','hall'),
  '514':('unknown','parking'),'512':('civic','transit'),'516':('civic','transit'),'611':('civic','culture'),'612':('civic','culture'),'613':('civic','culture')}.get(d)
 if fine:return fine
 return {'11':('house','house'),'12':('house','row'),'13':('apartment','flats'),'21':('shop','store'),'22':('office','office'),'23':('mixed','store'),'31':('industrial','warehouse'),'41':('civic','civic'),
  '61':('civic','culture'),'62':('civic','rec'),'71':('civic','rec'),'72':('civic','civic')}.get(str(code or ''),('',''))

# ---------- match ----------
def build():
 import numpy as np,shapely as sh
 kx=111320*math.cos(math.radians(39.9524))
 def polygons(layer):
  ga,rows=[],[]
  for path in sorted(glob.glob(layer+'-*.gz')):
   for f in json.load(gzip.open(path)):
    rings=(f.get('geometry') or {}).get('rings')
    if rings:rows.append(f['attributes']);ga.append(rings)
  # build_area nests the rings: right for holes and for islands alike
  pts=[];ring=[];own=[];n=0
  for i,rings in enumerate(ga):
   for r in rings:
    if len(r)<4:continue
    pts.append(np.asarray(r)[:,:2]);ring.append(np.full(len(r),n));own.append(i);n+=1
  P=(np.concatenate(pts)+[75.1636,-39.9524])*[kx,-110990];R=sh.linearrings(P,indices=np.concatenate(ring));own=np.array(own);poly=sh.polygons(R)
  out=np.empty(len(ga),object);first=np.searchsorted(own,np.arange(len(ga)));count=np.bincount(own,minlength=len(ga))
  one=count==1;out[one]=poly[first[one]]
  for i in np.flatnonzero(~one):
   if not count[i]:out[i]=sh.Polygon();continue
   r=R[first[i]:first[i]+count[i]]
   try:out[i]=sh.build_area(sh.geometrycollections(r))
   except sh.errors.GEOSException:out[i]=sh.build_area(sh.node(sh.multilinestrings([sh.LineString(q.coords) for q in r])))
  bad=~sh.is_valid(out);out[bad]=sh.buffer(out[bad],0);print(layer,len(out),flush=True);return out,rows
 inflate=lambda n:json.loads(zlib.decompress((MAP/(n+'.bin')).read_bytes(),-15))
 shapes=[];fids=[];tall=[]
 for a,b in json.loads((MAP/'index.json').read_text()):
  for t in inflate(f'{a}_{b}').values():
   for o in t.get('b',[]):
    if len(o[1][0])>2:shapes.append(sh.Polygon(o[1][0],[h for h in o[1][1:] if len(h)>2]));fids.append(o[3]);tall.append(o[0])
 G=np.array(shapes);fids=np.array(fids);bad=~sh.is_valid(G);G[bad]=sh.buffer(G[bad],0);area=sh.area(G);mid=sh.point_on_surface(G)
 print('outlines',len(G),flush=True)
 # accounts
 A=[];xy=[]
 for path in sorted(glob.glob('OPA_PROPERTIES_PUBLIC-*.gz')):
  for f in json.load(gzip.open(path)):
   a,g=f['attributes'],f.get('geometry') or {}
   u,k=account(a['category_code_description'],a['building_code_description'],a['building_code_description_new'])
   A.append((u,k,a['number_stories'],a['parcel_number'],a['pin']));x=g.get('x');xy.append((x,g['y']) if isinstance(x,(int,float)) else (0,0))
 pts=sh.points((np.array(xy,float)+[75.1636,-39.9524])*[kx,-110990]);number={a[3]:i for i,a in enumerate(A)}
 pins=collections.defaultdict(list)
 for i,a in enumerate(A):
  if a[4]:pins[a[4]].append(i)
 print('accounts',len(A),flush=True)
 # parcels: accounts by number, by pin, and by the city's own point
 parcels,prow=polygons('PWD_PARCELS');tree=sh.STRtree(parcels);on=collections.defaultdict(set)
 for i,p in enumerate(prow):
  if p['brt_id'] in number:on[i].add(number[p['brt_id']])
  if p['pin']:on[i].update(pins.get(p['pin'],()))
 taken={j for s in on.values() for j in s}
 for i,p in zip(*tree.query(pts,'intersects')):
  if i not in taken or (prow[p]['num_accounts'] or 0)>1:on[p].add(i)
 say={i:settle([A[j][:3] for j in s]) for i,s in on.items()}
 print('parcels with a kind',sum(1 for v in say.values() if v[1]),flush=True)
 home=np.full(len(G),-1);i,p=tree.query(mid,'intersects');home[i]=p
 miss=np.flatnonzero(home<0);i,p=tree.query(G[miss],'intersects')
 if len(i):
  over=sh.area(sh.intersection(G[miss[i]],parcels[p]));order=np.argsort(over);keep=over[order]>.2*area[miss[i[order]]];home[miss[i[order]][keep]]=p[order][keep]
 print('outlines on a parcel',int((home>=0).sum()),flush=True)
 # an outline over several parcels hears all of them
 many=collections.defaultdict(set);i,p=tree.query(G[area>150],'intersects');big=np.flatnonzero(area>150)
 heart=sh.point_on_surface(parcels);good=sh.contains(G[big[i]],heart[p])
 for a,b in zip(big[i[good]],p[good]):many[a].add(b)
 inside=collections.defaultdict(list)
 for a,o in zip(*sh.STRtree(G).query(pts,'intersects')):inside[o].append(a)
 land,lrow=polygons('Land_Use');lk=np.full(len(G),-1);i,p=sh.STRtree(land).query(mid,'intersects');lk[i]=p
 zones,zrow=polygons('Zoning_BaseDistricts');zt=sh.STRtree(zones);zk=np.full(len(G),-1);i,p=zt.query(mid,'intersects');zk[i]=p
 lost=np.flatnonzero(zk<0);q=zt.query_nearest(mid[lost],max_distance=40,all_matches=False);zk[lost[q[0]]]=q[1]
 # biggest outline on each parcel
 main={}
 for o in np.argsort(area):
  if home[o]>=0:main[home[o]]=o
 combos={};best={};tally=collections.Counter();how=collections.Counter()
 for o in range(len(G)):
  h=home[o];use=kind='';back=0
  if h>=0:
   use,kind=say.get(h,('',''));back=int(main[h]!=o and area[o]<.34*area[main[h]])
  if len(many.get(o,()))>1 and not back:
   u,k=settle([A[j][:3] for q in many[o]|{h} if q in on for j in on[q]]);use,kind=(u,k) if k else (use,kind)
  src='parcel' if kind else ''
  if not kind and o in inside:
   use,kind=settle([A[j][:3] for j in inside[o]]);src='point' if kind else ''
  l=landuse(lrow[lk[o]]['c_dig2'],lrow[lk[o]]['c_dig3desc']) if lk[o]>=0 else ('','')
  if l[1] and not kind:use,kind=l;src='land use'
  # a broad assessor word gives way to a finer or a civic land use
  elif l[1] and kind=='store' and use=='shop' and l[1] in('auto','food','church','school','library','station'):use,kind=l
  elif l[0]=='civic' and kind in('civic','warehouse') and l[1] not in('civic','rec'):use,kind=l
  if back and (use in('house','apartment','mixed') or kind=='shed') and area[o]<120:kind='shed'
  # the records call whole complexes high rise; the outline's own height decides
  if kind=='highrise' and tall[o]<20:kind='flats'
  elif kind=='flats' and tall[o]>=30:kind='highrise'
  how[src or 'none']+=1
  item=(use or 'unknown',zrow[zk[o]]['code'] if zk[o]>=0 else '',kind,back);f=int(fids[o])
  if f not in best or area[o]>best[f][0]:best[f]=(area[o],item)
 order=sorted(best);common=collections.Counter(best[f][1] for f in order)
 for n,(item,_) in enumerate(common.most_common()):combos[item]=n
 data={'k':[list(k) for k in combos],'f':[b-a for a,b in zip([0]+order,order)],'c':[combos[best[f][1]] for f in order]}
 raw=zlib.compressobj(9,zlib.DEFLATED,-15);blob=raw.compress(json.dumps(data,separators=(',',':')).encode())+raw.flush();(MAP/'uses.bin').write_bytes(blob)
 print('bytes',len(blob),'combos',len(combos));print(how)
 print(collections.Counter(best[f][1][0] for f in order));print(collections.Counter(best[f][1][2] for f in order))
if __name__=='__main__':
 os.makedirs(sys.argv[2],exist_ok=True);os.chdir(sys.argv[2]);{'fetch':fetch,'build':build}[sys.argv[1]]()
