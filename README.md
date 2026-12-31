# dox branch map rebuild

**We're Getting There · Philadelphia map development**

This branch rebuilds Philadelphia underneath the game. Our first goal is a city that feels right to walk through, with recognizable blocks, connected roads and credible changes in elevation. Once the map is reliable, we plan to bring the original game systems back in stages. The current entry point is a playable map inspection build. Quests, traffic, saves and transit simulation are inactive.

> **wish-dox:** this branch joins the 1:1 city with the full game from `main`. Start it with PLAY.bat, `node server/server.js --local` or `python3 play.py`. The controls are the game's own (**P** pauses and lists them, **M** is the map, **`** is dev mode). The map tools described below (freecam, report, aerial view) are at `/?maponly`, the original map at `/classic.html`.

**Picking up the work?** Read [the handoff README](PHILLY-REBUILD-README.md) for the goal and rules, [the to-do list](PHILLY-TODO.md) for everything left, then [the handover](docs/handover.md) for what is done, what is broken and what to check.

## Run the build

From the repository root, run `python3 play.py` and open [Philadelphia](http://127.0.0.1:8172/). The generated map pages are included. No GIS downloads or Blender installation are needed to play.

Use **WASD** to move, **Shift** to sprint, and the mouse to look. The first click or key press hands the mouse to the game; **Esc** gives the cursor back, and a click on the city takes it again. Press **F** for freecam, then **E/Q** to climb or descend. Press **F** again to be put down where you flew. Press **G** for the city map: scroll or pinch to zoom, drag to move, click a street or station to go there. Its buttons show transit lines, bike lanes and more. Press **M** for an aerial view while walking.

Press **R** to report something that looks wrong. The game freezes a picture of the view; click the problem to mark it, add a note if you like, and press Enter. `play.py` saves the picture, a `.json` with the position, street, object and version, and a line in `log.md` to the folder `issue-reports` beside this repository (`--reports FOLDER` picks another). Each entry has a link that opens the same view. Reports stay out of Git. A plain file server still runs the game, but then the two files download instead.

| Inspect | What to look for |
| --- | --- |
| [Parkway](http://127.0.0.1:8172/?view=parkway) and [Winter Street](http://127.0.0.1:8172/?view=winter) | Sunken I-676, crossing decks, bike lanes and ramp transitions |
| [River interchange](http://127.0.0.1:8172/?view=merge) and [30th Street](http://127.0.0.1:8172/?view=station) | Highway clearance, riverbanks and stacked rail and road surfaces |
| [South Philly](http://127.0.0.1:8172/?start=italian) | Rowhouses, market awnings and corner shops |
| [Old City](http://127.0.0.1:8172/?start=third) | Historic brick, warehouse bays and storefronts |
| [Center City](http://127.0.0.1:8172/?start=offices) | Office lobbies, masonry buildings and towers |
| [West Philly](http://127.0.0.1:8172/?start=walnut) | Porch fronts, apartments and commercial corridors |
| [Clarion Street](http://127.0.0.1:8172/?start=clarion) | South Philly rowhomes with marble steps |
| [Hazel Avenue](http://127.0.0.1:8172/?start=hazel) | West Philly porch twins |
| [Washington Square](http://127.0.0.1:8172/?start=colonial) | Colonial homes with shutters and dormers |
| [Rittenhouse](http://127.0.0.1:8172/?start=brownstone) | Brownstones with tall stoops |
| [North Philly](http://127.0.0.1:8172/?start=northphilly) | Italianate rows and new infill |
| [Fishtown](http://127.0.0.1:8172/?start=fishtown) | Workers' rows beside new builds |
| [Northern Liberties](http://127.0.0.1:8172/?start=infill) | New townhouses |
| [Cobbs Creek](http://127.0.0.1:8172/?start=porches) | Two-story porch rows |
| [Northeast](http://127.0.0.1:8172/?start=northeasthomes) | Airlite rows and capes |
| [Fairmount](http://127.0.0.1:8172/?start=fairmount) | Three-story rows |
| [City Hall](http://127.0.0.1:8172/?start=cityhall) | Walkable archways and courtyard |
| [One Liberty Place](http://127.0.0.1:8172/?start=liberty) | Gabled crown and spire |
| [Two Liberty Place](http://127.0.0.1:8172/?start=twoliberty) | Its shorter sibling |
| [Art Museum](http://127.0.0.1:8172/?start=artmuseum) | Temple fronts and the steps |
| [Comcast Center](http://127.0.0.1:8172/?start=comcast) | Notched glass tower and winter garden |
| [Comcast Technology Center](http://127.0.0.1:8172/?start=comcasttech) | Stepped tower and lantern |
| [BNY Mellon Center](http://127.0.0.1:8172/?start=mellon) | Lattice pyramid |
| [PSFS Building](http://127.0.0.1:8172/?start=psfs) | Rooftop sign, red at night |
| [Independence Hall](http://127.0.0.1:8172/?start=independence) | Steeple, arcades and wings |
| [Christ Church](http://127.0.0.1:8172/?start=christchurch) | Brick church and steeple |
| [Cira Centre](http://127.0.0.1:8172/?start=cira) | Cut-corner glass tower |
| [Office towers](http://127.0.0.1:8172/?start=towers) | Center City from above, looking north |
| [Shops](http://127.0.0.1:8172/?start=shops) | Storefronts with signs and awnings |
| [Strip mall](http://127.0.0.1:8172/?start=stripmall) | One-story shops in the Northeast |
| [Old mill](http://127.0.0.1:8172/?start=mill) | Brick factory with steel windows |
| [Apartment block](http://127.0.0.1:8172/?start=apartments) | Brick mid-rise |
| [Italian Market](http://127.0.0.1:8172/?start=italianmarket) | Shops along 9th Street |
| [South Street](http://127.0.0.1:8172/?start=southst) | Shops near Front to 8th |
| [52nd Street](http://127.0.0.1:8172/?start=fiftysecond) | West Philly shopping street |
| [East Passyunk](http://127.0.0.1:8172/?start=passyunk) | South Philly shopping street |
| [Chestnut Hill](http://127.0.0.1:8172/?start=chestnuthill) | Shops along the trolley tracks |
| [Kensington Avenue](http://127.0.0.1:8172/?start=kensington) | Shops under the El |

## Design decisions

- Start with real footprints, approximate heights, street alignments and LiDAR terrain at meter scale. Allow small local adjustments where survey samples would create impossible slopes, disconnected ramps or clipping.
- Keep upper and lower surfaces independent. Check crossings from street level and below, including the collision surface, markings, curbs and rail clearances.
- Preserve party walls, alleys, yards and real open space. Investigate missing footprints and incorrect model sizing before filling a gap. Keep street-facing detail on both sides of corners.
- Use assessed building type to guide architecture. The **Building use** and **OPA zoning** overlays cover the pilot area. Zoning describes permitted uses. Assessments can be stale, and a mixed-use record does not confirm a current shop. Unknowns need review.
- Reuse facade parts that fit actual walls. Audit older Blender assets for dimensions, origin, collision and performance before importing whole models. Reserve custom models for recognizable buildings with distinctive silhouettes.

## Roadmap

| Phase | Status and next milestone |
| --- | --- |
| 1. Geographic foundation | In place. Stream terrain, water, real footprints and the street network across the city. |
| 2. Transportation | Playable baseline. Bridges and ramps follow surveyed heights. Continue checking bridge seams, and fit rail bridges to the same survey. Resolve rail and building overlap at 30th Street by modeling the lower station and yard. |
| 3. Architecture | Four district pilots underway. Compare rendered blocks with source footprints, verify commercial corridors and building ages, add landmark overrides, then expand neighborhood coverage. |
| 4. Landscape | Add optimized Blender trees and parks. Defer grass until performance is measured. |
| 5. Street detail | Add signals, signs, lighting, street furniture and pedestrian detail. |
| 6. Movement | Validate routes before enabling vehicles, pedestrians and transit. |
| 7. Gameplay | Reconnect interiors, missions, progression and saves to the new coordinates. |
| 8. Citywide review | Test representative routes, streaming boundaries, frame time and memory. Record remaining defects with coordinates and a camera angle. |

## Verification and references

With the local server running and Playwright plus Chrome available, run `node raw/rig/station-link.cjs` for the southern I-76 joins, `node raw/rig/corridor.cjs` for the Vine Street crossings, `node raw/rig/ramps.cjs` for ramps and bridge approaches citywide and `node raw/rig/districts.cjs` for pilot footprint counts and map controls. Review the screenshots too. Successful walking tests cannot rule out visual gaps.

The ground is painted from the City's surface survey and land cover: roads, sidewalks, parking lots, yards, lawns, woods and riverbanks. See [ground surfaces](docs/ground.md).

See the [map build guide](docs/rebuild.md), [data sources](SOURCES.md) and [original game overview](README-original-game.md). Keep development isolated on this branch until integration is explicitly approved.
