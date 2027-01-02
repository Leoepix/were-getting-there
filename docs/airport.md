# Philadelphia International Airport

`js/airport.js` draws the terminals, garages, towers, cargo sheds, hangars, jet bridges, parked aircraft, airfield paint and lights at real size. `?noairport` turns it off. Streets, ramps, tracks and the four stations belong to other files and are unchanged.

Start there: `?airport=departures`, `arrivals`, `apron`, `runway` or `west`.

## Files

- `map/airport/airport.bin`: outlines, roof heights, gates, jet bridges, taxiways, runways, lights, parked aircraft. `ground.bin`: what the ground is, one byte per square metre (0 leave alone, 1 grass, 2 asphalt, 3 concrete, 4 pavement at the doors).
- Shared files touched: one script tag in `index.html`, and in `js/ground-cover.js` the `field` hook (three places) and ground class 31, `apron`. Everything else is hooked by wrapping `Rails.load`, `Rails.footprints`, `Rails.stream`, `Survey.build`, `OuterLandmarks.lift` and `Rebuild.boot` at the end of `js/airport.js`.
- The City's one outline for the whole terminal (fid 9030) and any plain block under an airport building are dropped in `footprints()`; the airport's own pieces go into the same tile lists, so colliders and distance models work as for other landmarks.

## Rebuild the data

In an empty work folder, with the repo served on 8172: download the area in six boxes from OpenStreetMap's `/api/0.6/map.json` as `m1.json` to `m6.json`, then run the scripts in `raw/rebuild/airport/` from that folder: `dump.cjs`; `lidar.py -7650 7700 -6100 9000 .5 10 term.npz`; `lidar.py -9750 7050 -4050 10550 1 8 field.npz`; `cls.py`, `planes.py`, `pfilt.py`, `gates.py`, `bake2.py`. The scripts were run from one flat folder and have not been rerun since their paths were made relative.

## Measured and estimated

Measured: outlines, every roof height, Terminal A-West's sawtooth roof, garage and tower heights, pavement edges, runway lengths and widths, stands, gate numbers, jet bridge positions, and 69 of the 79 parked aircraft (type and position as on the day of the 2022 scan). Ten freighters fill marked UPS stands that were empty that day.

Checked against photographs (listed in SOURCES.md, 2026-12-30): the gate side of the concourses (light grey ribbed panels, separate dark windows, open bays, lights on roof poles), the brick 1950s center with its pale roof and old rooftop control tower, the FAA tower, garage color, and the hangars beside the FAA tower. The painted garage sides toward I-95 stand in for the real mural, which is copyrighted art; the pattern is our own.

Still estimated: the curbside fronts and canopies, sign wording and places, vehicles and garage interiors. Terminal D/E and F glass, the tall ramp tower and Terminal A-West (aluminum panels on the customs hall, a glass ticket hall, north clerestories) follow written descriptions only. Aircraft colors are invented; there are no airline names or logos.

## Checks

- `node raw/rig/airport.cjs` (40 s): walks from all eight platforms to departures and arrivals doors, under a link, into a garage; measures the room for trains at 292 places.
- Not checked in Safari or on a real graphics card.

## Known

- The four terminals have rooms inside ([airport-mall-interiors.md](airport-mall-interiors.md)), entered at the signed doors. Nothing else can be entered except the garages' ground floors and the space under raised parts. Bridges between buildings are only seen.
- Garage ramps are not modelled. 27 passenger aircraft have no jet bridge at their door: 20 of them have boarding stairs, the rest are parked away or had no room. Some bridges were shortened to keep them out of an aircraft.
- The two moving aircraft appear and vanish at the runway's end.
- A dark service street crosses the apron. It is in the street data and was left alone.

## Handover (2026-12-30)

Branch `claude/project-thread-fywj9g`. It never pushes to `main` and has no pull request. `dox-branch-map-rebuild` is merged into it regularly; merging back is done by another thread.

**Done:** all terminals A-West to F, garages A to F, both ramp towers and the FAA tower, cargo sheds, hangars, tank farm, four runways, taxiways with paint, signs and lights, curbs on both levels tied to the existing roads and four stations, 79 parked aircraft (20 with boarding stairs) and two moving ones, night lighting. Gate sides, brick center, FAA tower, garage color and hangars matched to photographs.

**Left, small pieces first:**
1. Curbside fronts and Terminal A-West against photographs. Searched 2026-12-30: Flickr has none that load, and the sites that do have some (phl.org, kpf.com, kmarchitects.com, constructionspecifier.com) are not open to the cloud session. A few phone pictures of each curb would settle it.
2. Garage ramps.
3. Anything indoors.

**Where things are** (x east, z south, metres from City Hall): Terminal A-West (-7364, 8621), A-East (-7141, 8738), B (-6833, 8638), C (-6622, 8607), D (-6436, 8474), E (-6284, 8267), F (-6303, 7958). Tall ramp tower (-7022, 8517), old rooftop tower (-6870, 8496), FAA tower (-5918, 9670). Garages lie north of the tracks around z 8250. The hangars by the FAA tower are near (-6100, 9580).

**Which part of `js/airport.js`:** `WALL` holds one wall style per building kind (`conc` gate piers, `ticket` and `bag` curbside halls, `garage`, `cargo`, `hangar`, `westhall`, `west`); `curb()` and `life()` the public side; `phl()` builds one building; `tower()`, `faaTower()`, `oldTower()`; `jet()` jet bridges; `cell()` small things per tile. Colors are the constants above `garage()`.

**To continue:** serve the repo on port 8172 (`python3 -m http.server 8172`), open `?airport=departures`, change one style, run `node raw/rig/airport.cjs` and `node --test raw/rig/*.test.cjs`, then commit. Leave roads, ramps, tracks, trees (`js/city-trees.js`, `js/parks.js`, `map/trees`, `map/parks`) to their own threads. Never commit the reference photographs.

**For the owner to decide:** whether to share pictures of the drop-off and pick-up curbs, or allow the four sites above in the environment's network settings.
