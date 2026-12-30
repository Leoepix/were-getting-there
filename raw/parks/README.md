# Mapped park detail

Not used by the game yet.

`parks.json.gz` holds all 507 city park properties with what is mapped in each: areas (lawns, garden beds, plazas, courts, playgrounds, water, woods), lines (paths with surface, steps, walls, hedges, fences, streams) and points (benches, lamps, bins, statues with name, artist and material, gates, trees). Coordinates are map metres, as in the 1:1 map.

1. `python3 raw/trees/plan.py <scratch>` downloads the city's park outlines
2. `python3 raw/parks/fetch.py <scratch>` downloads the mapped detail
3. `python3 raw/parks/collect.py <scratch>` writes `parks.json.gz` and prints counts
4. `python3 raw/blender/park_build.py "Rittenhouse Square" out.glb` builds one park in Blender

Totals: 584 km of paths and steps, 1,445 benches, 1,437 lamps, 1,245 sports courts and fields, 374 playgrounds, 188 artworks. 25 parks have nothing mapped. Some parks repeat a name, and the builder takes the first match.

Guessed by the builder, not mapped: path widths where none is given (2.6 m), wall and hedge heights, plants in the beds, and lamps wherever a park has none mapped, Rittenhouse included. Trees come from the city inventory (`raw/trees`). Statues are simple shapes that have not been checked against photographs.

Sources: park outlines from the City of Philadelphia through PASDA. Everything else is OpenStreetMap data through Overture Maps release 2026-12-16.0, © OpenStreetMap contributors, Open Database License (ODbL). `parks.json.gz` stays under the ODbL, and the game has to credit OpenStreetMap.
