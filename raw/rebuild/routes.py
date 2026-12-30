"""Render optional transparent transport layers at the atlas projection."""
from pathlib import Path
import json,zlib,math
from collections import Counter,defaultdict
from PIL import Image,ImageDraw
root=Path(__file__).resolve().parents[2]/'map'
src=root/'transit'
images={k:Image.new('RGBA',(2048,2240)) for k in ['cycling','elevated','railways']}
draw={k:ImageDraw.Draw(v) for k,v in images.items()}
def trace(layer,pts,color,width):
 draw[layer].line([((p[0]+10752)/14,(p[-1]+21120)/14) for p in pts],color,width)
ids=set();count=Counter();edges=defaultdict(set)
for name in json.load(open(src/'index.json')):
 data=json.loads(zlib.decompress((src/(name+'.bin')).read_bytes(),-15))
 for t in data.values():
  for kind,width,path,fid,*more in t['bike']:
   ids.add(fid)
   if kind in ['Sharrow','Bus/Bike Lane','Advisory Bike Lane']:continue
   trace('cycling',path,'#f2f898' if 'Separated' in kind else '#54efbc',4 if 'Separated' in kind else 3)
  for tag in ['track','way']:
   for a,b,w,bridge,s,mode,*rest in t[tag]:
    d=math.hypot(b[0]-a[0],b[2]-a[2]);assert d>0 and all(math.isfinite(q)for q in a+b)
    count[tag]+=1
    if abs(a[1]-b[1])>d*(.048 if tag=='track' else .085)+.012:count[tag+' steep']+=1
    for p in [a,b]:edges[(tag,p[0],p[2])].add(p[1])
    if tag=='track':trace('railways',[a,b],'#f2aafa',3)
    elif bridge:trace('elevated',[a,b],'#ff9459',5)
net=json.loads(zlib.decompress((root/'network.bin').read_bytes(),-15))
for row in net['street']:
 if row[0]==13644:trace('elevated',row[-1],'#ff9459',5)
for a,b,pts in json.loads(zlib.decompress((root/'station.bin').read_bytes(),-15)):
 trace('railways',pts,'#f2aafa',3)
for k,img in images.items():img.save(root/(k+'.png'))
print(count,'bike IDs',len(ids),'coincident XY with height diff > 0.4m',Counter(k[0] for k,v in edges.items() if max(v)-min(v)>.4))
