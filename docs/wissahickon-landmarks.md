# Wissahickon landmarks

Teedyuscung on Council Rock, Toleration on Mom Rinker's Rock, Gorgas Cave, Historic RittenhouseTown and the Environmental Center. The covered bridge and all trails belong to `js/wild-places.js` and `js/wild.js`.

| File | What it does |
| --- | --- |
| js/wild-landmarks.js | Places the statues, rocks and cave, and what the player stands on there |
| js/wild-houses.js | RittenhouseTown's buildings, drawn on their survey outlines |
| map/parks/landmarks.bin | Their shapes, from `python3 raw/parks/landmarks.py` (8 seconds) |
| raw/parks/landmarks.json | Ground to keep free of trees and loose rocks |

Look at them (after `http://127.0.0.1:8172/`):

- Teedyuscung: `?cam=-4857,64,-12844,-.93,.1`
- Toleration: `?cam=-3104,56,-9184,-1.37,-.05`
- Gorgas Cave: `?cam=-4219,34.5,-10098.5,-.58,.04`
- RittenhouseTown homestead: `?cam=-2222,36,-8538,.3,-.15`

How it works:

- `WildPlaces.MARKS` calls each builder by the name in `map/parks/wissahickon.bin`. Without `js/wild-places.js` nothing here is drawn.
- Rocks grow out of the map's own ground, so run `landmarks.py` again after the terrain there changes.
- `Wild.floor` is wrapped: a height grid holds the player up on the rocks, and stops them walking in from the side.
- The cave is a real tunnel. `Stations.holes` is wrapped to open the land's mesh inside it, up to the roof only.
- In `js/wild-houses.js`, `AT` ties a survey outline's id to a builder, a front-left corner and the direction of its front. Walls block the player by the survey outline, not the drawn shape.

What is a record and what is a judgment: see SOURCES.md. Toleration's pose, and the shape of its rock, have not been checked against a photo.
