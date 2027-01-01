# Willow Grove

The mall on the site of the old amusement park, the two stores beside it, and the lots from Old Welsh Road to York Road. `?start=willowgrove` stands in the lot in front of the carousel; the map has Willow Grove under Areas. `?nowillow` turns it off.

## Files
- `js/willow-grove.js` `WillowGrove`: store fronts, signs, doors (`SIGNS`, `DOORS`: text or width at a point on a wall), the carousel, footbridges, and per 128 m tile the parked cars, lamps and canopies near the player.
- `map/suburb/willow.json`, written by `raw/rebuild/suburb/willowgrove.py` (its first lines say how). Parts of the mall, ground areas, stall rows, trees, lamps, shops the survey lacks, and the garage's floor plan.
- `raw/rebuild/suburb/hand/willow-base.json` (highest ground at each part's walls) and `willow-garage.json` (the survey's outline) were read in the running game. After a change to `map/suburb` heights run `node raw/rig/willow-grove.cjs 8172 bases` and save what it prints.

It joins in through `OuterLandmarks.load` and `place`, `GroundCover.rows`, `SuburbTrees.list` and `ParkingDecks` (a plan's `gaps` open the roof's wall where a footbridge lands).

## Real and judged
- From OpenStreetMap: outlines, where each store is, doors, footbridges, aisles, islands, footways.
- Three storeys on a hill: the carousel's door and the garage roof are on the top floor (99 m), the doors by the garage on the lowest (88 m). Store names follow the tenants listed in 2026.
- Judged: colours, piers, door fronts, lettering, roof heights, skylights, the look of the carousel (the real one is inside the door, here it stands under the canopy outside it), stall width, how full the lots are, trees and lamps. No photograph could be downloaded to check them.

The stores can't be entered.

Check: `node raw/rig/willow-grove.cjs 8172 check`.
