"""base.pkl: every building outline in the map, and the water"""
import where
import json,pickle,zlib,shapely as sh,shapely.geometry as G
rt=where.ROOT+'/map/';rd=lambda n:json.loads(zlib.decompress(open(rt+n+'.bin','rb').read(),-15))
B={};wet=[];bk=set(json.load(open(rt+'banks/index.json')))
for p in json.load(open(rt+'index.json')):
  n='_'.join(map(str,p))
  for t in rd(n).values():
    for h,r,s,f in t['b']:B[f]=(h,sh.make_valid(G.Polygon(r[0],r[1:])))
  if n in bk:
    for v in rd('banks/'+n).values():
      w=v[2];wet+=[G.Polygon([(w[i],w[i+1]),(w[i+2],w[i+3]),(w[i+4],w[i+5])]) for i in range(0,len(w),6)]
pickle.dump((B,wet),open('base.pkl','wb'))
