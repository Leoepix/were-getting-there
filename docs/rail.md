# Trains and trolleys in the 1:1 city

Every line inside the city, on its mapped track: B1, B2, B3, thirteen Regional Rail lines (paired as they run through Center City), T1 to T5, G1, and PATCO to just past Camden. The El has its own pages (metro.md). D1, D2 and M1 lie outside the city line and wait for the outer map.

## Files
- `js/rails.js` `Rails`: track, tunnels, cuts, bridges and wires; digs the land down beside open track (`grade`), opens the land inside tunnels (`sinks`), and stops cellars at a tunnel roof (`lid`).
- `js/stations.js` `Stations`: platforms, halls, stairs, street entrances, walking heights. `js/stationhouse.js`: the station houses.
- `js/railcars.js` the vehicles, `js/rail-plan.js` where a train is at a given time, `js/trains.js` `Trains` runs them.
- `map/rails.bin` and `map/phases.json` are generated. Never edit them by hand.

## Rebuild
From `raw/rebuild`, with a scratch folder outside the repository: `services.py` (routes over the track graph), `railnet.py` (heights), `railpack.py` (geometry, stations, clearances), then `node phases.cjs` (departures that never meet). `platform_survey.py` remeasures platforms in the laser scan. `stationfacts.py` holds what is known about each station.

Rules that were learned the hard way:
- A line that crosses itself must only be matched to the part of its path that heads the same way.
- Two tracks beside each other: trains keep right. PATCO's two bridge tracks run 35 m apart, one on each side of the roadway.
- Any wall goes through `Station.clear`, which leaves room for trains. Heights of open-air exits come from `World.ground`, the land as the game digs it.

## Checks (serve the repository on 8172)
- `raw/rig/rails.cjs` walks every platform to the street (`PART=0/3`, `ONLY=name`, `DOORS=1`).
- `raw/rig/railclip.cjs` looks for anything inside a train's space along all routes (`PART=0/4`).
- `raw/rig/metro.cjs` checks the El.

## Known
- The clip scan reports 49 of 50,682 places: low road bridges over trolley streets, small humps of street or land, and a few station edges.
- A few second exits of stations end a step too high for the walking test.
- 30th Street: the El and the trolleys share one level under the railroad's lower tracks. All depths there are estimates that keep them clear of each other.
- With the designed buildings merged in, the scan reports 58: awnings on the airport terminal (building 9030) reach about 0.2 m into the train's space.

## 30th Street, lower level

No SEPTA service uses Amtrak's tracks, so `map/rails.bin` leaves them out. `amtrak()` in js/west.js draws them from the city's rail lines between z -760 and -60, only where js/rails.js has no track of its own, and `station()` adds the five island platforms. `?start=yard` stands there.

Six second exits that ended in a bank, against a raised platform end or in a cut-off landing are listed in `SHUT` in raw/rebuild/railpack.py and left out. Every platform still has another way to the street.

## Entrances and looks after the real stations

- Street stairs of underground stations and the El stand at their mapped entrances (`raw/rebuild/streetdoors.py`, 189 of them from OpenStreetMap). A stair never touches the road; where the mapped spot has no room, `stations.py` finds the nearest free stretch of sidewalk and lays the stair parallel to the street (`World.along`). Suburban's directions were read from photos (`SEEN`).
- `js/tilework.js` holds the walls, floors and columns of 42 stations: Broad Street Line, PATCO, the two Center City rail stations (`S|`, `R|`), the El below Market Street (`L|`, used by js/metro.js) and the trolley tunnel (`T|`), each written while looking at photos of it. `js/entrances.js` draws the street ends: Suburban's granite posts and fans, the iron rails with a lamp, the arch, the teal glass house at Race-Vine, the newer signs at Oregon and NRG, 33rd Street's white arched roofs, 37th Street's trolley car and the green shelter at Juniper Street.
- Guesses, no photo found: the color of 36th and Sansom's tile pattern, 15th Street's trolley walls, and everything about 13th Street's El halls above the platforms.
- No room at the mapped spot, so moved: three of NRG's four, City Hall's courtyard, and some at Snyder, Ellsworth-Federal, Lombard-South, Walnut-Locust, Fairmount, North Philadelphia, 15-16th and 12-13th & Locust, 33rd, Drexel, 22nd, 19th, 13th, 37th, 36th and Jefferson.
- Cellar walls of buildings stop above station halls (`Stations.roof`, asked by `Rails.lid`).
- Trolley rails in a street are street rails on a paved bed, drawn a little over the road so they stay visible from far off. A mapped bridge keeps its track as a bridge unless the land rises over it.
- PATCO stays under North 5th Street and climbs at five percent to the bridge from there (`railnet.py`). `railpack.py` draws no tunnel where the roof would stand above the ground beside it, and none under a road bridge over open track.
- PATCO's height at N 5th Street is the survey's: it sees the open track from x 1367 on, at 9.4 m. The street above it has to give way, not the rail.
- An El stair that rises inside its hall takes its strip of hall floor with it (`wells` in js/metro.js), or you can't walk back up.
- Tile end walls stop 15 cm before a platform edge (`clear` in js/stations.js), so passing cars don't touch them. A tunnel whose roof is still above the ground takes its room from buildings, as open track does.
- `Metro.near` looks 145 m along the line, because real stairs stand up to 130 m from the middle of a platform.

## Open-air stations after the real ones

- `js/outdoor.js` holds the looks of the 52 open-air stations (`LOOK`, by `mode|name`) and of their station houses (`HOUSES`): canopy colors, undersides and gables, shelters, lamps, fences between the tracks, paving, retaining walls. `js/stations.js` draws the platforms with them and `js/stationhouse.js` the houses. `map/rails.bin` was not changed.
- Land used to stand up to 6 m above the platforms of about 30 stations. `Stations.cutLand` now takes it away over a platform, `js/rails.js` applies that to street, curb and land meshes only, and a retaining wall holds the bank behind the platform.
- `Outdoor.extend` adds the footbridges at Queen Lane and Fern Rock as real floors and stairs, so they can be walked. Their heights and places are estimates that clear the wires. Fern Rock's joins the two railroad platforms only, not the subway side.
- `raw/rebuild/stationfix.py` writes `map/station-fix.json`, and `js/station-fix.js` lays it over `map/rails.bin` at load. Run it again after `railpack.py`, then `phases.cjs`. It holds what the City's 2025 air photos show and the railway data lacked:
  - Airport: A and B share one long platform and C & D has its own; every stop has a second platform, a glass canopy and closed walkways to the terminal. The terminal (outline 9030) has its inner roads and window bands on every side.
  - Chestnut Hill East: the trains end between two platforms beside the station house.
  - 30th Street, upper level: the third platform and one roof over all six tracks.
  - Station houses for Olney, Stenton, Cheltenham and Chestnut Hill East, and no more brick block at Ryers.
- Estimates: Cheltenham's house and Airport Terminals C & D (no photo found), the heights of the airport walkways, and the stairs of 30th Street's third platform, which copy the other two.
- Still simplified: Mount Airy's tower and timbering.
