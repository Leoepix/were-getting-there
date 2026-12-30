# Handover: where the 1:1 build stands and what is left

For an agent that has seen none of this. State of December 30, 2026, 5 PM Eastern, on `dox-branch-map-rebuild` at `9638c5f` plus documents. The owner paused all fixing here so these documents could be written. Read [the handoff README](../PHILLY-REBUILD-README.md) first for the goal and the owner's rules, then this file.

- Unfinished code with instructions: [handover-n5th-bst.md](handover-n5th-bst.md)
- Small test tools that are not in the repo: [handover-tools.md](handover-tools.md)
- Highways and interchanges: [highways-todo.md](highways-todo.md), written separately
- The PHL airport model belongs to another agent of the owner's. Leave it alone.

**Nothing here has been checked in Safari, which is the owner's default test browser.** Every check below ran in headless Chromium.

Coordinates are x (east), z (south) in meters. Camera links go after `http://127.0.0.1:8172/`: `?cam=x,y,z,yaw,pitch`. Yaw 0 looks north, positive yaw turns west.

## Done and pushed

| What | Main code |
| --- | --- |
| Road fixes (`0eaed33`) and rebuilt stations (`dd65416`) combined | |
| `PLAY.bat` loads the 1:1 map: its server now serves `map/` | `server/server.js`, `raw/rig/served.test.cjs` |
| 52 outdoor stations, `?trains=fast`, no trains through each other on the normal timetable | [rail.md](rail.md) |
| Land past the city line: Main Line, Delco, Norristown, King of Prussia | [suburbs.md](suburbs.md) |
| JFK Blvd over 21st St, and 536 of 760 street bridge ends smoothed | `raw/rebuild/approach.py`, `bridges.py` |
| Torn ground beside I-95 near (1747, 1529), and the ground beside the El | `Cuts.banks` in `js/cuts.js`, `js/metro.js` |
| Scenery cleared off the tracks, except the places below | `js/rails.js`, `raw/rebuild/railtrims.py` |
| Arch St junction on the City's curb lines. Lane lines there are estimates | `BEND` in `js/station-roads.js` |
| 30th St and JFK Blvd corner over the rail yard | `CORNER`, `BACK`, `WALLS` in `js/cuts.js` |

## Still to fix

### 1. Two places the owner marked: work started, not pushed

- **N 5th St parking lot by the PATCO cut**, `?cam=1348.4,40.72,-321.06,2.888,-0.887`. The owner wants "a clean elevation change, flat parking lot that doesn't affect the train line". The unfinished code does this and looked right.
- **B St bridge**, `?cam=3153.63,17.2,-4384.39,1.0,-0.12`. The owner wants the wall and ground left of the tracks cleaned up. The left bank is good in the unfinished code. The right bank still shows shards of street paving.

Both, with the code and what remains: [handover-n5th-bst.md](handover-n5th-bst.md).

### 2. Seven places where scenery blocks a train

From the last recheck, which covered only spots reported before, not the whole city.

| Line | Where | What is in the way |
| --- | --- | --- |
| PATCO | (1400, -325), track 12.1 m up | A road bridge, 0.4 m into the train |
| PATCO | (1627, -275), track 23 m up | Balconies of the houses beside the line, 0.4 m |
| MED-WTR | (-4421, 1002) | Road bridge |
| MED-WTR | (-4464, 986) | Road bridge |
| PAO-LAN and CYN | (-4168, -2303) | Road bridge |
| TRE-CHE | (-2870, -13472), Wyndmoor | Station structure |

PAO-LAN and CYN share one bridge, which is why seven blockages make six rows. Wayne Junction (307, -7806), the Cynwyd line at (-5459, -5369) and G1 at (-2678, -2524) were reported earlier and are clear now.

For the balconies, buildings are trimmed by `raw/rebuild/railtrims.py`, and a wall beside a track is marked `TRACKSIDE` in `js/rails.js` (`fronts`) so it hangs no shop signs. Balconies at this spot are drawn outside the trimmed outline. For the bridges, compare the deck's underside with the track height before moving anything: the track heights come from the survey.

**North Philadelphia, about (765, -4590):** loose walls and a piece of tunnel box stand free of any structure. The depth of the subway there is an estimate.

### 3. Bridge ends that still look wrong

224 of the 760 street bridge ends were not smoothed. Known bad ones:

- (4327, -10618)
- near (6774, -8843)
- near (-3770, -6443)
- a small wing wall at JFK Blvd over 21st St, `?cam=-940.23,22.99,-294.31,2.361,-0.473`

Ground comes from `approach.py` (the `lift` heights in `map/under/`), the decks from `bridges.py`. Fix the rule, not one bridge.

### 4. Along I-95 and other ground

- **Support pillars by the Ben Franklin Bridge**, `?cam=1939.57,18.34,-125.16,2.175,-0.295`. The owner wants pillars beside the highway where the grass bank meets the dark gap. For later.
- **Uneven ground west of I-95**, between the highway and the rowhouses, `?cam=1747,30,1575,0,-0.6`. "this elevation here should be cleaned up also eventually".
- Lumpy ground under I-95 by the Ben Franklin Bridge.
- Parking under I-95, x 1860 to 1985, z -335 to 95, is not painted. The repo has no data for it.
- Walt Whitman Bridge: a 50 m cliff in the color of water at (2900, 5230).

### 5. Roads

- A walker gets stuck on a ramp at (-1607, -6601). It was already stuck there before the merge.
- The older list in the handoff README still stands: Roosevelt Blvd (-559, -7303), I-76 at (-6797, -9207) and (-5215, -7893), bridges at (2279, -12139), Wissahickon trails at (-4628, -11295) and (-4097, -10403).
- Steep banks at the city line: airport ramps near (-7515, 8480) and (-8278, 8440). The Knights Road bridge was added by hand and has no railings or center line.
- Buses stay on hold until the roads have no clipping.

### 6. Trains

- `?trains=fast` has one small overlap left: T5 with T5 at Woodland and 49th, up to 0.7 m.
- `raw/rebuild/yard.cjs` fails as committed. It needs `js/rail-phase.js`, which `index.html` no longer loads.

## Checks still owed

1. **The citywide clearance scan** (`raw/rig/railclip.cjs`). The last full pass predates the current `map/rails.bin`, and 11 of its 12 parts finished. Run it in 12 parts, two or three at a time. One full pass took over an hour. See the memory trap below.
2. **`under.cjs` and `ramps.cjs`** have not been run since the train clearing, Arch St and 30th St changes.
3. **Safari**, for everything.

Last results: `train-gap.cjs` 0 overlaps; `metro.cjs` and `corridor.cjs` pass; `rails.cjs` passes at North Broad, Wayne Junction, Carpenter, Torresdale, 15th St, Wyndmoor and Wissahickon; walks through Arch St and the 30th St corner pass. `rails.cjs` gives a known false alarm at Chestnut Hill East, and 11 of 2,182 train doors have no floor.

After your last edit, run each of these once and look at screenshots of every place you changed. Passing walks do not show whether a road looks right.

## Traps

- **Never merge `map/rails.bin`, `map/phases.json` or `map/fast.json` by hand.** Take the newest and rerun the scripts in `raw/rebuild/`: `services.py`, `railnet.py`, `railpack.py`, `railtrims.py write`, `stationfix.py`, `phases.cjs`, `fast.cjs`. Skipping `railtrims.py write` puts scenery back on the tracks. Then run `phases.cjs`, `fast.cjs` and `raw/rig/train-gap.cjs` again with `SUBURB=1`.
- **Ground is changed in a fixed order** when a tile is built (`js/rebuild.js`): `Cuts.banks`, `Metro.footprints`, `Rails.footprints`, `West.grade`, `Interchange.grade`, `Rails.grade`, `Cuts.grade`. A change in `Cuts.grade` wins, so it must not lift ground onto a track.
- **The height grid is 4 m.** A wall cannot be drawn by the ground alone. Level the ground on both sides and let a wall mesh make the drop.
- **Neighboring tiles share their edge heights.** Change both, or a crack opens.
- **Overlapping bridge ribbons cause most torn junctions.** Where the land is really at street level, removing the ribbons (`D.ride`, `D.transit.way`) and letting the City's curb outlines show fixed Arch St and 30th St.
- **`railclip.cjs` leaks memory** until the browser is killed. Reload the page about every 10 cells.
- **Too many browsers at once** make pages time out while loading, which looks like a failed test. Three or four is the limit on 4 cores and 15 GB.
- **A walk must start within about half a meter of the ground,** or it reports "stuck" at its first point.
- **`markings.py` and `under.py` need downloads** that are not in the repo.
- Others push to this branch. Fetch right before you push. No force pushes, nothing on `main`, no pull requests until the owner asks.
- The repo is public: no reference photos, saves, logs or personal details.
