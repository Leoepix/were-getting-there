"""Railway bridges over streets that hand.py took down through a railway bank.
     python3 raw/rebuild/railover.py        (after railpack.py and railspan.py)
Reads "rail": [[x,z], [x,z], r] of the places in raw/rebuild/hand/*.json: every
track within r metres of that line, at least 3.5 m over the street, is a bridge
there. A track is cut where it enters and leaves; the first piece keeps its number,
the others go to the end of the list. Running it twice is fine."""
import json,math
from pathlib import Path
from patch import root,unpack,pack
from railspan import points
GROUND,BRIDGE,STREET=0,1,2
def code(P):
 out=[];last=(0,0,0)
 for p in P:
  q=tuple(round(v*100) for v in p);out+=[a-b for a,b in zip(q,last)];last=q
 return out
def main():
 L=[(*m['rail'],m['slope']) for f in sorted(Path(__file__).with_name('hand').glob('*.json')) for m in json.loads(f.read_text()) if 'rail' in m]
 f=root/'map/rails.bin';D=unpack(f);more=[];n=0
 def over(p):
  for a,b,r,S in L:
   dx,dz=b[0]-a[0],b[1]-a[1];t=((p[0]-a[0])*dx+(p[2]-a[1])*dz)/(dx*dx+dz*dz);c=min(1,max(0,t))
   S=S if isinstance(S[0][0],list) else [S]
   if math.hypot(a[0]+dx*c-p[0],a[1]+dz*c-p[2])<r and p[1]-max(s[k][2] for s in S for k in(0,1))>3.5:return True
  return False
 for t in D['tracks']:
  if t[1] not in(GROUND,STREET) or len(t)>3 and t[3]:continue
  P=points(t[2])
  if not any(math.hypot(p[0]-(a[0]+b[0])/2,p[2]-(a[1]+b[1])/2)<math.dist(a,b)/2+r+60 for p in P for a,b,r,_ in L):continue
  # points every 2 m at most, only to find where it changes
  Q=[]
  for a,b in zip(P,P[1:]):
   k=max(1,math.ceil(math.dist(a,b)/2));Q+=[(tuple(a[i]+(b[i]-a[i])*m/k for i in range(3)),m==0) for m in range(k)]
  Q.append((P[-1],True));O=[over(p) for p,_ in Q]
  if not any(O):continue
  runs=[];s=0
  for i in range(1,len(Q)+1):
   if i==len(Q) or O[i]!=O[s]:runs.append((O[s],[p for k,(p,own) in enumerate(Q[s:min(i+1,len(Q))],s) if own or k in(s,i)]));s=i
  runs=[(o,p) for o,p in runs if len(p)>1]
  for k,(o,p) in enumerate(runs):
   r=[t[0],BRIDGE if o else t[1],code(p)]
   if k:more.append(r)
   else:first=r
   if o:n+=1;print(t[0],'%.0f, %.0f to %.0f, %.0f'%(p[0][0],p[0][2],p[-1][0],p[-1][2]))
  t[:]=first
 print(n,'bridges')
 if n:D['tracks']+=more;f.write_bytes(pack(D))
if __name__=='__main__':main()
