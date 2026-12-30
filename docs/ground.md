# Ground surfaces

Every tile's ground is painted from a 50 cm grid of surface classes. The grid says what is there; a shader says what it looks like up close. Heights, collision, road shapes, base colours and markings are untouched. `?oldground` shows the earlier flat colours. Streets are meshes of their own above this ground ([shared road surfaces](highway-phase.md#shared-road-surfaces)); they get the asphalt grain, not the grid.

## What comes from data

| Surface | Source |
| --- | --- |
| Roadway, sidewalk, parking lot, driveway, alley, pool, track ballast, concrete slab, outline and position | City Impervious Surfaces 2015 |
| Grass, bare ground or paving where that survey says only "vegetated" | City Land Cover 2018 |
| Ball fields, courts, running tracks, playgrounds, golf, wetland | OpenStreetMap |
| Runways, taxiways, aprons | Airport airside pavement |
| Land past the city limit | ESA WorldCover 2021, 10 m |

## What is inferred

- **Under trees.** The land cover sees the canopy. Closed canopy in open space, or over 4,000 m² elsewhere, gets a woodland floor. Other trees stand on the grass around them.
- **Lawn, yard or rough grass.** By land use: houses get garden grass, parks lawn, vacant and industrial land rough grass.
- **Concrete slabs** are a patio behind houses, a plaza at offices and institutions, worn yard paving at industry. Driveways and alleys are concrete.
- **Parking lines.** The lots are surveyed, the lines are not. Stalls of 2.7 by 5.4 m with 6.3 m aisles are fitted to each lot's outline and islands. Lots under 220 m² get none.
- **Buildings in the 2015 survey but not on our map** become cleared ground.
- **Riverbanks** get a strip of mud where vegetation meets the water.
- **Colours, cracks, patches, slab joints, dry spots, court and track colours.** No court lines are drawn.
- **Curb line.** The survey's roadway can reach a metre or two past the City's curb line, which the game draws. `verge` gives such strips, 0.73 km² in all, to the ground beside them.
- **Paving on slopes too steep to walk** is drawn as a plain concrete wall. The height grid makes such slopes where a real wall stands.

The surveys are from 2015 to 2018, so newer buildings and parks can stand on older ground. The survey layers sit 0.2 m east and 0.88 m south of the map; the generator shifts them. That was measured by matching building outlines in six districts.

## Put right by hand

`byHand` in `js/ground-cover.js` holds outlines where the survey's "lot" or the fitted stalls are wrong. Fitted rows whose middle falls inside one are dropped. `to` changes lot cells to another surface (every cell with `all`), `rows` lays stalls where they really are. The first four were read off the City's 2025 aerial, by 30th Street Station:

- PennDOT's fenced work yard inside the I-76 ramp loop: yard paving, no stalls. OpenStreetMap has no parking there either.
- The wedge between that ramp and I-76: gravel and dirt.
- Amtrak's paved yard north of the Cira garage: cars park there, but no stalls are painted.
- The parking deck beside the garage is real (OpenStreetMap way 333367700) and the yard tracks run on underneath it. Its rows follow the cars in the aerial.
- The Autopark under the Ben Franklin Bridge (OpenStreetMap way 797145959). The bridge hides it from above, so the survey had street and sidewalk there. The outline is OpenStreetMap's; the stall layout is a guess.

## Files

- `js/surface-detail.js`: `SurfaceDetail`, asphalt, concrete and curb detail in world metres for any material. It adds grain, patches, cracks, slabs and joints over the colour and markings already there. It knows nothing about tiles, so a road mesh can use it: `SurfaceDetail.apply(material, {kind:'asphalt', angle})`, or `SurfaceDetail.copy(MAT.vc, {...})` when the material is shared. `kind` is `auto` (by colour), `asphalt`, `concrete` or `curb`. `angle` is the street's direction in radians. `turn` names a vertex attribute holding it instead; 20 added to it means no repair patches there. `edge` names a vertex attribute holding metres from the curb, for the dirty gutter.
- `js/ground-cover.js`: `GroundCover` loads and decodes the pages, lays the first coat on each tile's canvas, and builds the tile's material. Half alpha on the canvas marks ground; rails and water painted over it are opaque. `finish(group, t)` puts the detail on meshes by name: `Street surface`, `I-676 markings`, `Road bridges`, `I-676`, curbs, the Ben Franklin Bridge and the station roads. Those that use the shared `MAT.vc` get a copy, so buildings, the El and street furniture never change. It must run before `Metro.clip`. `GroundCover.at(x, z)` names the surface at a spot. Colours are in the `looks` table.
- `map/ground/U_V.bin`: one 1024 m page. 65 offsets, the stall rows, then 64 tiles of 256 by 256 classes, arithmetic coded with the odds in `odds.bin`. `outer.bin` is the land past the limit. About 16.5 MB together.

## Rebuild

Unpack the downloads listed under "Ground surfaces" in SOURCES.md into `SCRATCH/dl/imp`, `lc`, `lu` and `air`. Save the Overpass answer to `raw/rebuild/surface.ql` as `SCRATCH/dl/osm/osm.json`. Then:

```sh
python -I raw/rebuild/surface_prep.py SCRATCH
for i in 0 1 2 3 4 5 6 7; do python raw/rebuild/surface.py SCRATCH $i 8 & done; wait
python raw/rebuild/surface.py SCRATCH pack
```

It needs numpy, scipy, shapely 2, rasterio, pyogrio and pyproj, about 3 GB of disk and ten minutes. Finished pages in `SCRATCH/work/grids` are skipped; delete them after changing a rule.
