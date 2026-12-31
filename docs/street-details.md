# Street details (phase 5)

Traffic signals, stop signs, street names, streetlights and utility poles all over the city, from the city's own records. `/?nostreet` turns it off, `/?start=18th` opens 18th and Walnut, which also has bins, racks, a shelter and bike docks.

## Roads can keep changing

Nothing is stored at a final spot. `map/street` only says where the city recorded a pole and which junctions have signals. When a tile is built, `js/street-place.js` looks at the road the map has at that moment and

- moves each pole to the nearest free sidewalk, 0.3 to 1.6 m back from the kerb, along the kerb if a wall, tree, track or stair is in the way, and turns it to face the road;
- finds the corners of each junction from its arms and pavement, and hangs signals, stop signs and names there;
- leaves out what has no free spot within a few metres.

So a road fix needs no rebuild here. `raw/rig/street-details.cjs <port> move` shifts the roads and checks that everything follows.

## Files

- `js/street-place.js` decides where things stand. `js/street-details.js` has the models and draws what is near: one instanced draw per kind, plain versions from 45 m on.
- `map/street/poles/<page>.bin`, `map/street/junctions.bin`: about 630 KB for the city, written by `raw/street/pack.py`, which describes the format.
- `map/street/<page>.json`: the furniture of the 18th and Walnut corner, written by `raw/street/place.py` (needs `fetch.py` first).

Rebuild after new city data: `python3 raw/street/poles.py SCRATCH all`, then `python3 raw/street/pack.py SCRATCH`. Node ids and street ids are those of `map/network.bin`; run `pack.py` again if that file gets new ids.

Checks, with the repo served on 8172: `node raw/rig/street-details.cjs 8172 city0` (then `city1`, `city2`, `move`, `cost`; they can run side by side).

## What is real and what is not

- From records: every pole and its type, which junctions have signals, all-way stops or neither, which have mast arms, one-way directions, names, block numbers.
- By the city's standards: colours, mounting heights, which way a signal faces, two name assemblies at a signal and one elsewhere.
- By rule: who stops at a junction without signals (the records only say "conventional", so the smaller street stops), arm lengths, 60 second timing with a green wave, wires between wood poles, transformers.
- Guessed: the outlines of the lights.

## Not done

- Past the city line only signals and the names at them are drawn ([traffic.md](traffic.md)). There are no records of poles, streetlights or stop signs there.
- Streets on their own bridge get no poles or signals. That includes Cottman Avenue over Roosevelt Boulevard.
- Highway lights with no kerb beside them are left out.
- Bus stops and Indego stations: [buses.md](buses.md). Details that stood in their way were moved. Hydrants: only 954 are mapped in the whole city.
