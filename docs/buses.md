# Buses, bus stops and Indego stations

SEPTA's network of December 2026, not the one of February 21, 2027 (the owner's choice).

| What | Code | Data | Check |
| --- | --- | --- | --- |
| Buses on their routes, boarding, the panel | `js/buses.js` | `map/buses.bin` | `raw/rig/buses.cjs` |
| Bus models | `js/buscars.js` | | `raw/rig/buscars.cjs` |
| Stops, signs, shelters | `js/bus-stops.js` | `map/street/busstops.bin` | `raw/rig/bus-stops.cjs` |
| Indego stations | `js/bike-share.js` | `map/street/indego.json` | `raw/rig/bike-share.cjs` |

`/?nobuses` and `/?nobikes` turn them off. "Show, Buses" in dev mode only hides them.

## In the game

- Stand at a stop: the panel lists the next buses, and one that comes stops for you. Walk in through an open door, front or back. Walk out the same way.
- On board: E rings for the next stop. At the very front, E takes the wheel (`js/operator.js`). F is super speed, as on trains, and blows up vehicles in the way (docs/driving-trains.md).
- Dev mode, tab Trains: ride any route, or skip to the next bus or stop. Go to lists every stop and station. The city map (G) shows routes, stops and stations once you zoom in.

## How it works

- A bus nobody sees is only a number: where it is follows from the clock and the buses an hour in SEPTA's timetable, at each hour of the day. It isn't tied to single printed departure times.
- Nobody waits for the timetable: a second after you stand at a stop, `bring()` puts the bus due next on its route just out of sight (round a corner, behind you, or 300 m off) and it drives in, straight to you. Lines take turns, three at a time at most, each again 35 seconds after it left. Only lines that run at this hour come. `/?waits` keeps the real waits. Check: `raw/rig/short-wait.cjs`.
- Within 470 m of the player a bus gets a body and is driven: speed for the bend ahead, red lights, whatever stands in its way (the player, cars, people crossing, trolleys, other buses), and stops. It pulls out of its lane to the kerb at a stop.
- It stops where somebody waits, where the player asked, and at a third of the other stops. People get on and off; they are `Crowd` people with `held:1`.
- Riders and people waiting: at most 30 together, only within 70 m.
- Heights come from the finished roads (`busheights.cjs`), then each wheel looks for the real surface near that height. If a road is rebuilt higher or lower by more than about a metre, bake the heights again.
- `Buses.reset()` goes wherever `Trains.reset()` goes.

## Rebuilding map/buses.bin

Scratch folder first in each command; all scripts are in `raw/rebuild`. Needed after streets are moved, not after houses or details.

1. `busnet.py`: streets past the city line (Overture).
2. `busmatch.py`: SEPTA's lines onto the street network.
3. `buslanes.py`, `busshape.py`: the lane and the bends.
4. `buspack.py <scratch>`: stops and buses an hour. Needs `tt.js`, which is `js/timetable-data.js` from `main`.
5. `busheights.cjs <out> <port> <part> <parts>`: three parts side by side take about 40 minutes.
6. `busheights.py <scratch> <the parts>`, then `buspack.py <scratch> <scratch>/heights.json`.

## Real and estimated

- From records: routes, stops, their order, direction names, buses an hour, Indego station places and dock counts.
- Bus sizes: New Flyer's sheets. Doors, windows and seats are estimates.
- Which routes get long buses is an estimate from how often they run. SEPTA's real long buses are Nova; ours has the New Flyer's shape.
- Routes 59, 66 and 75 are trackless trolleys, with two wires over their lane. No wire poles or switches.
- Shelters: 105 on record, 526 placed at the busiest stops by rule, so that the city's total is right.
- The sign layout and which routes count as frequent are estimates.
- Route 310 is not in the timetable we have, so its hours are a guess.
- Indego: 272 of "more than 325" stations are in the data. The look isn't checked against photos.

## Not done

- Stops on bridges have no pole. 120 of about 16,560 calls found no stop along the route.
- Routes are cut where our map ends.
- 51 places where the measured height jumps (a road over another, a step in a road) are evened out into a slope, so a bus may float or sink there. The largest: route 44 at (-3075, -6019), 441 at (-182, -668), 310 at (2170, -22370), 442 at (-6368, -12157). `busheights.py` lists them.
- Routes 445 and 450 come back from their last stop unseen: SEPTA only runs them one way.
- Tight corners: 917 of 22,880 junction bends pass closer than 1.3 m to a curb, so a bus may cut it.
- Buses don't run in multiplayer sync: each player has their own.
