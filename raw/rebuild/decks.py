"""Lay out the edges of the interchange by the river (interchange.cjs).

    python decks.py          writes map/decks.bin"""
import json,subprocess
from graph import pack,root
from lay import lay
def roads():return json.loads(subprocess.run(['node',str(root/'raw/rebuild/interchange.cjs')],capture_output=True,check=True).stdout)
def main():
 R=roads();ids={};pos=[];edges=[];span={};fixed={}
 def node(k,p):
  if k not in ids:ids[k]=len(pos);pos.append((p[0],p[2]))
  return ids[k]
 for i,v,w in R:
  # Roads only meet at their ends. Elsewhere one passes over the other.
  n=[node((p[0],p[2]) if j in(0,len(v)-1) else (i,j),p) for j,p in enumerate(v)];span[i]=len(edges)
  for j in range(1,len(v)):edges.append((n[j-1],n[j],w[j-1],w[j]))
  for j in (0,len(v)-1):
   x,_,z=v[j];h=w[j]/2
   if x==-1096:fixed[n[j]]=(x,z-h),(x,z+h) # the mouth of the Vine Street cut
   if z==-650:fixed[n[j]]=(x-h,z),(x+h,z)  # the first section of StationRoads
 out=lay(pos,edges,fixed);data={}
 for i,v,w in R:
  k=span[i];r=[out[k][0]]+[out[k+j][1] for j in range(len(v)-1)]
  data[i]=[[round(c,3) for p in q for c in p] for q in r]
 pack(root/'map/decks.bin',data);return pos,edges,out
if __name__=='__main__':main()
