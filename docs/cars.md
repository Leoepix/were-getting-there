# Vehicles

The original game's vehicles in the 1:1 city: 35 models plus the patrol car. `/?start=cars` lines them all up on a lot by the stadiums, with their names. `/?nocarmodels` goes back to the plain boxes, `/?plain` leaves out the close-up versions.

## Driving

Any car can be driven, the parked ones in garages included.

| Key | |
| --- | --- |
| E | get in, get out (below 9 mph) |
| C | on foot: brings the car you last drove to the closest street |
| WASD, Space | drive, handbrake |
| Shift | boost, four seconds of it. It adds acceleration, not top speed |
| V, mouse | outside or driver's seat, look around |
| H | horn |

On motorcycles, dirt bikes and quads Space is a wheelie, not the handbrake: [stunts.md](stunts.md).

In dev mode the Vehicles tab puts any of the 36 in front of you or under you (docs/dev-mode.md). F (freecam) and every jump to another place leave the car where it is. The last 8 cars left standing stay, until a reload.

- `js/drive-physics.js`: engine, gears, grip, drifting, suspension. The same code as on `main`, with a few optional numbers in the profile.
- `js/car-specs.js`: top speed, 0 to 60 and grip of each vehicle. The engine is tuned by driving it in a straight line until it meets them, the first time a kind is used (about 0.2 s). Real cars have published figures (SOURCES.md) or, for the top speeds of the Charger, Challenger, Corvette, M3 and the off-road bikes, the generally known ones, not looked up again. Invented cars have those of a similar kind of car.
- `js/driver.js`: everything around it. `Driver.spawn(kind, {x, z, yaw, y, col, level})`, `place`, `call`, `swap`, `enter`, `leave`, `remove`, `Driver.cars`, `Driver.on`.
- `Rebuild.ground(x, z, y, level)` in `js/rebuild.js` says what holds something up at a height. Walking and driving share it.
- At speed the car looks ahead at least every half metre. A stretch that is still loading holds it for a moment, at the speed it had.
- Grass, earth, sand, rain and snow have less grip (`GRIP`).

## Files

- `js/car-models.js`: loads the models at start (about half a second) and draws parked ones. `CarModels.field([{k,x,y,z,a,c}])` takes any list of parked vehicles; call its `update(viewer)` as the player moves.
- `js/kit.js`, `js/real-fleet.js`, `js/m3.js`, `js/coachwork.js`, `js/patrol.js`: build the shapes, same code as on `main`. `MOTORS` in `js/cars.js` and `js/rides6.js` lists them.
- `js/meshescars.js` (1.5 MB): the close-up versions. `main` keeps them in the 5 MB `js/mesheshq.js` with trees, people and houses; `raw/blender/carshq.cjs` takes out the cars. Run it again when that file changes on `main`.

## Where they stand

- In the parking garages (`js/parking-decks.js`), in place of the box cars. The mix and the sizes are `STREET` in `js/car-models.js`. A long car sticks out into the aisle.
- Three levels of detail: close-up within 26 m and at most 14 at a time, plain to 45 m, 160 to 260 triangles beyond. A floor up or down counts as farther away.

Breaking into parked cars is in docs/crime-work.md, moving traffic in docs/traffic.md.

## Not done

- Trains and trolleys pass through a car, and the car through them. Repairs, refuelling and driving SEPTA's buses.
- Bicycles and the horses.
- Surface lots are empty. Cars along the streets: [street-parking.md](street-parking.md).
- The airport's garage roofs and drop-off lanes still have their own simple cars (`carShape`, `vehicle` in `js/airport.js`), and so do the lots in `js/industry.js`.
- Left on `main`: changes to walking people in `kit.js`, and to police and theft in `cars.js` and `law.js`. They need files this build doesn't have.

## Crashes

`js/car-crash.js`. The car's body is one box the size of the model, moved up to the first solid in its way, so speed can't carry it through a thin wall. The solids are the ones that stop the player on foot (`COL`), plus the outlines of homes that are still being built.

- A blow pushes and turns the car depending on where it lands. A corner that only catches the last 34 cm of something slips past it, which also covers loose joints between barrier pieces.
- Standing cars have a body and a cabin (`v.cols`, `v.col` is the first), so you can climb on the hood and roof. Hit one and it slides off, by weight. Cars from `CarModels.field` (garages, the lineup) turn into real ones when hit at 3 m/s or more; their solids need the tag `car` or `parked`.
- `v.hp` is 0 to 100: about 30 mph into a wall costs a fifth, 60 mph half, 110 all of it. Under 30 the car smokes and limps, at 0 it crawls. Body shops fix it ([bank-homes-cars.md](bank-homes-cars.md)). Above 22 m/s (49 mph) the driver is hurt too.
- `tyres` in the same file makes the smoke: a burnout (W and S together at a standstill), donuts, drifts and a handbrake slide. It comes off the driven wheels, thickens in the first second, and is dust on grass and earth.
- Water, ledges and holes have no wall: `advance` in `js/driver.js` looks at the ground under the middle and under the end that goes first.
- Not done: dents in the body, poles and signs that break, riders thrown off bikes.

## Checks

- `node raw/rig/driving.cjs 8172 basic`: get in, drive, brake, get out, every kind once. `highway` and `street` send a robot driver down real roads for a minute and list what it hits.
- `node raw/rig/dev-cars.cjs 8172`: the Vehicles tab with real clicks.

With the repository served on 8172: `node raw/rig/car-models.cjs` (sizes, noses, colliders, cars touching, drawing cost) and `node raw/rig/parking-decks.cjs 0 50` (walks one or two garages, which is enough for a change to the cars).
- `node raw/rig/car-crash.cjs 8172`: made-up walls at 7 to 250 mph, a bent barrier, a shoved car, a garage, trunks, I-95, the Ben Franklin Bridge, a pier, backing out, and walking round a car. `ONLY=walls,cars` picks parts.

## Company in the car

js/ride-along.js. Your partner from Bad Jawn Locater, your kids and any friend walking with you who is built from parts (`Mates`, js/friend-kit.js) get in when you do. They walk round the car, open a door, sit down and close it. The partner sits in front, kids in the back. They get out again when you do, and ride pillion on motorbikes, quads and scooters.

- The car stays put until they are in: about three seconds, four at most (`v.hold`, js/driver.js). In a timed job, a fight or with police after you, they are in their seats at once.
- The doors are cut out of the body while they are open (`cut`), and the body is whole again afterwards. Door edges come from `RealFleet.D[k].doors` where a car has them.
- With company the windows of the plain cars become see-through, and there is somebody at the wheel. A car driven alone looks as it did.
- The poses are codes -10 to -13 of `MAT.walk` (js/kit.js).
- Babies in a stroller, pets, friends drawn from picture sheets and anybody without a seat are out of sight on the way, as before. Bicycles have no second seat.

Check: `node raw/rig/ride-along.cjs PORT [picture folder]`.
