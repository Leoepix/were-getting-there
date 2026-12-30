# South Philadelphia facades

The rebuilt city's south sector uses the same projected building polygons and heights as every other sector. A tile belongs to the south when its center has z greater than the absolute value of x, in metres from City Hall. Building positions within the tile guide style selection. Existing walls and exposed edges define where details attach, including multiple street faces on corner lots.

[South styles](../js/south.js) use the shared architecture atlas and the existing instanced detail pool. Narrow, low buildings use brick and close window spacing. Upper bays, bracket spacing and painted trim draw on the original game's [Blender front pieces](../raw/blender/come85.py) and [Town palette](../js/town85.js). Selected corner shops have striped awnings. Warehouse faces have a steel parapet, loading bays, impact guards and flashing. A long warehouse wall gets at most nine intermediate piers. All added pieces remain within the measured wall width and roof elevation.

The building source records geometry and approximate height. It does not identify architectural styles. The warehouse, civic and sports complex treatments are inferred from location, height and footprint area. Individual houses, stadium structures, waterfront operations and shop uses still need site verification. Decorative details do not change collisions.

## Checks

Run `node --check js/south.js`. The initial numerical sweep exercised 32,000 combinations of height, wall width, kit, seed and entrance location. It checked repeatability, valid instance dimensions, horizontal containment, roof limits and handling of the industrial entrance override. Street-level review should cover narrow rows around the South Philadelphia start, larger buildings near the Delaware waterfront, and the transition from housing to the sports complex.
