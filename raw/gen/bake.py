import json, numpy as np, pyarrow.parquet as pq, shapely, re, time, collections
from scipy.spatial import cKDTree
t0=time.time(); D=json.load(open('/root/work/out/lots.txt')); O=D['o']; N=len(O)
X=np.array([[o[2],o[3],o[4]/2,o[5]/2,o[6]] for o in O]); kind=[o[7] for o in O]
KX=111320*np.cos(39.9524*np.pi/180)*.3; KZ=110990*.3
def xz(lon,lat): return np.stack([(lon+75.1636)*KX,-(lat-39.9524)*KZ],1)
b=pq.read_table('/root/work/buildings.parquet',columns=['geometry','height','num_floors','class','subtype'])
g=shapely.from_wkb(b['geometry'].to_numpy(zero_copy_only=False)); c=shapely.centroid(g); A=shapely.area(g)*111320*np.cos(.6973)*110990
P=xz(shapely.get_x(c),shapely.get_y(c)); H=np.array([h if h else 0 for h in b['height'].to_pylist()],float); FL=b['num_floors'].to_pylist(); H=np.where(H>0,H,[ (f or 0)*3.2 for f in FL]); cl=b['class'].to_pylist(); st=b['subtype'].to_pylist()
ok=(A>32); idx=np.where(ok)[0]; T=cKDTree(P[idx]); print('buildings',len(idx),time.time()-t0)
dist,nn=T.query(X[:,:2],k=6); rad=np.sqrt(A[idx][nn])*.3*.5   # footprint radius in world units
eff=np.maximum(0,dist-rad)
empty=eff.min(1)>9.5      # nothing real within ~32 m
lev=np.zeros(N,int); typ=np.zeros(N,int); hh=np.zeros(N)
IND={'industrial','warehouse','factory','manufacture','hangar'}; CH={'church','cathedral','chapel','synagogue','mosque','temple'}
near=eff<7
for i in range(N):
    j=[idx[nn[i,q]] for q in range(6) if near[i,q] and H[idx[nn[i,q]]]>2]
    h=float(np.median([H[q] for q in j[:4]])) if j else 0
    if kind[i]=='big' and j: h=max(H[q] for q in j[:3])
    hh[i]=h
    e=idx[nn[i,int(eff[i].argmin())]]
    if cl[e] in CH and eff[i].min()<1.5 and A[e]>150: typ[i]=1
    elif cl[e] in IND: typ[i]=2
print('heights',np.percentile(hh[hh>0],[5,25,50,75,95]),'none',(hh==0).mean(),'empty',empty.mean(),'types',collections.Counter(typ.tolist()))
for i in range(N):
    h=hh[i] or 8.5
    if kind[i]=='row': lev[i]=int(np.clip(round((h-.4)/3.1),1,6)) if hh[i] else 0
    elif kind[i]=='big': g2=h if h<24 else 24+(h-24)*.25; lev[i]=int(np.clip(round((g2-4)/1.5),1,29)) if hh[i] else 0
    else: lev[i]=int(np.clip(round((h-4.6)/1.5),1,6)) if hh[i] else 0
# --- collisions between lots: greedy by street importance
rc=np.array([o[9] for o in O]); pr=np.lexsort((-(X[:,2]*X[:,3]),[0 if o[8]>=0 else 1 for o in O],rc))
cs=np.cos(X[:,4]); sn=np.sin(X[:,4]); grid={}; G=14; keep=np.zeros(N,bool)
def cells(x,z,e):
    for i in range(int((x-e)//G),int((x+e)//G)+1):
        for j in range(int((z-e)//G),int((z+e)//G)+1): yield i,j
def ov(a,b):
    dx=b[0]-a[0]; dz=b[1]-a[1]; m=9e9
    for o,q in ((a,b),(b,a)):
        for ux,uz,h in ((o[4],-o[5],o[2]),(o[5],o[4],o[3])):
            r=h+abs(q[4]*ux-q[5]*uz)*q[2]+abs(q[5]*ux+q[4]*uz)*q[3]; m=min(m,r-abs(dx*ux+dz*uz))
            if m<=0: return 0
    return m
for x,z,w,d,cc,ss,tag in D['base']:
    q=(x,z,w,d,cc,ss)
    if tag in ('jam','share'): continue
    for k in cells(x,z,np.hypot(w,d)): grid.setdefault(k,[]).append(q)
dropped=0
for i in pr:
    if empty[i]: continue
    q=(X[i,0],X[i,1],X[i,2],X[i,3],cs[i],sn[i]); bad=False; K=list(cells(q[0],q[1],np.hypot(q[2],q[3])))
    for k in K:
        for o in grid.get(k,()):
            if ov(q,o)>.22: bad=True; break
        if bad: break
    if bad: dropped+=1; continue
    keep[i]=True
    for k in K: grid.setdefault(k,[]).append(q)
print('kept',keep.sum(),'collided',dropped,'open',empty.sum(),time.time()-t0)
AL='0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz!#$%&()*+,-./:;<=>?@[]^_{|}~'
R={}
for i,o in enumerate(O):
    v=0 if not keep[i] else (typ[i]*29+lev[i] if lev[i] else None)
    ch=' ' if v is None else AL[v]; R.setdefault(o[0],{})[o[1]]=ch
S=[]
for r in range(len(D['roads'])):
    d=R.get(r,{}); S.append(''.join(d.get(k,' ') for k in range(max(d)+1)) if d else '')
# --- real business names on the streets where they really are
p=pq.read_table('/root/work/places.parquet').to_pylist(); GOOD={'restaurant','casual_eatery','food_and_beverage_store','bar','coffee_shop','convenience_store','fashion_and_apparel_store','pharmacy_and_drug_store','flowers_and_gifts_store','laundry_service','hardware_home_and_garden_store','electronics_store','bakery','personal_or_beauty_service','bookstore','art_gallery','theatre_venue','animal_or_pet_service','grocery_store','sandwich_shop','music_venue','bank_or_credit_union','gas_station','shopping','specialty_store','breakfast_and_brunch_restaurant','deli','smoothie_juice_bar','brewery','cafe','dessert_shop','barber','beauty_salon','tattoo_and_piercing'}
AB=[(' st',' street'),(' ave',' avenue'),(' blvd',' boulevard'),(' rd',' road'),(' ln',' lane'),(' dr',' drive'),(' pike',' pike'),(' hwy',' highway'),(' pkwy',' parkway'),(' pl',' place')]
def norm(s):
    s=re.sub(r"[.,#].*$",'',s.lower().replace('.','')).strip(); s=re.sub(r'^\d[\d\-]*\s*','',s)
    w=s.split(); w=[{'n':'north','s':'south','e':'east','w':'west','st':'street','ave':'avenue','av':'avenue','blvd':'boulevard','rd':'road','ln':'lane','dr':'drive','pl':'place','hwy':'highway','pkwy':'parkway'}.get(q,q) for q in w]
    for i,q in enumerate(w):
        if q in ('street','avenue','boulevard','road','lane','drive','place','highway','parkway','pike','way','walk'): w=w[:i+1]; break
    return ' '.join(w)
core=lambda s: re.sub(r'^(north|south|east|west) ','',s)
road=[norm(r) for r in D['roads']]; C=[]
BADW=re.compile(r"(llc|inc\.?$|dba|\bmd\b|dds|esq|attorney|insurance|notary|tax|atm|http|\bcorp|associates|clinic|medical|funeral|cannabis|vape|smoke|weed|escort|massage|gun|\bstd\b|rehab|loan|cash advance|hookah)",re.I)
for q in p:
    n=(q['names'] or {}).get('primary'); cat=q['basic_category']
    if not n or cat not in GOOD or (q['confidence'] or 0)<.62 or len(n)>24 or len(n)<3 or BADW.search(n) or not re.match(r"^[A-Za-z0-9 '’&.\-!éèñáíóúç+/]+$",n) or cat in ('personal_or_beauty_service','fashion_and_apparel_store','shopping','animal_or_pet_service','art_gallery','specialty_store','flowers_and_gifts_store') and not re.search(r'salon|barber|hair|nail|spa\b|beauty|cuts|braid|shop|store|shoe|wear|boutique|cloth|jewel|fashion|gift|flor|flower|pet|galler|vintage|thrift|outlet|market|sneaker|tailor|studio|&|fabric|book|record',n,re.I) or q.get('operating_status') in ('permanently_closed','temporarily_closed'): continue
    if cat in('food_and_beverage_store','shopping','specialty_store') and re.match(r"^[A-Z][a-z]+ [A-Z][a-z]+$",n.title()) and not re.search(r"shop|store|market|food|mart|deli|grocer|wine|spirit|beer|bever|candy|sweet|meat|fish|sea|produce|farm|philly|city|street|south|north|west|east|avenue|main|corner|spice|tea|coffee|cheese|bak|cafe|kitchen|water|ice|fruit|general|dollar|trading|supply|goods|works|house|center|company|express|depot|vintage|natural|organic|italian|asian|african|american|international|garden|books|toys|mini",n,re.I): continue
    if n.upper()=='YASMINE IBRAHIMAH': continue
    a=(q['addresses'] or [{}])[0].get('freeform') or ''
    C.append((n,norm(a),(q['bbox']['xmin']+q['bbox']['xmax'])/2,(q['bbox']['ymin']+q['bbox']['ymax'])/2,q['confidence'],cat))
Q=xz(np.array([c[2] for c in C]),np.array([c[3] for c in C])); TQ=cKDTree(Q); shops=[i for i,o in enumerate(O) if o[8]>=0 and keep[i]]; pairs=[]
W={'restaurant':0,'casual_eatery':0,'bar':0,'coffee_shop':0,'food_and_beverage_store':.5,'bakery':0,'personal_or_beauty_service':5,'bank_or_credit_union':3,'laundry_service':3}
for i in shops:
    r=road[O[i][0]]
    for j in TQ.query_ball_point(X[i,:2],17):
        same=C[j][1]==r; sc=core(C[j][1])==core(r) and core(r)!=''
        if not (same or sc): continue
        pairs.append((np.hypot(*(Q[j]-X[i,:2]))+W.get(C[j][5],2)-C[j][4]*4,i,j))
pairs.sort(); ui=set(); uj=set(); nm={}
for s,i,j in pairs:
    if i in ui or j in uj: continue
    ui.add(i); uj.add(j); nm[f"{O[i][0]}.{O[i][1]}"]=C[j][0].upper().replace("'",'’')
print('candidates',len(C),'shops',len(shops),'named',len(nm))
for rd in ('South 9th Street','Main Street','Lancaster Avenue','Frankford Avenue','Baltimore Avenue','South Street'): print(rd,[v for k,v in nm.items() if D['roads'][int(k.split('.')[0])]==rd][:14])
s='''/* blocks.js: what really stands on each building slot (heights, churches, works, open lots) and real shop names. Baked from Overture Maps 2026-12-16 (OpenStreetMap contributors, Microsoft, Overture places) */
'use strict';
const BLK = '''+json.dumps(S,separators=(',',':'))+';\nconst BLKN = '+json.dumps(nm,separators=(',',':'),ensure_ascii=False)+';\n'
open('/root/work/game/js/blocks.js','w').write(s); print(len(s),time.time()-t0)
