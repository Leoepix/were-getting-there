# Highways: what is left to do

Written 2026-12-30 for whoever picks this up next. Work on the highways is paused. Nothing below is fixed unless it says so. The owner plays in Safari; everything here was looked at in Chromium only.

Coordinates are game metres: x east, z south, height y, City Hall near the origin. `?cam=x,y,z,yaw,pitch` opens a view. Read [highway-phase.md](highway-phase.md) and [suburbs.md](suburbs.md) first.

The owner's report after playing the build with the suburbs: "theres tons of clipping between highway segments, terrain elevation issues, highway elevation issues, at interchanges some of the roads clip with the ground, lacks proper lane changes, etc."

## Order and permission
1. City spots with a known cause (below). Small.
2. The other city spots from the scan.
3. Suburban highways. **On hold until the owner says so.** This is where most of the reported trouble is.

Push to `dox-branch-map-rebuild` only. Not `main`, no pull requests, no force pushes.

## 1. City spots with a known cause

| Place | What is wrong | Cause |
| --- | --- | --- |
| E Cheltenham Ave at Rowland Ave, (4327, -10618), and on to (4377, -10540) | Ribbon ends in the air over a pit 4 to 8 m deep, broken centre lines, loose parapets | `under.py` dug it by mistake. Cheltenham, Rowland and Crescentville all meet at one level here; nothing passes below |
| City Ave at I-76 by the Falls bridges, (-3770, -6443); pit spans about x -3960 to -3660, z -6540 to -6260 | Cliffs and pillars of earth 15 to 20 m high, decks that end in the air | The same mistake, made worse by three levels in a chain. The survey shows the ramps and City Ave lying on the hillside; only I-76 and a ramp near (-3727, -6436) are bridges |
| Walt Whitman Bridge at the city limit, (2900, 5230), x 2832 to 2944, z 5200 to 5256 | A water-coloured cliff 50 m high under the bridge | The air survey stored the bridge deck (y 52.5) as ground. `under.py` clears that under city deck pieces but not under pieces marked `span`, which start at x 2896 |

**Fix that was started.** A small script, run after `under.py` and before `bridges.py`, that works in one box per place and edits `map/under/U_V.bin`:
- Put every 4 m grid point in the box back to the survey height, which means dropping its entry from `h`.
- Where a point lies within 6 m of a deck or `span` ribbon and the survey height is within 2 m of that deck, the survey saw the deck, not the land. Fill those points in from their neighbours (solve for a smooth surface with the points around them fixed). Leave out the last 9 m where a deck joins a road: that is the real bank.
- Where a `road` or `fill` ribbon runs lower than the point, cap the point 8 cm below the ribbon.
- Remove the ribbon pieces from `open` that stand less than 2.5 m above the restored ground, so they are embankments again.
- Then run `python3 raw/rebuild/bridges.py`, which drops their `ride` records.

Boxes used, [x0, z0, x1, z1]: (4280, -10644, 4440, -10500), (-3964, -6560, -3660, -6250), (2820, 5180, 2944, 5272).

A first run gave sensible heights by the numbers: 50 and 203 embankment pieces closed, 295 points under the Walt Whitman Bridge replaced. It was **never looked at in the game** and is not pushed. It left ground 0.2 to 0.3 m above the road at five pieces near (-3710, -6434) and (-3732, -6424): the cap has to use the lowest road within 6 m, not only within 4.6 m. That run also changed `map/under/-5_0.bin`, which has nothing to do with these places; find out why before pushing.

**Look for more of the first kind.** The same false pits probably exist elsewhere. Sign: pieces listed in `open` whose ribbon is within 0.5 m of the *survey* height, where every street nearby shares a junction node with the road instead of crossing it. Better still, make `under.py` refuse them, but it needs survey downloads that are not in the repo.

## 2. Other city spots from the scan

`cd raw/rebuild && python3 clips.py OUT.json` (about 95 s; needs numpy, scipy, shapely). Run on 2026-12-30 before the changes above. Numbers are metres. It lists places; look at a picture before changing one.

- **Ground above the road** (92 places): (-6797, -9207) 3.86; (10986, -7881) 1.24; (-8970, -11491) 1.02; (6916, -5006) 0.72; (-2812, 1005) 0.68; (-2793, -5933) 0.65; (1718, 1491) 0.64; (1228, -598) 0.62; (-5975, -8418) 0.52; (2312, -12127) 0.49; (-8456, -10847) 0.47; (-1798, -1300) 0.46; (-1624, 102) 0.45; (-6125, 6643) 0.42
- **Overlapping pieces with too little room** (22): (-2515, 1036) 3.73; (-5192, 6692) 2.47; (101, -598) 1.77; (-5071, -8015) 1.74; (1094, -575) 1.45; (-2612, -2390) 1.43; (-3462, 7192) 1.2; (-1437, -449) 1.17; (-48, -651) 0.84; (-2488, 1018) 0.77; (-4005, -6615) 0.71; (-1807, -1285) 0.66; (-8277, 8441) 0.63; (-2580, -2364) 0.56; (-184, -629) 0.51; (-5462, -5366) 0.48; (-1608, -6602) 0.46; (1293, -7712) 0.46; (-1818, 365) 0.46; (-5167, 6676) 0.43; (-1473, -879) 0.38; (-1634, 76) 0.36. The number is the height between the two.
- **Too low over a street** (26), room found: (2279, -12139) 3.8; (-6118, 6668) 3.75; (10990, -7869) 3.19; (1087, -562) 3.05; (3722, -2307) 1.4; (-1769, -1300) 1.33; (-3809, -6367) 0.83; (3425, -2087) 0.79; (-8357, 8447) 0.77; (-1805, -1282) 0.74; (-177, -630) 0.68; (-3752, -6461) 0.67; (-1576, -6574) 0.59; (3451, -2315) 0.59; (-45, -655) 0.56; (-6043, 2623) 0.56; (2997, -11595) 0.56; (9158, -6860) 0.56; (-4277, -6069) 0.56; (-1885, -6409) 0.54; (-3824, -9059) 0.54; (2319, -7874) 0.51; (4808, -3026) 0.51; (-3723, -6482) 0.5; (1849, -5422) 0.5; (-1270, -6908) 0.5. Values under 1 m are mostly roads that meet, not crossings.
- **Steps in the road** (43; below 1 the number can also be a grade, 0.3 = 30%): (-2496, 1024) 1.56; (-5215, -7893) 1.28; (-5057, -8037) 0.71; (-3716, -6429) 0.49; (-1694, -3458) 0.31; (-2595, -7741) 0.31; (2685, -11418) 0.3; (-4392, -11512) 0.3; (-4449, -11522) 0.29; (12252, -10119) 0.29; (-4041, -6274) 0.28; (-3876, -3793) 0.28; (-394, -1005) 0.28; (-8159, -3631) 0.27
- **Ends in the air** (2): (-3795, -6382) 13.12; (-3822, -6484) 4.41. Both are at the City Ave place above.
- **Buildings in the road** (8), building height: (10738, -15727) 37.09; (1551, 2130) 20.52; (-7278, 8414) 16.41; (1066, -7172) 15.4; (767, 4733) 11.66; (2202, 5067) 2.03; (-2608, -6631) 1.67; (342, -864) 1.52. (-7278, 8414) is the real passage under the airport terminal; leave it.
- `dip` lists 468 places and most are right.

Reported earlier and still open:
- I-76 by Manayunk: hillside over a corner at (-6797, -9207), 1.3 m hump at (-5215, -7893).
- Bridges at (2279, -12139) stand 3.8 m over a street.
- Airport ramps near (-7515, 8480) and (-8278, 8440): steep banks where the city's ground meets the suburbs'.
- I-95 by the Ben Franklin Bridge, view `?cam=1939.57,18.34,-125.16,2.175,-0.295`: the owner wants support pillars beside the highway where the grass bank meets the dark gap.
- Uneven ground west of I-95, between the highway and the rowhouses, around 39.93821, -75.14313.
- Aramingo Ave at I-95 draws slower since the underpasses (6.3 to 10.3 ms a frame); cause not found.

## 3. Suburban highways (on hold)

### What is wrong
- **On the ground** (about 790 km, `main` records) highways are paint draped on an 8 m height grid. They follow every bump and tilt sideways on slopes.
- **Decks and raised approaches** (about 135 km with street bridges, `way` records) are straight from bank to bank with a kink where they meet the 6% approach, and stand on vertical concrete walls.
- **No edges.** They have no shared edges, so at a fork the ramp is drawn on top of the through lanes, and the width jumps where the lane count changes. Widths come from the map's lane counts: 4.6, 8.0, 11.5, 14.9, 18.4 and 21.8 m.
- **Opposite carriageways** closer than their width overlap.
- **Ramps** that run side by side at two heights cut through each other and through the ground.

Known bad places: I-95 south and the Walt Whitman ramps (lanes jump). Good test sites, with the most ramps: (5400, 9200), (-10200, -17400), (-15400, 9400), (-19800, -14600), (4200, 5400), (3800, 600), (-3400, -20200), (12600, 8600), (-13400, -12600), (15800, 1000), (-11800, 9000), (7000, 2200).

The city's highways don't have these faults because `grade.py` and `lay.py` treat them as one network. The suburbs should get the same.

### Approach that was started
A script that reads the finished pages in `map/suburb` back (no downloads needed) and writes an overlay to `map/highway`, leaving `map/suburb` alone:
1. **Read** each page in the order of `write()` in `raw/rebuild/suburb/pack.py`. Take a segment only from the page its middle lies in: `main` is stored with a 20 m margin in every page.
2. **One network.** Join ends within 0.16 m (paint is stored to 10 cm, decks to 1 cm), and split a line where a ramp ends within 0.45 m of it: simplifying dropped 147 of those points. Cut into pieces of at most 9 m. This gives about 121,000 pieces.
3. **Heights.** Solve one smooth profile for everything (sparse least squares, as in `fit()` of grade.py): curvature against closeness to the ground or the old deck height. Hold the ends that meet the city's ribbons and the ends on streets. Repeat about 14 times, adding pushes where needed: 5.6 m of room at each crossing without a shared node, 7.2 m over tracks, decks never lower than before, roads under rail bridges no higher than `dig` in `map/suburb/rails.bin`. Ribbons side by side that touch and are less than about 2 m apart in height are tied to one height; this is what stops ramps cutting through each other.
4. **Edges.** `lay()` from `raw/rebuild/lay.py` makes the tapers and forks. Pass the city's own edges as `fixed` where the two meet.
5. **Neighbours** that still overlap stop halfway, like `part()` in grade.py, for opposite directions too.
6. **Ground.** On the 4 m grid, set it 6 cm under roads out to 5.7 m past the edge (less leaves a terrain triangle through the road), cut it under decks, and ease back at 1:2 beside the road. Leave streets, buildings and tracks alone, and the city's side of the county line.
7. **Thin** straight, even runs to pieces of up to 42 m to keep the files small.

It ran as far as step 5 in 45 s: 639 crossings and 435 decks over tracks all had their room, and roads moved 3 cm from the ground on average (0.7 m for the worst 1%). 1,076 pieces were still steeper than 8% and need a look. Steps 6 and 7 never ran, and no picture of the result exists. It is not pushed. The method is worth keeping; the code is about 280 lines and can be written again from this list.

It stopped because `county()` in `common.py` needs a download. Use the outline in `map/suburb/index.json` (`line`, tenths of a metre) instead.

### Already in the game for it
`js/highway-land.js` loads `map/highway/U_V.bin` with each suburb page. A page with `own: 1` replaces all of `map/suburb`'s ribbons and highway paint there. A ribbon is `[mode, width, distance, kind, lines, x, y, z, X, Y, Z, 12 edge numbers]`, in cm except the distance in metres; kind 0 deck, 1 fill, 2 road. `h` is `[point, cm, ...]` on the 33 x 33 grid of a tile. Points on a tile's edge must be written to every tile that shares them. Only `17_-16.bin` (Knights Road) exists today, so this reader has not been tried with `own`.

Still to change in `js/highway-phase.js` for these ribbons:
- One-way `trunk` roads get a yellow centre line with an even number of lanes. Draw them with the `motorway` markings, as `paint()` does.
- Every `motorway` gets a concrete divider on its left. In the suburbs draw it only where the other direction is right beside it (`opposed()`).

## Done
- Knights Road over the Poquessing Creek (17485, -16036): bridge with railings and sidewalks, old road out of the creek bed. It is made by `raw/rebuild/suburb/byhand.py`; the creek's colours are in `byHand` in `js/ground-cover.js`. A script that writes `map/highway` must leave out the old bridge there and run byhand.py last.

## Checks to rerun
Serve with `python3 play.py` (port 8172).
- `python3 raw/rebuild/clips.py`: city ribbons. It knows nothing of the suburbs' `map/suburb`, and it reads the survey ground, **not** `map/under`, so it can't see pits or a fix to them.
- `node raw/rig/under.cjs 14` (underpasses; `ONLY='<street>'` for one), `node raw/rig/ramps.cjs 7` (ramps).
- `node raw/rig/suburb-check.cjs decks`, `walk` and `time`; `node raw/rig/crossings.cjs` for the city line.
- `SUBURB=1 node raw/rig/train-gap.cjs` (should print 0 places) if track changed; `node raw/rig/railclip.cjs` if ground or decks near track changed.
- Pictures: `node raw/rig/suburb-shots.cjs OUT name=x,z,height,heading,pitch`. Fog hides an interchange from above; fix `W.scene.fog.density` at about .0007 for these.

## Traps
- **Script order:** `grade.py`, `markings.py`, `under.py`, any fix to its pits, `bridges.py`. A new run of `under.py` brings the pits back.
- **`map/*.bin` files can't be merged by git.** Take one side whole or rerun the script.
- **Keep as they are:** the records in x -1700 to -1370, z -650 to 150 (I-76 by 30th Street, drawn by `js/station-roads.js`) and x 1290 to 1470, z -400 to -240 (Franklin Bridge plaza).
- **`js/suburb-rail.js` changes the ground after** `map/highway` does: it raises banks under track and lowers roads under rail bridges.
- **Rerunning `pack.py`** doesn't touch `map/highway`, but the overlay would then be out of date.
- **Ground next to station stairs is fixed.** Don't change it.
