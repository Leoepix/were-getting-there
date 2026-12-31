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

Cheltenham at Rowland, City Ave at I-76 and the Walt Whitman Bridge are done. What was wrong: `under.py` took any street that runs downhill, a highway's own centre line, or the land under a street's own bridge for something that passes below. It now refuses those (`sinks`, `itself`, `rides`), and treats a survey height near deck level over tidal water as the deck, not land.

**Do not take a whole new run of `under.py`.** It changes about 32,000 points and disturbs roads that were fine (Roosevelt at Broad flickers, the Betsy Ross Bridge gets earth back). Rebuild in a copy of the repository, then bring over one place at a time and look at it: `python3 raw/rebuild/patch.py REBUILT_ROOT x,z,r ...`.

All were looked at in game on December 30. Single points are put right by hand with `raw/rebuild/unpit.py` (outlines `PITS` and `LEVEL`).

**City Ave stops, done in code.** (-3801, -6371) and (-4003, -6251) were ledges of 0.45 to 0.7 m, not barriers (`HighwayPhase.level`). At (-3772, -6444) the bridge itself was missing (`missing.py`).

**Heights that were plain wrong.** `raw/rebuild/resurvey.py SCRATCH` lists roads that sag away from the height the survey saw at the same spot, and with `--write x,z,r` corrects them. Done: Girard at Belmont (Belmont now has its deck over the Main Line), I-676 from 5th to 7th, the I-95 ramp at Broad. Also done, with the New Jersey side: the Ben Franklin Bridge to Camden and I-76 across from Manayunk. Order: `resurvey.py`, then `camden.py`. Not done:
- I-95 by the airport, (-8536, 8440): 0.7 m, should be 11 m. Left to whoever builds the airport.

## 2. Other city spots from the scan

`cd raw/rebuild && python3 clips.py OUT.json` (about 95 s; needs numpy, scipy, shapely). Run on 2026-12-30 before the changes above. Numbers are metres. It lists places; look at a picture before changing one.

- **Ground above the road** (92 places): (-6797, -9207) 3.86; (10986, -7881) 1.24; (-8970, -11491) 1.02; (6916, -5006) 0.72; (-2812, 1005) 0.68; (-2793, -5933) 0.65; (1718, 1491) 0.64; (1228, -598) 0.62; (-5975, -8418) 0.52; (2312, -12127) 0.49; (-8456, -10847) 0.47; (-1798, -1300) 0.46; (-1624, 102) 0.45; (-6125, 6643) 0.42
- **Overlapping pieces with too little room** (22): (-2515, 1036) 3.73; (-5192, 6692) 2.47; (101, -598) 1.77; (-5071, -8015) 1.74; (1094, -575) 1.45; (-2612, -2390) 1.43; (-3462, 7192) 1.2; (-1437, -449) 1.17; (-48, -651) 0.84; (-2488, 1018) 0.77; (-4005, -6615) 0.71; (-1807, -1285) 0.66; (-8277, 8441) 0.63; (-2580, -2364) 0.56; (-184, -629) 0.51; (-5462, -5366) 0.48; (-1608, -6602) 0.46; (1293, -7712) 0.46; (-1818, 365) 0.46; (-5167, 6676) 0.43; (-1473, -879) 0.38; (-1634, 76) 0.36. The number is the height between the two.
- **Too low over a street** (26), room found: (-6118, 6668) 3.75; (10990, -7869) 3.19; (1087, -562) 3.05; (3722, -2307) 1.4; (-1769, -1300) 1.33; (-3809, -6367) 0.83; (3425, -2087) 0.79; (-8357, 8447) 0.77; (-1805, -1282) 0.74; (-177, -630) 0.68; (-3752, -6461) 0.67; (-1576, -6574) 0.59; (3451, -2315) 0.59; (-45, -655) 0.56; (-6043, 2623) 0.56; (2997, -11595) 0.56; (9158, -6860) 0.56; (-4277, -6069) 0.56; (-1885, -6409) 0.54; (-3824, -9059) 0.54; (2319, -7874) 0.51; (4808, -3026) 0.51; (-3723, -6482) 0.5; (1849, -5422) 0.5; (-1270, -6908) 0.5. Values under 1 m are mostly roads that meet, not crossings.
- **Steps in the road** (43; below 1 the number can also be a grade, 0.3 = 30%): (-2496, 1024) 1.56; (-5215, -7893) 1.28; (-5057, -8037) 0.71; (-3716, -6429) 0.49; (-1694, -3458) 0.31; (-2595, -7741) 0.31; (2685, -11418) 0.3; (-4392, -11512) 0.3; (-4449, -11522) 0.29; (12252, -10119) 0.29; (-4041, -6274) 0.28; (-3876, -3793) 0.28; (-394, -1005) 0.28; (-8159, -3631) 0.27
- **Ends in the air** (2): (-3795, -6382) 13.12; (-3822, -6484) 4.41. Both are at the City Ave place above.
- **Buildings in the road** (8), building height: (10738, -15727) 37.09; (1551, 2130) 20.52; (-7278, 8414) 16.41; (1066, -7172) 15.4; (767, 4733) 11.66; (2202, 5067) 2.03; (-2608, -6631) 1.67; (342, -864) 1.52. (-7278, 8414) is the real passage under the airport terminal; leave it.
- `dip` lists 468 places and most are right.

Reported earlier and still open:
- I-76 by Manayunk: hillside over a corner at (-6797, -9207).
- A thin curb-like line runs along the city limit in the middle of the Delaware, e.g. (2490, 60).
- Airport ramps near (-7515, 8480) and (-8278, 8440): steep banks where the city's ground meets the suburbs'.
- I-95 by the Ben Franklin Bridge, view `?cam=1939.57,18.34,-125.16,2.175,-0.295`: the owner wants support pillars beside the highway where the grass bank meets the dark gap.
- Uneven ground west of I-95, between the highway and the rowhouses, around 39.93821, -75.14313.
- Aramingo Ave at I-95 draws slower since the underpasses (6.3 to 10.3 ms a frame); cause not found.

## 3. Suburban highways (rebuilt December 31)

All of them, 640 pages, are one network now, like the city's. `python3 raw/rebuild/suburb/highways.py [SCRATCH]` reads `map/suburb` back and writes `map/highway` in about a minute, without downloads (it needs numpy, scipy and shapely). It never changes `map/suburb`.

How it works, in order:
1. **One network** (`network`): ends within 0.16 m are joined, a ramp that ends within 0.45 m of a line splits it, pieces are 9 m at most. The places put right by hand (`hand/`) are part of it and keep their heights.
2. **Heights** (`solve`): one smooth profile for everything. 5.6 m of room at each crossing, 7.2 m over tracks, 5.3 m over streets, roads side by side share one height, slopes have a limit per class. Two roads that meet within 75 m are never a storey apart.
3. **Edges**: `lay()` makes tapers and forks. `part` lets neighbours meet halfway. An edge keeps 2.3 m from a track at its height.
4. **Center barriers** (`medians`): only where the other direction is right beside it for 60 m or more.
5. **Street ends** (`approaches`): a street rises at 8% to a bridge end that moved up.
6. **Ground** (`grade`): just under the road to 5.7 m past the edge, then 1 in 2, and 1 in 1 past 12 m. Beside houses, tracks and streets only the flat strip is cut.
7. **Thin and write** (`write`): straight runs up to 42 m, 5.4 MB in all.

**To change a single place by hand:** `byhand.py`, `camden.py` and `river.py` write to `raw/rebuild/suburb/hand/`. Run highways.py after them. Also run it after `pack.py`.

Scan (`python3 raw/rebuild/suburb/clips.py`, add `plain` for the state before), number of pieces:

| | Before | Now |
| --- | --- | --- |
| Road under the ground | 128 | 5 |
| Roads through each other at two heights | 1,902 | 31 |
| Roads over each other at one height | 10,425 | 387 |
| Edge jumps sideways | 3,549 | 1 |
| Step in height | 867 | 0 |
| Too steep | 697 | 75 |
| Bump | 2,962 | 63 |

`bank` lists 2,853 pieces where the road stands above the land beside it. It was 2,846 before; most are raised roads and right.

Trains: all 906 places where a service passes over, under or beside these highways were scanned; none is blocked by a road (one tree at (-17068, 5455)). **Not tested in Safari**: everything ran in headless Chromium.

Still open:
- Ramps through each other near (5238, 8749), (5225, 8827), (5594, 8686) and (4891, 9668), the interchange with the least room.
- Steep: (-12168, -12820) 45% and (-8140, -3703) 35%, both a few metres long.
- A walker stops at the center barrier's end at (3252, -15565) and by the ramp at (4854, 9688). 0.36 m step at (-11883, 6765).
- Steep dark cut banks near (5226, 8880), where parking and houses stand close to the road.
- As the map has it: a carriageway that ends in grass at (17031, -12879), a footbridge half in the ground at (-6364, 2189), an edge jump at (15029, 4755).
- The outermost pages end at the edge of the map, so roads stop there.

## Done
- Knights Road over the Poquessing Creek (17485, -16036): bridge with railings and sidewalks, old road out of the creek bed. It is made by `raw/rebuild/suburb/byhand.py`; the creek's colours are in `byHand` in `js/ground-cover.js`. It writes to `hand/`; run highways.py after it.

## Checks to rerun
Serve with `python3 play.py` (port 8172).
- `python3 raw/rebuild/clips.py`: city ribbons. It knows nothing of the suburbs (use `raw/rebuild/suburb/clips.py`), and it reads the survey ground, **not** `map/under`, so it can't see pits or a fix to them.
- `node raw/rig/under.cjs 14` (underpasses; `ONLY='<street>'` for one), `node raw/rig/ramps.cjs 7` (ramps).
- `node raw/rig/suburb-highways.cjs [walks] [seed]`: walks random suburban highways and lists stops and jumps.
- `node raw/rig/suburb-check.cjs decks`, `walk` and `time`; `node raw/rig/crossings.cjs` for the city line.
- `SUBURB=1 node raw/rig/train-gap.cjs` (should print 0 places) if track changed; `node raw/rig/railclip.cjs` if ground or decks near track changed.
- Pictures: `node raw/rig/suburb-shots.cjs OUT name=x,z,height,heading,pitch`. Fog hides an interchange from above; fix `W.scene.fog.density` at about .0007 for these.

## Traps
- **Script order:** `grade.py`, `markings.py`, `under.py`, any fix to its pits, `bridges.py`. See above before taking a new run of `under.py`.
- **`map/*.bin` files can't be merged by git.** Take one side whole or rerun the script.
- **Keep as they are:** the records in x -1700 to -1370, z -650 to 150 (I-76 by 30th Street, drawn by `js/station-roads.js`) and x 1290 to 1470, z -400 to -240 (Franklin Bridge plaza).
- **`js/suburb-rail.js` changes the ground after** `map/highway` does: it raises banks under track and lowers roads under rail bridges.
- **Rerunning `pack.py`** doesn't touch `map/highway`, so run `highways.py` after it.
- **Ground next to station stairs is fixed.** Don't change it.
