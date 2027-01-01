# Parked cars along the streets

Cars stand at the curb all over the city. `/?noparked` turns them off. Dev mode, World tab: None, Half, Normal.

- **Code:** `js/street-parking.js`. Nothing is stored in `map/`, so a road fix needs no rebuild here.
- **Where:** along the right-hand lane of every street in `map/traffic.bin`, and along the left one too where a street is one-way. A street is cut into places of 6 m.
- **When:** `js/street-place.js` looks at a tile's curbs, walls, tracks, bus stops and bike stations to set the poles. The same look is used here, two milliseconds a frame.
- **A place stays empty** in a traffic lane, on a bus's path, in a bike lane, at a bus stop (27 m before the pole, 12 m after), at an Indego station, a hydrant, a driveway or alley, on a crosswalk, on tracks, under El columns, near a corner, on a bridge, or where the curb bends.
- **Narrow one-way streets** have cars on the right only, and traffic keeps up to half a metre further left there (`aside`). Streets with less than about 5.5 m of roadway stay empty, and so do narrow ones with a bus.
- **Same car, same place.** Each place always has the same car. One that was stolen or wrecked stays away until a reload.
- **Quests** keep the curb free within 4 m of whoever stands there. A car put down by a job or an event takes the place of a parked one.

The cars are in `CarModels.fields`, so theft ([crime-work.md](crime-work.md)), crashes and explosions work as in the garages.

## Estimated

How full a street is (`full`), by how many buildings stand around: 92% of the free places near Center City and in dense rowhouse blocks, down to 30% where little is built. The mix of cars, the distances to corners and stops, and which narrow streets have cars are our rules, not the city's parking regulations.

## Not done

- Surface lots, and streets past the city line.
- Meters, signs, double parking, cars that park or leave, and changes by time of day.
- In a room, other players don't see which cars you took.
- Streets on their own bridges.

## Checks

With `python3 play.py 8172` running:

- `node raw/rig/street-parking.cjs 8172 "" -588,262 1000,2300`: every car near each place against lanes, bus routes, tracks, stops, bike stations, walls and each other; then breaking into one and hitting one.
- `node raw/rig/traffic.cjs 8172 cityhall 1000,2300`: `parked` is how many there are, then how often moving cars touched one in 90 seconds.
