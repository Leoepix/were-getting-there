# The El at 1:1

js/metro.js owns the Market-Frankford Line inside the city: track, tunnel, stations, stairs and trains. It reads one file, map/metro.bin, and works in line coordinates: metres along the line, metres to the right of eastbound travel, and metres above the ballast. Drawing, walking and trains all use the same numbers.

## What is measured and what is estimated

- Track position comes from OpenStreetMap (raw/tags.json), platform positions and lengths from OpenStreetMap by way of Overture Maps. An island platform is mapped at 34th, 30th, Spring Garden and Frankford; the other stations have side platforms.
- Heights in the open are the top of the deck or ballast in the NOAA 2022 point cloud, read along both tracks and joined into one continuous profile (raw/rebuild/metro_survey.py, metro.py). The earlier map placed every elevated span at 6.1 m a layer, which was 2 to 6 m off.
- **No public source gives the depth of the Market Street tunnel or its stations.** The profile is an estimate. It keeps cover under the street and room for a mezzanine at each station, passes under the Schuylkill, never exceeds 5 %, and meets the measured track at both portals.
- Stair positions are estimates as well: a clear strip of real sidewalk near the end of each platform, away from every mapped building. Where none was clear the stair is left out. Wall colours and station fittings are invented.
- The 11th Street station is left out: it is not in the SEPTA feed the repository holds.
- The city's building footprints include 20 of the elevated station houses. Those are listed in metro.bin and replaced by the stations here.

## How it fits in

Rebuild calls Metro.footprints and Metro.clip while a tile is built, Metro.move before its own walking rules and Metro.update once a frame. RailPhase leaves the El's spans, crossovers included, to this file. Metro.clip cuts real openings in whatever ground meshes a tile holds, so new pavement or ground layers need nothing extra as long as they join the tile group before it runs. The openings for the surface track and the portal hoods take only land above the bed; where the land lies lower it stays, and a retaining wall (`skirt`) carries the bed down to it.

Trains follow a timetable that depends on time alone: 12 six-car trains, about five and a half minutes apart, with speeds limited by curvature. They turn round at Frankford and at 69th Street; the last 786 m, Millbourne and 69th Street come from `map/suburb/rails.bin` (suburb-rail.md). With `?nosuburbs` trains leave the map at Millbourne and 63rd Street is the last stop.

While the player is deep in the tunnel the city above is not drawn.

## 69th Street

`js/terminal69.js` uses metres in the frame of the building footprint in `map/suburb/landmarks.bin`. The Market Street arcade is the baseline. The Great Hall, west wing and enclosed crossing follow the outline. The mapped railway sets the platform position and height. The hall elevation, stair widths, roof, footbridge, canopies, openings and interior fittings are estimates from the [survey and photographs](../SOURCES.md), fitted to the game's terrain.

Market Street, the footbridge and the North, West and South terminals lead into the same raised concourse. The building spans the El, so the rail filter keeps this footprint and the building uses walls with openings instead of a solid perimeter. `Rebuild.deckAt` handles those approaches. The hole in the crossing and the stairs down to the island use the same coordinates as `Metro.move`. The first lesson changes to boarding at the bottom. Lyle’s 104 transfer follows the same signs. Westbound trains unload here. Board an eastbound train on the north side for 15th Street.

## Rebuild and check

    cd raw/rebuild
    python metro_survey.py SCRATCH
    python metro.py SCRATCH
    cd ../..
    python -m http.server 8172 --bind 127.0.0.1
    node raw/rig/metro.cjs
    node raw/rig/terminal69.cjs

metro.cjs walks every street stair to its platform and back, checks a full timetable for jumps and close trains, then rides from 8th to 2nd Street. PART=0/3, 1/3 and 2/3 run it in three parallel parts. `?start=el15`, `el46`, `el5` and `el63` open on a platform.
