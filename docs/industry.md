# Ports, piers and heavy plant

Container yards, cranes, ships, tanks, chimneys, water towers, substations, pier decks and one chemical plant, standing where the city's 2022 laser survey found them. `js/industry.js` holds the models and streams them; `map/industry.json` says where they go; `raw/industry/` makes that file. `?noindustry` turns it all off and gives back the old outlines.

## Fake buildings
The city files pier decks and terminals as building footprints with names in capitals ("PIER 318" is the whole of Packer Avenue Marine Terminal). The map used to draw them as buildings, one of them 42 hectares and 18 m tall. Every footprint whose name starts with `PIER` in capitals is a deck: it goes in `omit` and is drawn as one. A name in mixed case ("Pier 82") is a real shed and stays. Footprints of tanks are left out the same way.

## map/industry.json
Metres on the map's grid, x east, z south; angles in degrees from x towards z, headings of cranes and the goliath in radians.

| Key | Each entry |
|---|---|
| `omit` | footprint ids not to draw as buildings |
| `decks` | height, kind (`port` `timber` `park` `wild` `float`), name, outline, holes, points on the shore where the deck comes down to the bank |
| `tanks` | x, z, radius, height of the wall, roof (0 cone, 1 dome, 2 floating), top |
| `chimneys`, `towers`, `masts` | x, z, height |
| `columns` | x, z, height, radius |
| `racks` | x, z, angle, height |
| `subs` | heading, fence outline, [x, z, kind] of each piece |
| `cranes` | x, z, heading of the boom, `sts` or `tower`, size, 1 if the boom is up, half the distance between its rails |
| `goliath` | x, z, heading, span, height |
| `ships` | bow x, z, stern x, z, beam, kind |
| `stacks` | x, z, angle, how many high, 1 for a 20 ft box |
| `cars` | x, z, angle |

To add something, put it in the script that makes its list, or by hand in `raw/industry/finish.py`, and run that script again. A new kind needs a drawing function in `KIND` that takes the builder, the entry and a list for its solids `[x, z, half width, half depth, angle, bottom, top]`.

## Rules
- `finish.py` drops anything that would stand on a street or an open track (`clear.py`). Rails do run between the legs of the quay cranes, as they do at Packer.
- Racks and columns are kept only on dry ground beside the plant's own buildings: the scan can't tell a pipe rack from a line of trees.
- Ships lie where they lay on the day of the survey. The liner SS United States (Pier 82) and the aircraft carrier at the Navy Yard are in the scan but have left since, so they are not drawn. The refinery is gone too; only tanks that still stood in the survey are here.
- Colors, the ships' upper works, substation gear and the shape of each water tower are judgment, not survey.
- Work is done in 128 m cells: plant within 740 m, containers 640 m, cars 400 m, solids within 90 m, 3 ms a frame.

## Factories

`js/works.js` adds sawtooth roofs, stacks, silos, dust collectors, rooftop bins and invented company signs to the buildings the city records as factories, and to about 60% of large industrial warehouses. Pieces stay inside the building's own outline. `?noworks` turns it off. Rooftop pieces have no colliders.

## Parking decks

`js/parking-decks.js` turns 53 recorded garages into decks with ramps, open sides, stalls and a usable roof. Layouts are in `map/parking.json`, fitted to the real outlines by `raw/industry/parking.py`; the layouts inside are made up. Stair towers are solid. The airport's garages are left to the airport model. `?noparkingdecks` brings back the closed boxes.

## Look and check

- Start spots: `?start=packer`, `tioga`, `southport`, `racestreet`, `pennslanding`, `chemical`, `parkingdeck`. A factory from above: `?cam=-4330,62,1520,-2.356,-0.328`.
- `PART=0/4` to `3/4`, `solid` and `speed` with `raw/rig/industry.cjs`; `raw/rig/parking-decks.cjs 0 2` and `1 2`; `raw/rig/parking-stairs.cjs` climbs every garage stair.
- Checked in headless Chromium only, not in Safari.
