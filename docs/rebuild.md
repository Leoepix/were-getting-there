# Philadelphia map rebuild

Run from this worktree with `python3 play.py`, then open http://127.0.0.1:8172/. The separate entry uses the game renderer, player state, geometry library and collision boxes. It never calls the old world generator or starts quests, traffic, transit simulation or saved rides.

Use WASD to walk, Shift to run, the mouse or arrows to look (Esc frees the cursor, a click on the city takes it back). G opens the atlas, drawn by js/city-map.js: scroll or pinch to zoom, drag to move. Its transit layer reads the same tracks and stations the trains use, so a new service in map/rails.bin shows up by itself; a new vehicle type needs a colour in COLOR and NAMES. Click near a street or enter latitude and longitude. Both methods pick the nearest local street segment within 550 m. The places the number keys used to jump to are in dev mode's Go to tab. The start query accepts winter, vine, love, south, north, northeast, east, west, yard or bridge. Add &aerial to a start query for a high view.

## Current scope

A single local metre grid spans Philadelphia County. 426 compressed pages contain 23,098 tiles. Each tile is 128 m across. The player keeps a moving neighborhood of pages loaded. The geographic database includes all 546,387 building IDs, including multipart footprints, and all 41,247 street features intersecting the boundary. The complete graph snapshot includes five additional street records outside it. Nine empty rail geometries are omitted. All 45,602 shared terrain edges match before local rail grading. Some tiles naturally have neither roads nor buildings. Data completeness is independent of rendered visibility.

The city layer uses painted road, curb, water, park and rail surfaces. Connected curb polygons with strong centerline support supply road shapes in 16,500 tiles. Other widths use street classes or narrow centerline fills. Terrain and road heights generally coincide. Building shells follow footprints and use approximate height in feet converted to metres, a 2.5 m minimum and a 30 ft default where height is missing. Facades are inferred. Large roofs may span multiple streamed tiles. Windows, yard clearances and surface materials need further visual validation.

The Vine Street cut has independent deck and lower triangles between local x = -1096 and 824. Street bridges have upper surfaces and separate soffits. Enter the lower roadway with 2. The western exit connects to the Schuylkill interchange. The eastern exit transitions back to painted road surfaces. Other interchanges, ramps, tunnels and bridge approaches still need individual elevation work. The east deck follows feature 13644 to the city limit with a fitted crest and one tower. It does not extend into Camden. Most railway lines remain ground markings. See [west](west.md), [north](north.md) and [south](south.md). Never merge graph endpoints by numeric ID alone. Vehicle routes, service patterns, water exclusion and citywide clearance validation remain outstanding.

## Rebuild and test

Use a trusted scratch directory outside the repo. Set R to the absolute path of raw/rebuild. The compiler uses Python, Shapely 2.1+, NumPy, rasterio, pyproj, Pillow and curl. The pickle intermediates must be generated locally. Save the Census ZIP from SOURCES.md as hydro.zip in scratch.

    python "$R/full.py" City_Limits Street_Centerline Rail Curbs PPR_Properties LI_BUILDING_FOOTPRINTS
    python "$R/dem.py"
    python "$R/prepare.py" City_Limits Street_Centerline Rail Curbs PPR_Properties LI_BUILDING_FOOTPRINTS
    python "$R/city.py" 0 1
    python "$R/paving.py"
    python "$R/atlas.py"
    python "$R/vine.py"
    python "$R/audit.py"
    python "$R/north.py" .

Keep map/station.bin and js/west-paths.js paired. These are separate inputs from the earlier city rail survey. Recheck feature IDs and profiles after any source refresh. With the local server running, Chrome and Playwright installed, run `node raw/rig/rebuild.cjs` from this worktree. Screenshots go to the operating system temp directory.

In dev mode (F2), press F to fly independently. WASD moves along the view, E rises and Q descends. The mouse looks. Press F again to put the player down below the camera, or at the nearest free spot when that is a building or the river. Sprint toggles fast movement on foot and in flight. Either Shift key also works while held.

## Order of the road scripts

`grade.py`, then `markings.py`, `under.py` and `bridges.py`, in that order. `markings.py` writes `map/markings/`; the last two write `map/under/`. None of them changes a terrain page. Always run `bridges.py` after `under.py`, because `under.py` rewrites the folder.

## Transport phase

The new street, bridge and rail layers supersede the original painted rail and road-only prototype described above. See [streets](roads.md), [highways](highway-phase.md) and [railways](rail-phase.md). The 13 regional shortcuts and 14 quick stops are on G or the live minimap. The gold arrow is the player, the cyan arrow is the free camera. Use the three map buttons to overlay bike lanes, road bridges and railways. Me centers the map on the player and All shows the whole city. Quick stops also support ?start=bike, ?start=i95, ?start=i76 and ?start=el. The Market Street steel supports are illustrative and limited to selected unobstructed sites.

To regenerate after the city pages, run in the same snapshot directory. Supply deck.npy for the measured controls. This is the prior survey's 1 m class 17 grid, indexed by east + 2050 and south + 1250, with missing cells marked NaN. Without the grid the compiler uses estimated profiles.

    python "$R/full.py" Bike_Network
    python "$R/transport.py"
    python "$R/joins.py"
    python "$R/routes.py"

The map overlays show mapped corridors, with painted and separated facilities distinguished from shared routes. The tracks layer omits underground alignments. Bridge classification comes from the source tags. Elevation between controls, abutments, some highway widths, columns and paint are estimates. There are still 7 rail and 4 road coordinates with multiple modeled elevations differing by over 40 cm after the endpoint pass. Some crossings require that separation. Further field review is needed before treating them as connected routes. This build has no dispatch or vehicle routing.

Run node raw/rig/regions.cjs to test map markers, overlays, all 13 regions and the new four walking starts. The highway checks include 45 m on each of the two inspection paths. Run node raw/rig/rebuild.cjs for the original 21st crossing, bridge, station and neighborhood smoke test.


## Vine Street and Schuylkill inspection

Use ?view=parkway, ?view=winter, ?view=portal, ?view=merge or ?view=station to start in freecam. F returns to the player. Run node raw/rig/corridor.cjs with the local server active to capture those views and check the trench, ramps and portal transitions. Images go to TMPDIR or /tmp. Review these images manually for visible seams and incorrect lane placement.

After rebuilding city and hydro data, run banks.py from the same source snapshot directory as atlas.py. Run vine.py after generating the network and terrain pages. The tidal river layer clips terrain triangles at the shoreline. The station quay, ramp profiles, painted transitions and western interchange include fitted geometry. Preserve the matching endpoints when changing a grade. Interchange.tieBanks runs before the contact index is built.
