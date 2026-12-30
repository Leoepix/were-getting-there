# Unfinished: N 5th St lot and B St bridge

Part of the [handover](handover.md). This code is **not** in the game. It applies to `9638c5f`.

Apply the script part from the repository root:

```sh
sed -n '/^```diff/,/^```$/p' docs/handover-n5th-bst.md | sed '1d;$d' | git apply
```

## N 5th St: finished, needs its last checks

- `LOT` in `js/cuts.js` levels the ground beside the PATCO cut, so the cut's own walls stand straight at the edge of a flat lot. The track is unchanged.
- The two white lines across the plaza are the City's N 5th St bike lane. The street passes under the plaza in a tunnel the game does not draw, so its lanes should not be painted on top. The change to `markings.py` leaves them out, but that script needs downloads. This does the same to the finished map page:

```python
import json,zlib
f='map/markings/1_-1.bin'
D=json.loads(zlib.decompress(open(f,'rb').read(),-15));t=D[str(10*4096-3)];out=[]
at=lambda z:round(1348.78+21.3*(z+253)/-134,2)
for e in t['bike']:
    if e[2]==[[1348.78,-253.0],[1370.08,-387.0]]:
        out+=[e[:2]+[[[1348.78,-253.0],[at(-292),-292.0]]]+e[3:],e[:2]+[[[at(-372),-372.0],[1370.08,-387.0]]]+e[3:]]
    else:out.append(e)
t['bike']=out;c=zlib.compressobj(9,zlib.DEFLATED,-15)
open(f,'wb').write(c.compress(json.dumps(D,separators=(',',':')).encode())+c.flush())
```

Checked in Chromium: the lot and the plaza can be walked, and the pictures looked right from the owner's view and from above. A clearance check at (1380, -293) found nothing new. PATCO at (1400, -325) was blocked before and still is.

## B St: about three quarters done

- `BANKED` shapes the ground under the deck into two even banks. The left bank, which the owner marked, is clean. Walking over the bridge works. No scheduled train uses this track, so `railclip.cjs` does not check it.
- **Left to do:** the street's own paving is drawn on the ground from the City's curb outline, so it hangs down the right bank under the deck. Shards of it still show through the new concrete around x 3150 to 3158, z -4397 to -4388.
- **Suggested fix:** leave that paving out under the deck. `road.steep` in `js/blocks-rebuild.js` already drops paving wherever `StationRoads.above(x,z)` is true. Add the same kind of test for the `BANKED` rectangles. The concrete may then be unnecessary.
- The owner's original camera height, 19.24 m, is now inside the deck. Use 17.2 m for the after picture.

Then look from `?cam=3153.63,17.2,-4384.39,1.0,-0.12`, `?cam=3146,16.5,-4392,-1.9,0.02` and `?cam=3165,28,-4365,0.8,-0.5` and walk over the bridge.

## The code

```diff
diff --git a/js/cuts.js b/js/cuts.js
index 6f3eb25..28ea5bc 100644
--- a/js/cuts.js
+++ b/js/cuts.js
@@ -25,6 +25,14 @@ const Cuts=(()=>{
  // Silverliners laid up in Powelton yard: track by its x at z -690, first and last car.
  const PARKED=[[-1545,-742,3],[-1535,-712,4],[-1524,-748,3],[-1505,-738,4],[-1496,-694,3]];
  const wall='#a5a299',cap='#c3bfb3',dark='#17181b';
+ /* Beside PATCO's cut at N 5th Street the height grid dips with the trench, and
+    the parking lot slid into it. Between the two rows [from,to] the land runs
+    straight, so the cut's own walls stand at the edge of a level lot. */
+ const LOT=[[1356,1392,-300,-288],[1396,1400,-296,-284]];
+ /* Ground under a street bridge as two even banks: [x,z on the track, the way
+    across it (ux,uz), the track's floor, the street's level, where each bank
+    starts and tops out across, the deck's middle along and how far it reaches]. */
+ const BANKED=[[3145,-4393,.76,-.65,12.95,19.4,[-22,-13],[5,10.5],2.8,11,20]];
  const corner=(a,b)=>{const x=(a[0]+b[0])/2,z=(a[1]+b[1])/2;return x>CORNER[0]&&x<CORNER[2]&&z>CORNER[1]&&z<CORNER[3]};
  function grade(t,D){
   if(t.i>=-14&&t.i<=-13&&t.j>=-4&&t.j<=-3){
@@ -35,6 +43,19 @@ const Cuts=(()=>{
     if(D.h[w*33+u]-D.h[v*33+u]>100)D.h[v*33+u]=D.h[w*33+u]
    }
   }
+  if(t.i===10&&t.j===-3)for(const [x0,x1,z0,z1] of LOT)for(let x=x0;x<=x1;x+=4){
+   const u=x/4-320,v0=z0/4+96,v1=z1/4+96;
+   for(let v=v0+1;v<v1;v++)D.h[v*33+u]=Math.round(lerp(D.h[v0*33+u],D.h[v1*33+u],(v-v0)/(v1-v0)))
+  }
+  for(const [x0,z0,ux,uz,lo,hi,w,e,mid,full,none] of BANKED){
+   if(Math.abs(t.i*128+64-x0)>150||Math.abs(t.j*128+64-z0)>150)continue;
+   for(let v=0;v<33;v++)for(let u=0;u<33;u++){
+    const x=t.i*128+u*4-x0,z=t.j*128+v*4-z0,d=x*ux+z*uz,a=Math.abs(-x*uz+z*ux-mid);
+    if(d<w[0]||d>e[1]||a>none)continue;
+    const y=d<w[1]?lerp(hi,lo,(d-w[0])/(w[1]-w[0])):d>e[0]?lerp(lo,hi,(d-e[0])/(e[1]-e[0])):lo,k=v*33+u;
+    D.h[k]=Math.round(lerp(y*100,D.h[k],clamp((a-full)/(none-full))))
+   }
+  }
   for(const [x0,z0,x1,z1,y] of FLAT){
    const X=t.i*128,Z=t.j*128;
    if(x1<X||x0>X+128||z1<Z||z0>Z+128)continue;
@@ -140,6 +161,13 @@ const Cuts=(()=>{
    lay(.07,ROAD,[-1667.6,-408],[-1665.9,-411],[-1663.9,-411],[-1663.9,-407.9]);
    lay(.07,ROAD,[-1665.9,-411],[-1663.9,-415.3],[-1663.9,-411],[-1663.9,-411])
   }
+  // Concrete slope paving on the banks under the deck, where the street's own paving would hang down.
+  for(const [x0,z0,ux,uz,,,w,e,mid] of BANKED){
+   if(Math.floor(x0/128)!==t.i||Math.floor(z0/128)!==t.j)continue;
+   const lay=(d,a)=>{const x=x0+ux*d-uz*a,z=z0+uz*d+ux*a;return [x,Rebuild.sample(x,z)+.09,z]};
+   for(const [d0,d1] of [[w[0]+.5,w[1]-.5],[e[0]-1,e[1]]])for(let d=d0;d<d1-.01;d++)for(let a=mid-9.5;a<mid+9.4;a++)
+    g.quad(lay(d,a),lay(Math.min(d+1,d1),a),lay(Math.min(d+1,d1),a+1),lay(d,a+1),(Math.round(a-mid+9.5)%5&&(d-d0)%4)?'#a39e93':'#968f84')
+  }
   park(t);
   if(g.p.length){const m=g.mesh();m.name='Retaining walls';t.group.add(m)}
  }
diff --git a/raw/rebuild/markings.py b/raw/rebuild/markings.py
index 5482f43..29399c6 100644
--- a/raw/rebuild/markings.py
+++ b/raw/rebuild/markings.py
@@ -297,6 +297,14 @@ def clip(P,pad,rec,name):
    if part.geom_type=='LineString' and part.length>.05:
     c=sh.get_coordinates(part);out[k][name].append(rec(rd(c),round(line.project(sh.Point(c[0])),2)))
 for kind,_,p in lines:clip(p,3,lambda c,s:[kind,s,c],'line')
+# N 5th Street passes under the Ben Franklin Bridge plaza in a tunnel the map does not draw:
+# its lanes are not painted across the plaza on top.
+PLAZA=sh.box(1335,-372,1385,-292)
+for l in [l for l in lanes+links if sh.LineString(l['p']).intersects(PLAZA)]:
+ parts=[dict(l,p=sh.get_coordinates(g)) for g in sh.get_parts(sh.LineString(l['p'])-PLAZA) if g.length>1]
+ for L in (lanes,links):
+  for i,o in enumerate(L):
+   if o is l:L[i:i+1]=parts;break
 for l in lanes+links:clip(l['p'],3,lambda c,s:[l['kind'],l['w'],c,l['id'],l['side'],1,s]+([1] if l.get('link') else []),'bike')
 for r in isle:
  for k in tiles(r,8):out[k]['isle'].append(r)
```
