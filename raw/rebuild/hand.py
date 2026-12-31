"""Street spots put right by hand, after a height scan (raw/rig/heights.cjs).
     python3 raw/rebuild/hand.py [NAME ...]
Reads raw/rebuild/hand/NAME.json, each a list of places:
 {"at": "Broad St over Roosevelt", "why": "...",
  "ground": [[x, z, y], ...],         height of points of the 4 m grid (metres)
  "slope":  [[x,z,y], [x,z,y], half], every grid point within half of the line gets the line's height; may be a list of such
  "drop":   [[x, z, mode], ...],      road pieces whose middle is within 1 m of x, z are removed
  "add":    [record, ...],            new road pieces, as map/transit stores them
  "set":    [[x, z, mode, {"y0":..,"y1":..,"tag":..,"lines":..}], ...],
  "ride":   [[x, z, {"2":y, "5":y}], ...]}   street decks of map/under by middle, fields by number
  "undig":  [[x,z], ...],             grid points map/highway lowered that keep the survey's height
  "past":   [[[x,y,z], [x,y,z]], ...]}   a bridge of map/highway (past the city line) by its middle: its new ends
Runs after bridgefix.py, before lanes.py. Running it twice is fine."""
import json,math,sys
from pathlib import Path
from patch import root,unpack,pack,pairs
R=lambda v:round(float(v),2)
page=lambda i,j:f'{i>>3}_{j>>3}'
def main(names):
 land={};B={};dirty=set();here=Path(__file__).with_suffix('')
 def book(at,i,j,make=True):
  p=at,page(i,j)
  if p not in B:B[p]=unpack(root/f'map/{at}/{p[1]}.bin')
  if make:dirty.add(p);return B[p].setdefault(str(i*4096+j),{})
  return B[p].get(str(i*4096+j),{})
 def ground(gx,gz,y):
  for i in{gx>>5,(gx-1)>>5}:
   for j in{gz>>5,(gz-1)>>5}:
    q=page(i,j)
    if q not in land:land[q]=unpack(root/f'map/{q}.bin')
    if str(i*4096+j) not in land[q]:continue
    t=book('under',i,j);d=pairs(t.get('h',[]));d[gx-i*32+33*(gz-j*32)]=round(y*100)
    t['h']=[v for n in sorted(d) for v in(n,d[n])]
    if 'lift' in t:
     l=pairs(t['lift']);l.pop(gx-i*32+33*(gz-j*32),None);t['lift']=[v for n in sorted(l) for v in(n,l[n])]
 def ways(x,z,mode):
  i,j=math.floor(x/128),math.floor(z/128)
  for u in(i-1,i,i+1):
   for v in(j-1,j,j+1):
    t=book('transit',u,v,False)
    for r in t.get('way',[]):
     if r[5]==mode and math.hypot((r[0][0]+r[1][0])/2-x,(r[0][2]+r[1][2])/2-z)<1:yield u,v,t,r
 n=0
 for f in sorted(here.glob('*.json')):
  if names and f.stem not in names:continue
  for m in json.loads(f.read_text()):
   n+=1;S=m.get('slope',[])
   for a,b,half in(S if S and isinstance(S[0][0],list) else [S] if S else []):
    dx,dz=b[0]-a[0],b[1]-a[1];L=dx*dx+dz*dz
    for gx in range(math.floor((min(a[0],b[0])-half)/4),math.ceil((max(a[0],b[0])+half)/4)+1):
     for gz in range(math.floor((min(a[1],b[1])-half)/4),math.ceil((max(a[1],b[1])+half)/4)+1):
      q=((gx*4-a[0])*dx+(gz*4-a[1])*dz)/L
      if 0<=q<=1 and math.hypot(a[0]+dx*q-gx*4,a[1]+dz*q-gz*4)<=half:ground(gx,gz,a[2]+(b[2]-a[2])*q)
   for x,z,y in m.get('ground',[]):ground(round(x/4),round(z/4),y)
   for x,z in m.get('undig',[]):
    gx,gz=round(x/4),round(z/4)
    for i in{gx>>5,(gx-1)>>5}:
     for j in{gz>>5,(gz-1)>>5}:
      f=root/f'map/highway/{page(i,j)}.bin';D=unpack(f);t=D.get('tiles',{}).get(str(i*4096+j),{});h=pairs(t.get('h',[]))
      if h.pop(gx-i*32+33*(gz-j*32),None) is not None:t['h']=[v for k in h for v in(k,h[k])];f.write_bytes(pack(D))
   for a,b in m.get('past',[]):
    x,z=(a[0]+b[0])/2,(a[2]+b[2])/2;i,j=math.floor(x/128),math.floor(z/128);f=root/f'map/highway/{page(i,j)}.bin';D=unpack(f);l=math.hypot(b[0]-a[0],b[2]-a[2])
    for r in D['tiles'][str(i*4096+j)].get('way',[]):
     if isinstance(r[0],list) or math.hypot((r[5]+r[8])/200-x,(r[7]+r[10])/200-z)>3:continue
     o=r[1]/2;e=[(b[2]-a[2])/l*o,(a[0]-b[0])/l*o];w=[*a,*b]
     for q in(a,b):w+=[q[0]+e[0],q[2]+e[1],q[0]-e[0],q[2]-e[1],q[0],q[2]]
     r[5:]=[round(v*100) for v in w]
    v=pack(D)
    if v!=f.read_bytes():f.write_bytes(v);print('changed',f.name)
   for x,z,mode in m.get('drop',[]):
    for u,v,t,r in list(ways(x,z,mode)):t['way'].remove(r);dirty.add(('transit',page(u,v)))
   for r in m.get('add',[]):
    x,z=(r[0][0]+r[1][0])/2,(r[0][2]+r[1][2])/2;t=book('transit',math.floor(x/128),math.floor(z/128)).setdefault('way',[])
    if not any(q[0]==r[0] and q[1]==r[1] for q in t):t.append(r)
   for x,z,mode,c in m.get('set',[]):
    for u,v,t,r in list(ways(x,z,mode)):
     if 'y0' in c:r[0][1]=R(c['y0'])
     if 'y1' in c:r[1][1]=R(c['y1'])
     if 'tag' in c:r[7]=c['tag']
     if 'lines' in c and len(r)>9:r[9]=c['lines']
     dirty.add(('transit',page(u,v)))
   for x,z,c in m.get('ride',[]):
    i,j=math.floor(x/128),math.floor(z/128)
    for u in(i-1,i,i+1):
     for v in(j-1,j,j+1):
      for r in book('under',u,v,False).get('ride',[]):
       if math.hypot((r[0]+r[3])/2-x,(r[1]+r[4])/2-z)<1:
        for k,y in c.items():r[int(k)]=y
        dirty.add(('under',page(u,v)))
 for at,q in dirty:(root/f'map/{at}/{q}.bin').write_bytes(pack({k:v for k,v in B[at,q].items() if v}))
 for at in{at for at,_ in dirty}: # the game only asks for pages this list names
  f=root/f'map/{at}/index.json';I=json.loads(f.read_text());new=sorted({q for a,q in dirty if a==at}-set(I))
  if new:f.write_text(json.dumps(I+new))
 print(n,'places,',len(dirty),'files')
if __name__=='__main__':main(sys.argv[1:])
