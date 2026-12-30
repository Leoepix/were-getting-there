# Homes and buildings past the city line

420,447 buildings: 351,170 homes, 69,277 others. They add 8.2 MB to `map/suburb` (12.8 to 21.0 MB) and no other download except one script.

## Sources
- Outlines and measured heights: Overture. Outlines under 14 m2, canopies and tanks are left out.
- Storeys, occupancy and the number of homes under one outline: USACE National Structure Inventory (NSI), one point a structure. Address points count the homes where the inventory does not.
- Land use and town: DVRPC 2023. Trades (church, bank, gas station and so on): Overture places inside the outline.

## What is measured and what is judged
| | From a record | Estimated |
|---|---|---|
| Is it a home? (outlines, before cutting) | 344,754 | 6,416, from land use and size |
| Storeys of a home | 292,227 from parcel records | 11,974 copied from the nearest recorded home, 17 from the census |
| Height of a home | outline measured | 267,146 moved over 1 m to fit the recorded storeys (the source averages the roof and runs low); 10,491 had no height |
| Kind of other building | 37,059 from inventory, land use, map class or places | 32,231: 31,821 small outlines with no record are garages or sheds, 410 guessed |
| Height of other buildings | the rest | 12,079 had none, 8,502 raised to fit their storeys, 33 malls held to 12.9 m |

- **Age is never a home's own.** The inventory gives the median year of the census block group, and 1938 means "1939 or earlier". Where the median is 1946 to 1957, part of the two-storey homes are drawn as older.
- **The style is always judged**, from storeys, that year, size, attachment and town (`style()`). The inventory does not mark split-levels in these counties: 36,440 are inferred from era and size. Colours and materials are chosen within a style.
- 22,065 outlines covering several homes were cut at even widths into 69,044.
- A roof shape is judged; Overture has very few.
- Streets, decks and tracks: 59 buildings dropped, 5,219 trimmed, 46 large ones parted.
- 44,262 buildings stand over 30 m from a street or behind another; the wide wall toward the nearest street is their front.

## How it is drawn
- `raw/rebuild/suburb/buildings.py` writes `buildings.pkl` for pack.py. A home's look is in the zone field of its use as `~name`. Run `buildings.py nsi` once first.
- `Models.claim` takes every `~` home with a string id; `HomeTypes.draw` reads the name. Rows (airlite, porchrow, worker, italianate, modern) use the city's code as it is.
- `js/suburb-homes.js` draws what stands alone or in pairs: ranch, split, cape, house, colonial, manor, foursquare, twin, halves, newer. Colours, windows, doors and steps come from `HomeTypes.LOOK` and `Rowhomes.parts`. An outline is read as up to four rectangles, each with its own walls and roof. An outline that is not made of rectangles gets one of equal area, while its collider keeps the survey's shape.
- Attached `colonial` rows after 1968 go through `suburb-homes.js` too, with shut party walls.
