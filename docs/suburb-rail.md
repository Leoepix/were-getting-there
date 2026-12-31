# Railways past the city line

Regional Rail to the edge of the map, M1 (69th Street to Norristown), D1 and D2, T3 and T4 to Darby, and the El's last 786 m to Millbourne and 69th Street. PATCO runs on from Broadway to Lindenwold (`patco.py`).

## Files
- `map/suburb/rails.bin`: the schema of `map/rails.bin`, plus `drop` (tiles where the city's track gives way), `ext` (the pieces that carry a city service on, with the point both share), `dig` (roads lowered under rail bridges) and `el`. Tracks have a fifth item: 1 wire, 2 bank may be raised, 4 trolley on its own bridge.
- `map/suburb/rail-phases.json`: departure times for the lines this changes. The others keep `map/phases.json`.
- `js/suburb-rail.js`: joins both to the city's data in memory before `js/rails.js` and `js/metro.js` read them. It also raises banks, lowers roads under bridges, brings the land to the foot of station steps, covers PATCO's roof in Camden, and removes buildings that stand on tracks. `?nosuburbs` turns it off.

## Rebuild
From `raw/rebuild/suburb`: `railroute.py` (tracks and routes), `railheight.py`, `railbuild.py` (stations, wires, file; `el.py` alone redoes the El), then `SUBURB=1 node ../phases.cjs`. **Run the last one again whenever `map/rails.bin` or `map/phases.json` changes**, and the others if city track changes near the line.
Checks: `node raw/rebuild/suburb/railcheck.cjs` (paths, stops, grades, ends), `raw/rig/rails.cjs` (walking), `raw/rig/suburb-rides.cjs` (board, ride, step off).

## PATCO to Lindenwold
`raw/rebuild/suburb/patco.py` lays the line east of Camden with the steps above and one line to look at, writes `patco.bin` beside itself and puts it at the end of `map/suburb/rails.bin`. `patco.py add` only does the last part, and `railbuild.py` calls it. Run `phases.cjs` and `fast.cjs` afterwards. The timetable script also moves the other suburban lines' start times when it runs; they share no track with PATCO, so the old ones were kept.
- Ours takes over inside the I-676 tunnel. The city's own track past there was up to 7 m too low, so `join()` leaves it out beyond `PAST`.
- `HOLD` sets heights where the survey shows the ground below a viaduct (Collingswood, Westmont, south Camden) or where the two tracks came out at different heights (Haddonfield). Street bridges over the Haddonfield cut are taken out of the track's height and become short tunnels.
- `FEET` holds the height of the land at the foot of some steps, read in the running game. Read them again if the track or platforms there change.
- Haddonfield's footbridge is written by hand at the end of `main()`.
- Both directions use one track for the last 900 m, through Lindenwold station.
- The land under Lindenwold is six extra pages made by `lindenwold.py` (`EXTRA` in common.py).
- Checks: `EAST=4200 node raw/rig/railclip.cjs` looks at this stretch only.

## Rules
- Tracks, bridges and platforms are Overture's; routes and stop order are SEPTA's December 2026 feed.
- Grades: Regional Rail 2.5 %, trolleys 5.8 %, M1 5 % at most. Bridges leave 4.6 m under a 1.5 m deck; where the land did not allow it the road is lowered.
- Trains whose line leaves the map run off its end and come back later. A small station's stop is 12 s shorter than a city one.
- D1 and D2 wait at 69th Street, not on the single track at their far ends.

## Estimated
- PATCO: a train every 8 minutes at the speed the curves allow, which is quicker than the real trip; the seven stations' roofs, steps and ramps (the platforms are the mapped ones); Haddonfield's footbridge; viaduct heights. Ferry Avenue's platform fills the whole gap between the mapped tracks, up to 12 m.
- Headways of M1 (15 min) and of D1 and D2 (20 min); Regional Rail keeps the city's 20 min on every line, more often than the real suburbs get.
- Which stations have high platforms (`HIGH` in railbuild.py), all shelters, stairs and ramps, and heights on bridges.
- The two curves that join T3 to the Darby loop are not mapped. El trains turn back in the platform at 69th Street instead of running round the yard loop, and of its platforms only the island is built.
- The N-5 and K cars are plain shells in the right size and colours.

## Known faults
- Warminster trains leave the map past Willow Grove (the rail data stops at 40.15 north); Hatboro and Warminster are off it.
- Some station paths still end 0.5 to 6 m above steep ground (Glenolden, Prospect Park, Rydal, Elkins Park, Township Line Rd, Stadium, Hughes Park). Every platform has another way in.
- Banks beside track look saw-toothed on steep land: the ground grid is 4 m.
- The city map gives M1 stations the Broad Street Line's colour.
