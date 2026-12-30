# Railways past the city line

Regional Rail to the edge of the map, M1 (69th Street to Norristown), D1 and D2, T3 and T4 to Darby, and the El's last 786 m to Millbourne and 69th Street. PATCO still ends just past Camden.

## Files
- `map/suburb/rails.bin`: the schema of `map/rails.bin`, plus `drop` (tiles where the city's track gives way), `ext` (the pieces that carry a city service on, with the point both share), `dig` (roads lowered under rail bridges) and `el`. Tracks have a fifth item: 1 wire, 2 bank may be raised, 4 trolley on its own bridge.
- `map/suburb/rail-phases.json`: departure times for the lines this changes. The others keep `map/phases.json`.
- `js/suburb-rail.js`: joins both to the city's data in memory before `js/rails.js` and `js/metro.js` read them. It also raises banks, lowers roads under bridges, brings the land to the foot of station steps, covers PATCO's roof in Camden, and removes buildings that stand on tracks. `?nosuburbs` turns it off.

## Rebuild
From `raw/rebuild/suburb`: `railroute.py` (tracks and routes), `railheight.py`, `railbuild.py` (stations, wires, file; `el.py` alone redoes the El), then `SUBURB=1 node ../phases.cjs`. **Run the last one again whenever `map/rails.bin` or `map/phases.json` changes**, and the others if city track changes near the line.
Checks: `node raw/rebuild/suburb/railcheck.cjs` (paths, stops, grades, ends), `raw/rig/rails.cjs` (walking), `raw/rig/suburb-rides.cjs` (board, ride, step off).

## Rules
- Tracks, bridges and platforms are Overture's; routes and stop order are SEPTA's December 2026 feed.
- Grades: Regional Rail 2.5 %, trolleys 5.8 %, M1 5 % at most. Bridges leave 4.6 m under a 1.5 m deck; where the land did not allow it the road is lowered.
- Trains whose line leaves the map run off its end and come back later. A small station's stop is 12 s shorter than a city one.
- D1 and D2 wait at 69th Street, not on the single track at their far ends.

## Estimated
- Headways of M1 (15 min) and of D1 and D2 (20 min); Regional Rail keeps the city's 20 min on every line, more often than the real suburbs get.
- Which stations have high platforms (`HIGH` in railbuild.py), all shelters, stairs and ramps, and heights on bridges.
- The two curves that join T3 to the Darby loop are not mapped. El trains turn back in the platform at 69th Street instead of running round the yard loop, and of its platforms only the island is built.
- The N-5 and K cars are plain shells in the right size and colours.

## Known faults
- Warminster trains leave the map past Willow Grove (the rail data stops at 40.15 north); Hatboro and Warminster are off it.
- Some station paths still end 0.5 to 6 m above steep ground (Glenolden, Prospect Park, Rydal, Elkins Park, Township Line Rd, Stadium, Hughes Park). Every platform has another way in.
- Banks beside track look saw-toothed on steep land: the ground grid is 4 m.
- The city map gives M1 stations the Broad Street Line's colour.
