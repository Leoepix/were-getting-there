"""River front areas from the OpenStreetMap API, cut down to industry in osm.json"""
import where
import os,urllib.request
AREAS=['-75.150,39.878,-75.124,39.892','-75.150,39.905,-75.128,39.925','-75.100,39.970,-75.070,39.985','-75.220,39.876,-75.150,39.895','-75.230,39.890,-75.195,39.910','-75.215,39.905,-75.180,39.930','-75.130,39.930,-75.110,39.955','-75.140,39.950,-75.110,39.975','-75.142,39.888,-75.128,39.905']
for n,a in enumerate(AREAS):
  if not os.path.exists(f'osm{n+1}.xml') and not (n==8 and os.path.exists('osmm.xml')):
    q=urllib.request.Request('https://api.openstreetmap.org/api/0.6/map?bbox='+a,headers={'User-Agent':'map-build'})
    open(f'osm{n+1}.xml','wb').write(urllib.request.urlopen(q,timeout=90).read())
import xml.etree.ElementTree as ET,glob,math,json
E=math.cos(math.radians(39.9524))*111320
N={};W={};out={}
for f in glob.glob('osm*.xml'):
  r=ET.parse(f).getroot()
  for n in r.iter('node'):N[n.get('id')]=((float(n.get('lon'))+75.1636)*E,(39.9524-float(n.get('lat')))*110990)
  for e in r:
    if e.tag not in('node','way','relation'):continue
    t={k.get('k'):k.get('v') for k in e.findall('tag')}
    if not t:continue
    if t.get('man_made') or t.get('historic')=='maritime' or t.get('industrial') or t.get('building') in('storage_tank','silo','industrial','parking','warehouse','hangar') or t.get('waterway')in('dock','boatyard') or t.get('landuse')in('industrial','port','harbour') or t.get('power')in('plant','generator') or t.get('seamark:type'):
      out[(e.tag,e.get('id'))]=(t,[x.get('ref') for x in e.findall('nd')] or ([e.get('id')] if e.tag=='node' else []))
res=[]
for (k,i),(t,nd) in out.items():
  p=[[round(c,2) for c in N[n]] for n in nd if n in N]
  if p:res.append([k[0]+i,t,p])
json.dump(res,open('osm.json','w'))
