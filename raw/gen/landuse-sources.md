# Commercial land update — data and repeatable bake

Snapshot collected 2026-12-29. Map coordinates are the game's existing WGS84
projection (scale .3, origin 39.9524, -75.1636). Data is offline: no live calls
or keys are needed at play time.

| Public layer | Fields used | Records |
|---|---|---:|
| [Philadelphia zoning base districts](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Zoning_BaseDistricts/FeatureServer/0) | code | 29,220 |
| [Philadelphia existing land use](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Land_Use/FeatureServer/0) | c_dig1, c_dig2desc, c_dig3desc; categories 2, 3, 4 | 39,477 |
| [Philadelphia commercial corridors](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Commercial_Corridors/FeatureServer/0) | corridor_type | 279 |
| [Philadelphia Parks & Recreation properties](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PPR_Properties/FeatureServer/0) | property_classification, ppr_use, official_name; PARK, WATERSHED_PARK, CONSERVATION | 379 |
| [Montgomery County municipal zoning](https://gis.montcopa.org/arcgis/rest/services/Zoning/Montgomery_County_Municipal_Zoning/FeatureServer/11) | Name, Code, Type, Municipality, Category; game envelope | 1,750 |
| [Lower Merion Township parklands](https://services.arcgis.com/9eV9C7208z1qn7rs/arcgis/rest/services/TwpParklands/FeatureServer/0) | NAME, ActOrPass | 48 |
| Existing `raw/parks.json` | OpenStreetMap mapped leisure=park only | 253 |

OpenStreetMap data © OpenStreetMap contributors ([ODbL](https://www.openstreetmap.org/copyright)).
County and city GIS fields/categories are classified for gameplay; zoning is a
permission, not a guarantee of a business. Existing nonresidential use and the
game's existing shop-name evidence override zoning. Outside these municipal
layers, existing neighbourhood generation remains a fallback. No improvised
tree sites outside mapped parks. Cemetery, sports, hardscape, incomplete OSM
rings and park holes are excluded from the woodland mask; protected natural
areas receive denser woodland, municipal park squares and smaller parks
remain sparse. Park boundaries are rasterized on six game-unit cells
(~20 m real), conservatively inset, with runtime crown and clearance checks.

Rebuild (Python 3.11+, Pillow, NumPy):
```sh
python raw/gen/fetch-landuse.py /tmp/philly-landuse
python raw/gen/landuse.py /tmp/philly-landuse
```
The generated `js/land-grid.js` stores a deflate-compressed row-major sparse
grid. `LandUse.load()` decodes it during the game's existing asset load. The
building update reuses existing lot slots/footprints; it does not change the
road or track data, rebuild individual real-life architecture, populate
enterable businesses, or change minigame locations.
