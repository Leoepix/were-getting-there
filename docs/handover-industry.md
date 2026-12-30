# Handover: ports, industry and decks

For the next agent. State of December 30, 2026, evening. What the parts are and how the data is made is in [industry.md](industry.md); this file is what is done, what is left and how to carry on. The rest of the build: [handover.md](handover.md), [airport.md](airport.md).

## Done

| What | Files |
| --- | --- |
| Ports (Packer, Tioga, Southport, Navy Yard), tanks, ships, cranes, substations, chemical plant | `js/industry.js`, `map/industry.json`, `raw/industry/` |
| 228 pier decks in place of the city's fake "PIER" buildings | the same |
| Factory roofs, stacks, silos, signs | `js/works.js` |
| 53 garages you can walk up through, by the ramps or by a stair with a door on every level | `js/parking-decks.js`, `map/parking.json`, `raw/industry/parking.py` |
| City trees kept off docks, containers, tanks, lamp masts and garage driveways | `clearTrees` in `js/industry.js`, `init` in `js/parking-decks.js`. The tree files themselves were not touched |

Hooks in shared files: `js/rebuild.js` (`stream`, `indoors`, `footing`, `move`, `start`, `boot`, start spots), `js/blocks-rebuild.js` (`pavement`, `build`), script tags in `index.html`.

## Left

1. Sheds fill Piers 3, 5 and 9 and Navy Yard Piers 4 and 5, so their decks are a ledge around a building.
2. Rooftop pieces on factories have no colliders. A mill's water tank can pass through a sawtooth roof.
3. The ground west of the Navy Yard dry dock is jagged. It was before this work.
4. The Olympia, Becuna and Moshulu at Penn's Landing are not modelled. The owner asked to leave landmarks alone.

## Checks

Serve with `python3 play.py` on 8172, then, no more than four at once:

    PART=0/4 node raw/rig/industry.cjs      (also 1/4, 2/4, 3/4, solid, speed)
    node raw/rig/parking-decks.cjs 0 2      (also 1 2)
    node raw/rig/parking-stairs.cjs         (every stair, street to roof and back)
    node raw/rig/airport.cjs
    node raw/rig/buildings.cjs

Known failures that are not from this work: `parks.cjs` ends with "227 !== 0" (tree colliders left after leaving a park), the same on the branch before the merge.

`industry.cjs` lists dock 215 at (1988, 979) as closed. It isn't: walked by hand it can be boarded from the Penn's Landing deck. The test looks for a way on in the wrong place.

Speed with and without this work, software renderer: Packer 47 and 70 ms, Southport 69 and 67, Tioga 40 and 53, Penn's Landing 85 and 82, City Hall 104 and 100. The parked imports hide ground that costs more to draw than they do, so removing cars makes Southport slower.

Nothing here has been tried in Safari or on a real graphics card.

## Traps

- A footprint named "PIER ..." in capitals is a deck. "Pier 82" in mixed case is a real shed.
- The survey still has the SS United States, the Navy Yard carrier and cranes where they stood that day. All three have moved.
- A camera inside a building sees window frames hanging in the air: walls are one-sided.
- `CityTrees.list` is wrapped twice, so call it through the object, not a saved copy.
- After changing `map/industry.json` by hand, make the same change in `raw/industry/`, or the next run undoes it.

## Questions for the owner

- None yet.
