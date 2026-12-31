"""What each store in map/shops.bin sells, so js/stores.js can fit it out.

    python3 raw/shops/kinds.py WORK        (WORK from fetch.py; run it after match.py)

Adds `kinds` to map/shops.bin: one letter per store, in the order of `at`. The
category is the one on record, narrowed by the words in the name where the record
is broad ("restaurant", "food_and_beverage_store"). Letters: KINDS in js/stores.js."""
import json,math,re,sys,unicodedata,zlib
from collections import Counter,defaultdict
from pathlib import Path
import pyarrow.parquet as pq,shapely as sh
root=Path(__file__).resolve().parents[2]
EAST,NORTH=111320*math.cos(math.radians(39.9524)),110990            # as in match.py
def flat(s):return re.sub(r'\s+',' ',re.sub(r"[^a-z0-9& ]",'',unicodedata.normalize('NFKD',s.replace('’',"'").lower()).encode('ascii','ignore').decode())).strip()
CAT={}
for k,names in {'s':'fashion_and_apparel_store department_store','d':'convenience_store market','a':'superstore warehouse_club_store','p':'pharmacy_and_drug_store','t':'second_hand_store','A':'sporting_goods_store',
 'z':'toys_and_games_store arts_crafts_and_hobby_store discount_store','m':'musical_instrument_and_pro_audio_store','e':'electronics_store','h':'hardware_home_and_garden_store','n':'personal_care_and_beauty_store personal_or_beauty_service',
 'w':'animal_and_pet_store animal_or_pet_service','f':'flowers_and_gifts_store','B':'books_music_and_video_store office_supply_store','r':'restaurant casual_eatery food_court','c':'coffee_shop cafe smoothie_juice_bar non_alcoholic_beverage_venue',
 'x':'fast_food_restaurant','b':'bar brewery lounge dance_club distillery winery alcoholic_beverage_venue music_venue comedy_club arcade','l':'laundry_service','k':'bank_or_credit_union','v':'gym fitness_studio sport_or_fitness_facility','u':'vehicle_parts_store vehicle_service automotive_service auto_dealer','E':'art_gallery',
 'd2':'gas_station fueling_station food_and_beverage_store'}.items():
 for n in names.split():CAT[n]=k[0]
# the words over the door, first match wins
WORDS=[(k,re.compile(r'\b('+w+r')\b')) for k,w in [
 ('g',r'guns?|firearms?|gunsmith\w*|firing line|ammo|ammunition|armory|shooters?|shooting|tactical|delaware valley sports center'),
 ('C',r'barbers?|barber ?shop|cuts|fades?|clippers'),('l',r'laundr\w*|coin ?op|wash ?n ?\w*|cleaners|dry cleaning|suds'),('y',r'bakery|bakers|bagels?|pastr\w+|donuts?|doughnuts?|cakes?|cupcakes?|dunkin|krispy|bake\w*|cannoli|pretzels?|sweets|patisserie'),
 ('i',r'ice cream|gelat\w+|water ice|ritas?|creamery|frozen yogurt|froyo|baskin|haagen|dairy queen|custard|scoops?'),('x',r'pizza\w*|pizzeria|steaks?|cheesesteaks?|hoagies?|subway|mcdonalds|wendys|burger king|popeyes|kfc|wings?|taco bell|chipotle|burgers?|five guys|shake shack|checkers|sandwich\w*|fried chicken|chicken|halal|gyros?|falafel|dominos|papa johns|little caesars|wingstop|jersey mikes|firehouse|jimmy johns|raising canes|sonic|arbys|chick fil a|taqueria'),
 ('c',r'coffee|cafe|espresso|starbucks|tea|la colombe|roasters?|juice|smoothies?|boba'),('p',r'pharmacy|drugs?|cvs|walgreens|rite aid|apothecary'),('q',r'wine|spirits|liquors?|beer|beverages?|distribut\w+|bottle shop|six pack'),
 ('a',r'supermarket|acme|shoprite|giant|aldi|trader joes|whole foods|save a lot|supremo|h mart|sprouts|lidl|grocer\w*|costco|walmart|target|bjs|cousins|fresh grocer|co ?op|foods?'),
 ('d',r'wawa|7 ?eleven|deli\w*|mini ?mart|food mart|market|bodega|corner store|variety|convenience|papi|royal farms|sunoco|sheetz|tobacco|smoke'),
 ('b',r'bar|pub|tavern|taproom|brew\w*|saloon|ale ?house|beer garden|lounge|club'),('n',r'nails?|salon|spa|beauty|brows?|lash\w*|hair|sally|sephora|ulta|waxing|tattoos?|braid\w*'),
 ('j',r'jewel\w*|pawn|gold|diamonds?|watch\w*|pandora|kay|zales|tiffany'),('m',r'records?|vinyl|music|guitars?|drums?|piano'),('B',r'books?|barnes|comics?|news|staples'),('e',r'wireless|mobile|cellular|verizon|t mobile|at&t|metro ?pcs|boost|cricket|phones?|electronics|best buy|gamestop|apple|computers?|repair|vape'),
 ('D',r'furniture|mattress\w*|sofas?|interiors?|carpets?|flooring|rugs?|sleep\w*|ikea|raymour|ashley|lighting|antiques?|kitchens?'),('h',r'hardware|home depot|lowes|paints?|sherwin|benjamin moore|tools?|lumber|plumbing|supply|glass|keys?|locksmith'),
 ('w',r'pets?|petco|petsmart|dogs?|cats?|aquariums?|vet\w*'),('f',r'flor\w+|flowers?|gifts?|cards?|hallmark|garden\w*|plants?|party'),('t',r'thrift|goodwill|salvation army|consignment|vintage|resale|second ?hand'),
 ('v',r'gym|fitness|yoga|crossfit|pilates|boxing|martial|karate|planet fitness'),('u',r'auto\w*|tires?|pep boys|napa|advance|muffler|car wash|jiffy|motors?|cycles?'),('k',r'bank|credit union|pnc|citizens|wells fargo|td|santander|check cash\w*'),
 ('A',r'sporting|sports?|dicks|modells|bikes?|cycles?|bicycl\w*|ski|golf|skate\w*|lids|rei|running'),('z',r'toys?|games?|hobby|hobbies|dollar\w*|five below|crafts?|michaels')]]
# where the record already says it, only these words may change it
FREE={'r':'yixcb','x':'yic','c':'yi','d':'yixcpqabgn','a':'gqdpc','s':'gtjAC','t':'Bj','A':'gu','z':'me','m':'','e':'g','h':'gDfuw','n':'Cl','w':'','f':'','B':'m','b':'xc','l':'','k':'','v':'','u':'h','E':'','p':'','o':None,'q':''}
BIG=re.compile(r'^(walmart|target|costco|bjs|sams club|aldi|lidl|acme|shoprite)\b(?!.*(pharmacy|optical|vision|photo|glasses|tire|auto))')
def kind(cat,name):
 if BIG.search(flat(name)):return 'a'
 k=CAT.get(cat,'o');f=flat(name);free=FREE[k]
 for w,r in WORDS:
  if (free is None or w in free) and r.search(f):
   if w=='g' and re.search(r'glue|nail|top gun|shooters? (bar|billiard)|movie|photo',f):continue
   return w
 return k
def main(work):
 data=json.loads(zlib.decompress((root/'map/shops.bin').read_bytes(),-15));names=data['names'];at=data['at'];by=defaultdict(list)
 for r in pq.read_table(work/'places.parquet',columns=['basic_category','names','brand','geometry']).to_pylist():
  raw=(r['names'] or {}).get('primary') or ''
  if not raw:continue
  p=sh.from_wkb(r['geometry']);by[round((p.x+75.1636)*EAST),round((39.9524-p.y)*NORTH)].append((flat(raw),r['basic_category']))
 out={};count=Counter();lost=0;guns=[]
 for fid,q in at.items():
  s=''
  for i in range(0,len(q),3):
   n=names[q[i]];f=flat(n);c=None
   for raw,cat in by.get((q[i+1],q[i+2]),[]):
    if raw.startswith(f[:6]) or f in raw:c=cat;break
   else:lost+=1
   k=kind(c,n);s+=k;count[k]+=1
   if k=='g':guns.append((n,c,q[i+1],q[i+2],fid))
  out[fid]=s
 data['kinds']=out;t=json.dumps(data,ensure_ascii=False,separators=(',',':')).encode();c=zlib.compressobj(9,zlib.DEFLATED,-15,9);b=c.compress(t)+c.flush()
 (root/'map/shops.bin').write_bytes(b);print(len(b),'bytes; not on record',lost,'|',count.most_common());print(*guns,sep='\n')
 return out,at,names
if __name__=='__main__':
 out,at,names=main(Path(sys.argv[1]))
 import random;R=random.Random(3);show=defaultdict(list)
 for fid,s in out.items():
  for i,k in enumerate(s):show[k].append(names[at[fid][i*3]])
 for k,l in show.items():print(k,len(l),R.sample(l,min(11,len(l))))
