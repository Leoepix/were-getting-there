# Handover: where the 1:1 build stands and what is left

For an agent that has seen none of this. State of December 31, 2026, on `dox-branch-map-rebuild`. Read [the handoff README](../PHILLY-REBUILD-README.md) first for the goal and the owner's rules, then this file.

- Small test tools that are not in the repo: [handover-tools.md](handover-tools.md)
- Highways and interchanges: [highways-todo.md](highways-todo.md), written separately
- The PHL airport model belongs to another agent of the owner's. Leave it alone.

Every check below ran in headless Chromium. The owner dropped the Safari check.

**What the owner wants first (December 31):** roads you can drive on: no steps, holes, barriers across lanes or ground poking through. Lanes only have to be roughly right; do no more work on them. Pillars and other scenery details are for a later update.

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
| N 5th St parking lot beside PATCO: level, with the cut's own wall as its edge. The bike lane is no longer painted across the plaza | `LOT` in `js/cuts.js`, `PLAZA` in `raw/rebuild/markings.py` |
| Buses on 141 routes, 10,685 stops, 272 Indego stations | [buses.md](buses.md) |
| B St bridge: even concrete banks under the deck | `BANKED` and `under` in `js/cuts.js` |
| Cheltenham at Rowland, City Ave at I-76, the river under the Walt Whitman | `raw/rebuild/under.py`, `patch.py`, `suburb/river.py`, `Suburbs.meet` |
| Ben Franklin Bridge from mid-river to Camden: out of the river, on piers, down to the ground at (3750, 350). I-76 across from Manayunk: on its viaduct, up to 15 m higher | `raw/rebuild/resurvey.py` (now reads `map/outer.bin` too), then `raw/rig/camden.cjs` and `raw/rebuild/suburb/camden.py` for `map/highway/2_-1`, `2_0`, `3_0` |
| Roosevelt Boulevard: Cottman Ave corner (2281, -12139) back at street level, hole in Broad St (1256, -7464) closed, ground under the river bridges (-2530, -6045) at water level | `raw/rebuild/unpit.py`, run after `under.py` and `bridges.py` |
| Single street bridge ends, Fox St junction, second Cotton St bridge, Roosevelt median barriers at (-559, -7303), ramp over I-76 at (-2600, -2380) | `raw/rebuild/bridgefix.py`, run last (after `under.py`, `bridges.py`, `patch.py`, `unpit.py`); `bridgeends.cjs` walks and ranks every bridge end |
| No pavement in a river under a highway deck | `wet` in `js/roads.js` |
| Railway bridges under a road bridge have no tunnel walls in the air: (-2526, -5992), (4472, -2812) | `raw/rebuild/railspan.py`, run after `railpack.py` |
| Black patches on road joints everywhere: a quad whose first corner collapses takes its direction from the diagonals | `GB.quad` in `js/util.js` |
| Suburban highways rebuilt as one network: heights, edges, forks, center barriers and the ground beside them. What is left is in [highways-todo.md](highways-todo.md), section 3 | `raw/rebuild/suburb/highways.py`, `clips.py`, `raw/rig/suburb-highways.cjs` |
| Heights that sagged up to 8 m: Girard at Belmont, I-676 at 5th St, I-95 ramp at Broad | `raw/rebuild/resurvey.py` |
| Bridges the map lacked: Belmont and Girard over the Main Line, City Ave over the I-76 ramps | `MISSING` in `resurvey.py`, `missing.py` |
| All seven train blockages, PATCO balconies, Wyndmoor, the tunnel mouths at North Philadelphia | `approachSlab` in `js/highway-phase.js`, `short` in `js/stations.js`, `brushed` in `js/block-types.js`, `WALLS` in `js/cuts.js` |
| Land raised to a highway's edge, so ramps no longer stop a walker; no barriers across another road | `level`, `clearOf` in `js/highway-phase.js` |
| 12 of the worst bridge ends | `map/under`, copied with `patch.py` |
| Fast mode: 0 overlaps, in all four modes | `raw/rebuild/carspace.cjs`, `fast.cjs` |
| Interchange ramps and side streets: City Ave at I-76, Roosevelt (846, -7568), Woodhaven Road over the creek (16958, -13858) and others | `raw/rebuild/rampends.py`, `.json` |
| Tunnels under Broad St (-1000, 5800), Passyunk Ave over the 26th St road (-2300, 3395), Penn's Landing, University Ave, Penrose Ave, the toll plaza | `raw/rebuild/rampends_south.py`, `.json` |
| Teeth of highway ground across the street beside it, 213 spots: MLK Drive, along I-95 | `raw/rebuild/streetside.py` |
| Streets in Center City: 5th St and Spring Garden St tunnels (depth and one open ramp each are guesses), JFK over 21st and 22nd, Market at Front, Roosevelt under Broad (1205, -7483) | `raw/rebuild/streettunnels.py`, `raw/rebuild/hand/part3.json`, `cutting` in `js/highway-phase.js` |
| Lumps of I-95's bank across the side streets under or beside it, 6 places | `raw/rebuild/underpass.py` (`--all --dry` lists the same fault elsewhere) |
| Streets through the freight yard at (4100, -3200), the avenue under the El at (3310, -4197), (4419, -9866), (9364, -13930): cut down to street level, tracks on bridges. Eight bridges the survey lacks | `raw/rebuild/hand/part4.json`, `railover.py` |
| Lane counts and tapers from the map, joined forks | `raw/rebuild/lanes.py`, `js/highway-phase.js` |
| Northwest streets a car could not drive: three under the Norristown line, one through an old railway bank, Cresson St, and bridges the map lacked at (-2103, -8746) and (-4815, -4196) | `raw/rebuild/hand/part1.json` (`hand.py`), `UNDER` and `HOLD` in `js/cuts.js` |
| Chestnut St and Market St over I-95 and Columbus Blvd, joined by the viaduct at Penn's Landing; the street below Island Ave (-6405, 5848); Greenhill Apartment Dr over its creek (-8146, -3703) | `raw/rebuild/hand/lead.json` (`hand.py`), `PIERS` in `js/highway-phase.js` |

**Fix scripts run in this order**, each after the one before: `under.py`, `bridges.py`, `patch.py` (never a whole new run, see below), `unpit.py`, `resurvey.py` and `camden.py`, `rampends.py`, `rampends_south.py`, `streetside.py`, `underpass.py`, `bridgefix.py`, `hand.py`, `streettunnels.py`, `lanes.py`. When `suburb/highways.py` has run, run `rampends.py` and all after it again. `railspan.py`, `stationfix.py` and `railover.py` come after `railpack.py`. Each can run twice without harm.

**Drive test:** `node raw/rig/drive.cjs OUT.json PORT highways PART PARTS` drives over every joint of every highway in up to three lines, `streets` does the same for city streets, `AT="x,z,r"` one area. It lists where a car is stopped (`stuck`), jumps more than 0.25 m (`step`) or leaves the road's height (`off`). December 31: 212,000 drives on the highways, 5 places left, none stops a car: (1367, -314), where the test starts under the bridge's deck, false; (-5463, -5363); (-5208, 765), 0.4 m. At (-1335, -828) the test starts beside the deck: false alarm.

**Height line:** `node raw/rig/heights.cjs OUT.json PORT PART PARTS` reads the surface every 2 m down the middle of every city street and lists changes over 1 m within 4 m. The whole city takes 15 minutes in 4 parts. Many of its places are false (the line jumps to a bridge above): run `drive.cjs ... streets` with `AT` on them, only what also stops or throws the walker is real. December 31: 203 places, 109 real; most are fixed. What `drive.cjs` still lists at them is nearly all false: the test starts on the ground under the deck the street runs on.

**How to change `map/under`.** Never commit a whole new run. Copy the repository, run `under.py` and `bridges.py` there, then take over single places with `python3 raw/rebuild/patch.py COPY x,z,r ...` and look at each one.

## For the owner to decide

- I-95 by the airport (-8536, 8440) is drawn at 0.7 m and should be about 11 m. Left for whoever does the airport.

## Still to fix

### 1. The citywide train scan of December 30

All 1,544 blocks, about 86,000 places: 115 blocked. The four known ones are fixed since. The rest:

- **87 are tree crowns** past the city line, mostly M1 and MED-WTR. `list` in `js/suburb-trees.js` keeps trunks 5 m off but does not limit the crown; `room` in `js/city-trees.js` does. For the trees agent.
- Embankment ends, city bridge walls and the house by D1/D2 are fixed (`overTrack` in `js/highway-phase.js`, `footprints` in `js/suburb-rail.js`) and scan clear.
- Small ones left: PAO-LAN (-9288, -5613), a platform end 0.1 m too close. TRE-CHE (-3781, -14281) is a false alarm: the scan looks past the last stop.
- Airport line (-7200, 8510): the terminal's far model has no opening. For the airport agent.

### 3. Bridge ends that still look wrong

The known bad ones are fixed. `bridges.py --ends ENDS.json`, then `node raw/rebuild/bridgeends.cjs ENDS.json OUT.json PORT all` (about 18 min) walks all 704 and ranks them. Most of the 162 without an approach are fine as they are.

Ground comes from `approach.py` (the `lift` heights in `map/under/`), the decks from `bridges.py`. Fix the rule, not one bridge.

### 4. Along I-95 and other ground

- **Support pillars by the Ben Franklin Bridge**, `?cam=1939.57,18.34,-125.16,2.175,-0.295`. The owner wants pillars beside the highway where the grass bank meets the dark gap. For later.
- **Uneven ground west of I-95**, between the highway and the rowhouses, `?cam=1747,30,1575,0,-0.6`. "this elevation here should be cleaned up also eventually".
- Lumpy ground under I-95 by the Ben Franklin Bridge.
- Parking under I-95, x 1860 to 1985, z -335 to 95, is not painted. The repo has no data for it.

### 5. Roads

- Streets that end at the foot of the freight yard's bank, steps only: (4058, -3146), (4167, -3039), (4307, -2911).
- `underpass.py --all --dry` lists possible lumps nobody has looked at: (-3720, -6496), (-3656, -6496), (-4152, -2304), (-4008, 5992), (-3784, -6392), (1072, -556).
- Guesses, no data: depth of the 5th St and Spring Garden St tunnels, size of the Kelly Drive and Fort Mifflin Road tunnels, widths of the added bridges, height of Market St over Front St. No lamps in the new tunnels.
- Ground through I-76: (-4655, -7415), (-4625, -7380). A sliver at (-5470, -8060).
- No barrier for a few metres near (-5220, -7903).
- Deck (-3497, 7231) to (-3469, 7206) about 3.5 m below the survey.
- Torn pavement at the Woodhaven Road creek, (16975, -13853).
- Bridge ends where a walker is partly stopped: (-1908, -3160), (-6514, 1368), (-6238, 2056), (15480, -11256).
- Jagged tunnel roofs at Broad St (-1000, 5800). Looks only.
- There may be more false pits under highways: pieces tagged `road` with the ground over 1 m below.
- Steep banks at the city line: airport ramps near (-7515, 8480) and (-8278, 8440).

### 6. Trains

- `raw/rebuild/yard.cjs` fails as committed. It needs `js/rail-phase.js`, which `index.html` no longer loads.

## Checks still owed

1. **The citywide clearance scan** (`raw/rig/railclip.cjs`). The last full pass predates the current `map/rails.bin`, and 11 of its 12 parts finished. Run it in 12 parts, two or three at a time. One full pass took over an hour. See the memory trap below.
2. **`under.cjs` and `ramps.cjs`** have not been run since the train clearing, Arch St and 30th St changes.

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
