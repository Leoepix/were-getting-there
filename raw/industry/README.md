# Making map/industry.json

Needs Python with numpy, scipy, shapely, pyarrow, pyproj and laspy (with lazrs). Every script takes `--scratch DIR`, a folder for downloads that stays out of the repository. In this order:

1. `get.py base infrastructure -` : Overture's piers, tanks, water towers, substations
2. `osm.py` : the river front from the OpenStreetMap API
3. `piers.py` : city footprints named PIER
4. `dsm.py NAME` for each name in its `BOX` : 1 m height rasters from the laser survey, about a minute each
5. `facts.py` : the map's own outlines and water; again whenever `map/` changes
6. `decks.py`, `cargo.py` : pier decks; containers and cars
7. `place.py` : tanks, chimneys, towers, substations, masts, columns
8. `finish.py` : cranes and ships (read off the scan by hand), the last checks, and `map/industry.json`

`clear.py` knows the streets and tracks. `boxes.py` finds boxes of a set size in a raster.
