# Trees: handover

Shared by the four pieces of tree work: streets, Wissahickon woods, other parks, Wissahickon landmarks. Each keeps its own section. How the drawing works is in [parks.md](parks.md).

## Street, yard and lot trees

**Done and pushed (December 30, 2026).** 780,385 trees outside the parks: 281,122 within 5 m of a curb, 499,263 in yards, lots and cemeteries. `?nocitytrees` turns them off. Start at `?start=hazel` to see a street.

| File | What it does |
| --- | --- |
| `js/city-trees.js` | Loads the pages near the player, drops trees that ended up on a road, track, raised road or station stair, narrows crowns beside trains |
| `js/suburb-trees.js` | Draws them, together with the suburbs' own trees |
| `map/trees/street` | The packed trees. `map/trees/park` is the same format, for the other parks |
| `raw/trees/street.py` | Places and packs them |
| `raw/rig/city-trees.cjs` | Looks under and over every trunk at nine places, or at `x,z` places you name |

**Run the packer again** after streets or buildings change. The game already hides trees that land on a moved road; the packer puts them back at the new curb.

```sh
python3 raw/trees/landuse.py SCRATCH      # City land use
python3 raw/trees/inventory.py SCRATCH    # City tree list
python3 raw/trees/street.py SCRATCH       # about a minute, needs numpy, scipy, shapely 2
```

`SCRATCH` also needs `tops/` (trees found in the 2022 laser survey, from `raw/trees/lidar.py`) and `wild.json` (the outline js/wild.js plants). Neither is in the repo. The project's shared files hold all four inputs in `trees/`.

**Left**

- 14 of 3,250 checked trees touch a house or awning, because the model is wider than the building's outline. The check gave places for nine: (-577, 163), (-613, 450), (-541, 396), (-468, 294), (-4129, -2397), (-4944, -533), (9312, -10283), (9315, -10282), (9350, -10179). The fix belongs in the packer: more than 0.75 m between trunk and outline.
- Near (-7120, -9420), past the city line, about ten of the suburbs' own trees stand on a bridge deck. js/suburb-trees.js does not know that deck.
- 95,166 trees have the City's recorded kind. Other kinds are estimates, and twelve models stand for all species.
- Not checked: Safari, a real graphics card, and trunks anywhere but the nine places.

**Decisions for the owner:** none open.
