# South Philadelphia Sports Complex for the 1:1 map

These are dormant assets. No map page, game script or loader references them. This guide targets `dox-branch-map-rebuild` at `94e186d0`. Check the named functions and survey IDs again after a map rebuild. See [SOURCES.md](SOURCES.md) for data credits. The architecture and seating are approximations. The furnished locker rooms and suites use original game layouts.

## Choose the assets

For streamed play use the three individual venues below. Select **one** arena variant before loading, with hockey as the default. Each file includes embedded textures, collision and floor data. Each unit is one metre. City axes are +X east, +Y up and +Z south. Set the individual root's position and rotation once, with unit scale.

| File | Local origin | City X, Y, Z | Yaw about Y | Owner tile (i, j) | Survey ID |
|---|---|---|---|---|---|
| `Citizens Bank Park.glb` | Home plate | −256.3, −1.68, 5199.5 | −10° | −3, 40 | 40704 |
| `Lincoln Financial Field.glb` | Midfield | −329.2, 4.42, 5726.9 | +8.7° | −3, 44 | 36680 |
| `Xfinity Mobile Arena - Hockey.glb` | Center ice | −712.7, 7.12, 5683.4 | −16° | −6, 44 | 80604 |
| `Xfinity Mobile Arena - Basketball.glb` | Midcourt | −712.7, 7.12, 5683.4 | −16° | −6, 44 | 80604 |

`South Philadelphia Sports Complex.glb` is an **alternative** assembled scene. For standalone display translate the scene to `[-546.1471, 4.55, 5482.906]` with zero additional rotation. Its children already have relative transforms. It includes the three venues with hockey, Stateside Live!, two solar arrays and a presentation ground. Never draw both sets of stadiums. For a full campus in the live city, omit the `Pattison Avenue` root and its flat ground and trees. Place each remaining top-level node independently by **replacing** its transform with the absolute metadata below. Keep the city's terrain and streets. If selecting basketball, replace the entire hockey node and its physics data.

## Load and place

1. The branch uses classic scripts and a global Three.js instance. There is no GLB loader wired into the map. Use a compatible loader, or convert these files in an offline asset step. Keep the root metadata, local transforms, vertex colors, normals, UVs, embedded PNGs, repeating sampler, mask cutoff on seat backs, double-sided faces and emissive signs. Preserve the named arena roof as a separate node. Resolve paths relative to the game root, including spaces. Check deployment includes the files if serving from `raw/`.
2. Read `nodes[i].extras.sports` on each **top-level model node** listed in `scenes[scene].nodes`. With Three.js GLTFLoader this is the imported child's `userData.sports`. The scene wrapper has no such field. Read it before any optimizer strips extras. Version 1 contains `id`, `origin` (absolute XYZ), `yaw` (radians), `walls` and `floors`. Venue nodes also have `starts`, `levels`, `frontZ`, `gateZ` and `rise`. The arena has `variant`. The two solar nodes share an ID, so key them by node name.
3. Use the same transform for mesh, wall centers and spawn points. For origin `[X,Y,Z]`, yaw `r`, `c=cos(r)` and `s=sin(r)`, local `[a,h,b]` maps to `[X+a*c+b*s, Y+h, Z+b*c-a*s]`. Invert with `a=(x-X)*c-(z-Z)*s`, `b=(x-X)*s+(z-Z)*c` and `h=y-Y`.
4. Load the required assets asynchronously during `Geography.load(name)` in `js/geography.js`, before publishing a page to `Survey.data.tiles`. Cache the pending load. Prepare all intersecting pages consistently across seams. If loading fails, leave the corresponding original buildings and ground intact. Keep `Rebuild.build` synchronous as a generator.
5. In `js/rebuild.js`, inside `function* build(t,k,D)`, mount the root on `t.group` before `Survey.build(t,g)` only for `(floor(X/128), floor(Z/128))`. Register its walls and walk grid at the same time. Several tiles can intersect the mesh. Only its owner creates it. The owner may differ from the survey record's tile.

## Replace the survey and grade the terrain

In `Geography.load`, operate on the decoded page after lower-level data is merged and before publication. Limit edits to campus tiles `−8 ≤ i ≤ 0`, `38 ≤ j ≤ 46`. Decode each numeric tile key as `i=round(key/4096)`, `j=key-i*4096`. Leave the baked files under `map/` alone.

- Filter **all** records in `D.b` whose fourth field `b[3]` matches a replacement. Use the table above only for loaded venues. At this revision the three venue IDs occur in tiles `−8152`, `−12244` and `−24532` respectively. A single venue can have many records.
- Only if including the extra buildings, replace Stateside Live! ID `83999`, Lot K array 1 IDs `397415, 397416, 397418, 425604, 425616, 425619, 9714, 9716` and array 2 IDs `392872, 397417, 425596, 425615, 9708, 9709, 9713, 397407`. Preserve all unrelated survey objects.
- Each surface tile has 33 × 33 heights in centimetres. For index `k` use `x=128*i+4*(k%33)`, `z=128*j+4*floor(k/33)`. Convert to local `a,b` and set `u=abs(a)`. In the following equations `S(lo,hi,v)` is cubic smoothstep, `t²(3−2t)` with `t=clamp((v-lo)/(hi-lo),0,1)`. `mix(p,q,t)=p+(q-p)*t`.

| ID | Target height in metres | Blend weight |
|---|---|---|
| `bank` | `Y + rise*mix(S(0,24,bowl), S(21,75,b), 1-S(6,15,u))` | `1-S(0,6,max(u-120,b-82,-b-151,u+b-110))` |
| `linc` | `Y` | `1-S(0,10,max(u-97,abs(b)-123,u+abs(b)-168))` |
| `arena` | `Y` | `1-S(0,10,max(u-59,abs(b)-78,u+abs(b)-112))` |

For the ballpark use `bowl=max(u-76,b-20,-b-130,u+b-58)` and the stored `rise=7.0104`. Write `D.h[k]=round(mix(D.h[k],100*target,weight))` once per page load, including shared edge samples. The base terrain carries the playing surface and tunnel. The terrain ramp keeps the sunken diamond reachable. In `js/city-trees.js` reject candidates where any loaded venue's weight exceeds 0.3 alongside the existing `bad(x,z,.4)` check. Keep transit, roads and lower terrain unchanged.

## Restore walkability from the embedded data

Each record uses **local metres**. The GLBs contain data only. The engine must register the surfaces and solids. Avoid treating a roof, counter, railing, seat cushion or the entire building footprint as a walkable floor.

- Each `walls` entry is `[a,b,halfWidth,halfDepth,localYaw,y0,y1]`. Transform the center to world XZ. Call `addCol(x,z,halfWidth,halfDepth,r+localYaw,'tower')`. Set the returned object's `y0=Y+y0` and `y1=Y+y1` and push it into `t.colO`. Half extents are already halved. The height interval keeps boxes on stacked levels separate.
- Each `floors` entry is `[ax,az,bx,bz,cx,cz,dx,dz,yAB,yCD]`. Form A and B at `yAB`, C and D at `yCD`. Split along AC into ABC and ACD. Skip triangles with absolute XZ determinant below `1e-8`. Insert each triangle into every 4 m cell intersecting its local XZ bounding box, using floor division on both axes, including negative coordinates. Keep all overlapping floors.
- At world `(x,z)` with current foot height `y`, transform the query to local coordinates. In that cell, use barycentric containment in XZ with tolerance `1e-5`. Interpolate triangle height and return the **highest** candidate at or below `y-Y+0.455`, adding Y back to the result. Return `null` if none qualify. A zero height is valid. Search all active venue owners near the point, including when the player is on a neighboring tile.
- In `js/rebuild.js`, consult this lookup immediately before `Rails.floor` in **both** `deckAt(x,z,h)` and the surface branch of `ground(x,z,y,level,far)`. Keep the `below ? low` branch first. This covers ordinary movement and the `footing` path for jumps and landing. Leave the existing 0.32 m player radius, 0.46 m deck step limit and movement subdivisions intact.
- In `remove(t)` unregister the owner's floor grid even for an aborted build. Existing `t.colO.forEach(rmCol)` removes the walls. Use `disposeTree(t.group)` with the ownership flags in `js/util.js`. If retaining a cached template, mark shared geometry and dispose shared materials, maps and decoded images only when the cache is released. Re-entry must create just one active set.

## Verify before enabling

The independent prototype reproduced the same walk grid from the exported metadata. The following counts are per venue, including in the combined file where applicable.

| Venue | Floor quads | Wall boxes | Tested aisle paths |
|---|---:|---:|---:|
| Ballpark | 2,167 | 2,252 | 135 |
| Football | 2,067 | 3,004 | 151 |
| Hockey | 3,089 | 1,847 | 201 |
| Basketball | 3,103 | 2,276 | 201 plus 10 courtside |

1. For a test start, select `event`, `stairs`, `locker`, `main`, `concourse`, `seats`, `suite` or `upper` from the node's `starts` object. Each value is `[a,h,b,localYaw,pitch]`. Convert the position as above, add the venue yaw and use `Rebuild.start(-1,[name,x,z,0,r+localYaw,y,pitch])`. Wait for tile residency. Check that `ground` returns the expected height and `collide` leaves a 0.32 m radius free at foot height plus 0.5 m.
2. Use `Rebuild.move` in substeps of at most 0.23 m. Start outside each gate at local X 2.2, Z `gateZ+sign(gateZ)*2`. Walk to the field and back. At the signed depth of the stairs start, cross the tunnel to the locker room. Walk between the benches and return.
3. Climb both flights between each landing. Compare local foot heights against `levels` in event, main, club, upper order. Walk the concourses, descend and ascend the yellow stair aisles, and enter suite 201 through the rear club corridor. Verify seats and rails block sideways movement. Jump on a landing under another deck to check that the player stays on the correct floor.
4. At the ballpark check both foul-line corners, the outfield promenade and the pavilion stair from local XZ `[10,-144]` to `[51,-148]` at local height 27.9 m. The club and upper infield walks end at the corners. In basketball mode check both courtside banks at local Z `0, ±7.56, ±15.12`, from absolute X 8.7 to 14.8 m.
5. Leave the campus until all owners unload, then return twice. Inspect the scene, floor lookup and collider counts for duplicates. Check the console and network for errors and confirm a failed asset load preserves the original city. Run this against the future integration before shipping. No test starts or routes are enabled by this asset commit.

### Repeatable gate and stair checks

Use local pairs `[a,d]` with `b=d*sign(gateZ)` in this table and the paths below. D locates the stair tower. B, C and T give the back edge of each seating tier at the gate. These are route waypoints, separate from the absolute placement table.

| ID | D | B | C | T |
|---|---:|---:|---:|---:|
| `bank` | 81 | 42 | 52.92 | 64.4 |
| `linc` | 116 | 94 | 98 | 104 |
| `arena` | 72 | 48 | 51 | 61 |

- From `[2.2,abs(gateZ)+2]` follow the entrance to `[2.2,D-2.5]`. For the locker room continue to `[-6,D-2.5]`, `[-6,D-5.7]` and `[-18,D-5.7]`, then reverse.
- From the same entrance turn toward `[6.25,D-2.5]`. For each level follow `[6.25,D-1.75]`, `[21,D-1.75]`, `[21,D-5.25]` and `[6.25,D-5.25]`. Continue to `[6.25,B+2]` on main, `[6.25,C+8]` on club or `[6.25,T+2]` on upper. Return to the stair landing before the next pair of flights.
- On club, follow the promenade to `[-8,C+8]` and continue into the suite to `[-8,C+1.83]`. Reverse the entire route to street level. Compare lateral displacement as well as success from `move` because contact resolution can slide the player off course.
