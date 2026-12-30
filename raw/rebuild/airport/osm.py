import json,math,collections
lat0,lon0=39.9524,-75.1636;EA=111320*math.cos(math.radians(lat0))
P=lambda la,lo:((lo-lon0)*EA,(lat0-la)*110990)
N={};W={};R={}
for i in range(1,7):
  for e in json.load(open(f'/tmp/air/m{i}.json'))['elements']:
    {'node':N,'way':W,'relation':R}[e['type']][e['id']]=e
def pts(w):return [P(N[n]['lat'],N[n]['lon']) for n in W[w]['nodes'] if n in N] if isinstance(w,int) else None
