"""Real store names for the shops in the game: writes map/shops.bin.

    python3 raw/shops/match.py WORK

WORK holds places.parquet and hood.geojson (fetch.py) and b*.json (dump.cjs).
Every neighborhood and town gets its best-known stores, up to TOP, each on the
business outline it stands in or beside. Nobody publishes visitor counts, so
"best known" is a score: see score()."""
import glob,json,math,re,sys,unicodedata,zlib
from collections import Counter,defaultdict
from pathlib import Path
import numpy as np,pyarrow.parquet as pq,shapely as sh
root=Path(__file__).resolve().parents[2];work=Path(sys.argv[1]);TOP,LOW=100,50
EAST=111320*math.cos(math.radians(39.9524));NORTH=110990
def metres(g):return sh.transform(g,lambda c:np.column_stack([(c[:,0]+75.1636)*EAST,(39.9524-c[:,1])*NORTH]))
# What counts as a store, and how much a kind stands for its street. SPARE only fills places with few.
KIND={}
for w,names in {1.0:'''fashion_and_apparel_store food_and_beverage_store specialty_store department_store books_music_and_video_store shopping_mall discount_store
 flowers_and_gifts_store convenience_store pharmacy_and_drug_store second_hand_store sporting_goods_store toys_and_games_store musical_instrument_and_pro_audio_store
 electronics_store hardware_home_and_garden_store arts_crafts_and_hobby_store personal_care_and_beauty_store animal_and_pet_store office_supply_store warehouse_club_store superstore market farmers_market shopping''',
 .9:'restaurant casual_eatery coffee_shop cafe bar fast_food_restaurant smoothie_juice_bar brewery non_alcoholic_beverage_venue food_court movie_theater music_venue lounge dance_club distillery winery alcoholic_beverage_venue comedy_club arcade',
 .5:'personal_or_beauty_service bank_or_credit_union gas_station fueling_station laundry_service hotel gym fitness_studio art_gallery vehicle_parts_store',
 }.items():
 for n in names.split():KIND[n]=w
SPARE='auto_dealer vehicle_service automotive_service animal_or_pet_service printing_service shipping_or_delivery_service vision_or_eye_care_clinic dental_clinic lodging travel_service event_or_party_service preschool wellness_service sport_or_fitness_facility specialty_school'.split()
# Names people come from elsewhere for. Only a push: they must be in the data to appear.
KNOWN=re.compile(r'^(the )?('+'''pats king of steaks|genos steaks|jims (south|steaks)|dalessandros|johns roast pork|tony lukes|angelos pizzeria|reading terminal|di ?brunos? bros|federal donuts|zahav|parc$|monks cafe|south philly barbacoa|kalaya|suraya|johnny brendas|union transfer|tattooed mom|repo records|famous 4th street|hersheys?els? east|sabrinas cafe|green eggs cafe|high street|fork$|franklin fountain|shane confectionery|ishkabibbles|isgro|termini bro|sarcones|claudio|fantes|talluto|ralphs italian|villa di roma|victor cafe|marras|pizzeria beddia|frankford hall|la colombe|reanimator|elixr|rival bros|mcgillins|dirty franks|bobs? and barbaras|bob & barbaras|uncle bobbies|white dog cafe|han dynasty|dim sum garden|nan zhou|teds? tasty|penang|vietnam (restaurant|cafe)|cafe diem|pho 75|hung vuong|abyssinia|clark park|saad|booker|dock street|manakeesh|dahlak|chubbys|manayunk brewing|zesty|chaps|mamas pizz|czerws|tacconelli|hinge|gauls|stock ?s? bakery|steves prince of steaks|chickies|the dining car|four seasons diner|mayfair diner|kings? of prussia mall|cherry hill mall|weavers way|mcnallys|valley green inn|trolley car|the fillmore|punch line|la cabra|steel city|minella|bryn mawr film|ardmore music|carlinos|iron hill|tired hands|the great american pub|wegmans|trader joes|whole foods|target$|ikea|macys|nordstrom|bloomingdales|rei$|acme|giant$|shoprite|wawa|primos|lees hoagie|slack ?s? hoagie|donkeys place|south street|theatre of living arts|harrys occult|philly aids thrift|joseph fox|head house|national mechanics|race street cafe|city tavern|khyber|sonnys famous|campos|the plough|amada|buddakan|morimoto|el vez|barbuzzo|vedge|the dandelion|butcher and singer|del friscos|oyster house|little petes|rouge$|devon seafood|american sardine|pub on passyunk|garage$|triangle tavern|fountain porter|stogie joes|le virtu|laurel$|essen|brigantessas|chinatown square|bassetts|beilers|dinics|pearls oyster|old city coffee|metropolitan bakery'''+r')\b')
def flat(s):return re.sub(r'\s+',' ',re.sub(r"[^a-z0-9& ]",'',unicodedata.normalize('NFKD',s.replace('’',"'").lower()).encode('ascii','ignore').decode())).strip()
def tidy(s):
 """The words over the door: no branch, no company form."""
 s=re.sub(r'\s*[\(\[].*?[\)\]]','',s.replace('’',"'").replace('`',"'"));s=re.split(r'\s+[-–—|•~]+\s*|\s*[|–—•]\s*|\s*[:,]\s+|\s+@\s*|\s+at\s+the\s+|\s+/\s+| #\s?\d',s)[0]
 s=re.sub(r"(,?\s+(llc|inc|corp|ltd|co)\.?)+$",'',s.strip(),flags=re.I);s=re.sub(r'\s+(of|in|at)\s+(north|south|west|east|center city)?\s*(philadelphia|philly|phila)$','',s,flags=re.I);s=re.sub(r'\s+(philadelphia|pa|nj)$','',s,flags=re.I) if len(s.split())>2 else s
 return re.sub(r'\s+',' ',s).strip(' .-')
def score(r,name):
 """Well recorded, reachable, listed by several sources, a known chain or a known name."""
 src={s['dataset'] for s in r['sources']}-{'Overture','Overture-signals'};f=flat(name)
 return 2*(r['confidence'] or 0)+.5*bool(r['websites'])+.5*bool(r['socials'])+.2*bool(r['phones'])+.3*(len(src)-1)+.5*bool(r['brand'])+.3*(r['operating_status']=='open')+KIND.get(r['basic_category'],0)+3*bool(KNOWN.match(f))
# A bare first and last name is somebody's own listing, not a sign. Chains (Kate Spade) pass.
FIRST=set('''aaron adam alan albert alex alexander alexis alice alicia allison amanda amber amy andrea andrew angela ann anna anne anthony antonio arthur ashley barbara benjamin beth betty brandon brenda brian brittany bruce bryan carl carlos carol caroline catherine charles cheryl chris christina christine christopher cindy craig crystal cynthia daniel danielle david dawn deborah debra denise dennis diana diane donald donna dorothy douglas edward elizabeth emily eric erica erin eugene evelyn frank gary george gerald gina gloria grace greg gregory harold heather helen henry howard jack jacob jacqueline james jamie jane janet janice jason jean jeff jeffrey jennifer jeremy jerry jessica jill joan joe john jonathan jose joseph joshua joyce juan judith judy julia julie justin karen katherine kathleen kathryn keith kelly kenneth kevin kim kimberly larry laura lauren lawrence leonard lillian linda lisa lori louis luis margaret maria marie marilyn mark martin mary matthew megan melissa michael michelle mike miguel nancy natalie nathan nicholas nicole nina pamela patricia patrick paul peter philip rachel ralph raymond rebecca richard robert robin roger ronald rose russell ruth ryan samantha samuel sandra sara sarah scott sean sharon shawn sheila shirley stacy stanley stephanie stephen steve steven susan tammy teresa terry theresa thomas tiffany timothy tina todd tracy tyler vanessa victor victoria vincent virginia walter wanda wayne wendy william zachary'''.split())
def person(name,r):
 w=name.lower().split();return not r['brand'] and len(w) in(2,3) and w[0] in FIRST and all(re.fullmatch(r'[a-z]\.?|[a-z-]{3,}',v) for v in w) and not re.search(r"(shop|salon|deli|pizza|cafe|bar|grill|pub|tavern|market|food\w*|store|hair|nails?|spa|jewel\w+|flor\w+|flowers|steaks?|studio|barber|gallery|books|bakery|house|cleaners|boutique|hotel|kitchen|restaurant|the|and|gym|fitness|shoes?|furniture|toys|sushi|diner|beauty|wine|water ice|ice|garden|gardens|pharmacy|drugs?|bridal|cakes?|candy|fashions?|tailors?|sons|station|coffee|lounge)$",w[-1]) and not KNOWN.match(flat(name))
rows=[]
BAD=re.compile(r'\b(atm|kiosk|coinstar|redbox|propane|bitcoin|western union|moneygram|parking|corporate|headquarters|distribution center|deli department|photographer|consult\w*|catering|mobile|escort|sex|xxx|vape|foundation|association|wedding|dj|llc|marketing|construction|contract\w+|realty|building products|solutions|recycling|rental|student|education|recreation center|charter|university|college)\b|www\.|https?|\.com',re.I)
for r in pq.read_table(work/'places.parquet').to_pylist():
 k=r['basic_category'];raw=(r['names'] or {}).get('primary') or ''
 if k not in KIND and k not in SPARE or r['operating_status'] in('permanently_closed','temporarily_closed') or (r['confidence'] or 0)<.45:continue
 name=tidy(raw)
 if r['brand'] and r['brand']['names'] and len(r['brand']['names']['primary'] or '')<len(name):
  b=r['brand']['names']['primary']
  if b and flat(name).startswith(flat(b)):name=b
 if not 2<len(name)<=30 or not name.isascii() and not flat(name) or BAD.search(name) or not re.search('[A-Za-z]',name) or person(name,r) or re.match(r'\d+ .*\b(st|ave|street|avenue|rd|road|blvd|pike)\.?$',name,re.I):continue
 a=(r['addresses'] or [{}])[0] or {};rows.append((score(r,name),name,k in SPARE,sh.from_wkb(r['geometry']),(a.get('locality') or '').strip().title(),a.get('region') or ''))
rows.sort(key=lambda r:(-r[0],r[1]));P=metres(np.array([r[3] for r in rows],dtype=object));print(len(rows),'stores on record')
# ---------- the outlines, and how many shops each has room for ----------
B=[b for f in sorted(glob.glob(str(work/'b*.json'))) for b in json.load(open(f)) if b[1] not in('culture','hospital')]   # columns and lobbies, no room for a board
G=sh.make_valid(np.array([sh.Polygon(np.array(b[6])/10) for b in B],dtype=object));tree=sh.STRtree(G);room=[]
for b in B:
 r,s=b[6],b[7];w=sum(math.dist(r[i],r[(i+1)%len(r)])/10 for i in range(len(r)) if abs(s[i])==2) or math.sqrt(b[5])
 room.append(max(1,min(1 if b[1] in('corner','gas','bank','hotel','food','auto','bar') else 3 if b[1] in('tower','office','flats','rec','mill','warehouse') else 16,int(w/5.6))))
# ---------- which neighborhood or town ----------
hood=json.load(open(work/'hood.geojson'))['features'];H=metres(np.array([sh.make_valid(sh.geometry.shape(f['geometry'])) for f in hood],dtype=object));where=[None]*len(rows)
i,j=sh.STRtree(H).query(P,predicate='intersects')
for a,b in zip(i,j):where[a]=hood[b]['properties']['MAPNAME']
city=sh.buffer(sh.union_all(H),0);towns=Counter()
# only stores the map has a business outline for, from here on
pi,bi=tree.query(P,predicate='dwithin',distance=45);near=defaultdict(list)
for a,b,d in zip(pi,bi,sh.distance(P[pi],G[bi])):near[a].append((d,b))
FIX={'Phila':'Philadelphia','Upr Darby':'Upper Darby','Bala Cynwyd ':'Bala Cynwyd','Kng Of Prussa':'King Of Prussia','Kop':'King Of Prussia','Cherry Hill Township':'Cherry Hill','W Conshohocken':'West Conshohocken'}
for n,r in enumerate(rows):
 if where[n] is None and n in near:
  t=FIX.get(r[4],re.sub(r'\s+(Township|Twp|Boro|Borough)\.?$','',r[4]));where[n]=(t,r[5][-2:]);towns[where[n]]+=1
big=[n for n in near if isinstance(where[n],tuple) and towns[where[n]]>=25 and where[n][0] not in('','Philadelphia')];T=sh.STRtree(P[big])
for n in near:
 w=where[n]
 if isinstance(w,tuple) and (towns[w]<25 or w[0] in('','Philadelphia')):where[n]=where[big[T.nearest(P[n])]]     # a misspelled or tiny address: whoever is closest
where=[w[0]+(', NJ' if w[1]=='NJ' else '') if isinstance(w,tuple) else w for w in where]
# ---------- best first, each on its own building ----------
used=Counter();count=Counter();chain=Counter();put=defaultdict(list);seen=set();total=Counter(where[n] for n in near);dist=[]
def same(a,b):
 """One store under two names, or a counter inside it (CVS Photo)."""
 a,b=sorted((a,b),key=len);return len(a)>4 and b.startswith(a) or a[:4]==b[:4]=='cvs '
def place(n,reach):
 s,name,_,_,_,_=rows[n];w=where[n];key=flat(name);x,z=P[n].x,P[n].y
 if chain[w,key]>=3 or n in seen:return
 if any((k==key or math.hypot(x-a,z-c)<45 and same(k,key)) and math.hypot(x-a,z-c)<90 for k,a,c in spot[int(x//200),int(z//200)]):return
 for d,b in sorted(near[n]):
  if d>reach:return
  if used[b]>=room[b]:continue
  used[b]+=1;count[w]+=1;chain[w,key]+=1;seen.add(n);dist.append(d);put[B[b][0]].append((name,x,z))
  for i in(-1,0,1):
   for j in(-1,0,1):spot[int(x//200)+i,int(z//200)+j].append((key,x,z))
  return
spot=defaultdict(list);order=sorted(near)
for spare,reach,most in((0,22,TOP),(0,45,LOW),(1,22,LOW)):
 for n in order:
  if rows[n][2]==bool(spare) and count[where[n]]<most:place(n,reach)
# ---------- [names, {outline: [name number, x, z, ...]}] ----------
names=sorted({n for v in put.values() for n,_,_ in v});at={n:i for i,n in enumerate(names)}
data=json.dumps({'names':names,'at':{str(k):[q for n,x,z in v for q in (at[n],round(x),round(z))] for k,v in sorted(put.items(),key=lambda v:str(v[0]))}},ensure_ascii=False,separators=(',',':')).encode()
c=zlib.compressobj(9,zlib.DEFLATED,-15,9);out=c.compress(data)+c.flush();(root/'map/shops.bin').write_bytes(out)
isin=lambda a:a in{f['properties']['MAPNAME'] for f in hood}
json.dump({'count':count,'on record':total},open(work/'areas.json','w'),indent=0)
C=[(a,count[a],total[a]) for a in total if a];print(sum(count.values()),'names,',len(put),'buildings,',len(C),'areas,',len(out),'bytes; inside or within 5 m',sum(d<5 for d in dist))
for label,k in(('city',[c for c in C if isin(c[0])]),('towns',[c for c in C if not isin(c[0])])):print(label,len(k),'| 100:',sum(c[1]>=100 for c in k),'| 50-99:',sum(50<=c[1]<100 for c in k),'| under 50:',[c for c in sorted(k,key=lambda c:-c[1]) if c[1]<50])
