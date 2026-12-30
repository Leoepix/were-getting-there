# dox branch map rebuild

**We're Getting There · Philadelphia map development**

This branch rebuilds Philadelphia underneath the game. Our first goal is a city that feels right to walk through, with recognizable blocks, connected roads and credible changes in elevation. Once the map is reliable, we plan to bring the original game systems back in stages. The current entry point is a playable map inspection build. Quests, traffic, saves and transit simulation are inactive.

## Run the build

From the repository root, run `python3 -m http.server 8172 --bind 127.0.0.1` and open [Philadelphia](http://127.0.0.1:8172/). The generated map pages are included. No GIS downloads or Blender installation are needed to play.

Use **WASD** to move, **Shift** to sprint, and drag to look. Press **F** for freecam, then **E/Q** to climb or descend. Press **G** to teleport, enter coordinates or toggle overlays. Press **M** for an aerial view while walking.

| Inspect | What to look for |
| --- | --- |
| [Parkway](http://127.0.0.1:8172/?view=parkway) and [Winter Street](http://127.0.0.1:8172/?view=winter) | Sunken I-676, crossing decks, bike lanes and ramp transitions |
| [River interchange](http://127.0.0.1:8172/?view=merge) and [30th Street](http://127.0.0.1:8172/?view=station) | Highway clearance, riverbanks and stacked rail and road surfaces |
| [South Philly](http://127.0.0.1:8172/?start=italian) | Rowhouses, market awnings and corner shops |
| [Old City](http://127.0.0.1:8172/?start=third) | Historic brick, warehouse bays and storefronts |
| [Center City](http://127.0.0.1:8172/?start=offices) | Office lobbies, masonry buildings and towers |
| [West Philly](http://127.0.0.1:8172/?start=walnut) | Porch fronts, apartments and commercial corridors |
| [Trial: Clarion Street](http://127.0.0.1:8172/?start=clarion) | South Philly rowhomes modeled on their real outlines |
| [Trial: Hazel Avenue](http://127.0.0.1:8172/?start=hazel) | West Philly porch twins modeled on their real outlines |
| [Trial: City Hall](http://127.0.0.1:8172/?start=cityhall) | Full-size City Hall with walkable archways and courtyard |
| [Trial: One Liberty Place](http://127.0.0.1:8172/?start=liberty) | Full-size tower, crown and spire |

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
