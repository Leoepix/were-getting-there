# Wissahickon landmarks

Teedyuscung on Council Rock, Toleration on Mom Rinker's Rock, Gorgas Cave, Historic RittenhouseTown and the Environmental Center. The covered bridge and all trails belong to `js/wild-places.js` and `js/wild.js`.

| File | What it does |
| --- | --- |
| js/wild-landmarks.js | Places the statues, rocks and cave, and what the player stands on there |
| map/parks/landmarks.bin | Their shapes, from `python3 raw/parks/landmarks.py` (8 seconds) |
| raw/parks/landmarks.json | Ground to keep free of trees and loose rocks |

Look at them (after `http://127.0.0.1:8172/`):

- Teedyuscung: `?cam=-4857,64,-12844,-.93,.1`
- Toleration: `?cam=-3104,56,-9184,-1.37,-.05`
- Gorgas Cave: `?cam=-4219,34.5,-10098.5,-.58,.04`

How it works:

- `WildPlaces.MARKS` calls each builder by the name in `map/parks/wissahickon.bin`. Without `js/wild-places.js` nothing here is drawn.
- Rocks grow out of the map's own ground, so run `landmarks.py` again after the terrain there changes.
- `Wild.floor` is wrapped: a height grid holds the player up on the rocks, and stops them walking in from the side.
- The cave is a real tunnel. `Stations.holes` is wrapped to open the land's mesh inside it, up to the roof only.

What is a record and what is a judgment: see SOURCES.md. Toleration's pose, and the shape of its rock, have not been checked against a photo.
