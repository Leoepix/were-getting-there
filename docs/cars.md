# Vehicles

The original game's vehicles in the 1:1 city: 35 models plus the patrol car. `/?start=cars` lines them all up on a lot by the stadiums, with their names. `/?nocarmodels` goes back to the plain boxes, `/?plain` leaves out the close-up versions.

## Files

- `js/car-models.js`: loads the models at start (about half a second) and draws parked ones. `CarModels.field([{k,x,y,z,a,c}])` takes any list of parked vehicles; call its `update(viewer)` as the player moves.
- `js/kit.js`, `js/real-fleet.js`, `js/m3.js`, `js/coachwork.js`, `js/patrol.js`: build the shapes, same code as on `main`. `MOTORS` in `js/cars.js` and `js/rides6.js` lists them.
- `js/meshescars.js` (1.5 MB): the close-up versions. `main` keeps them in the 5 MB `js/mesheshq.js` with trees, people and houses; `raw/blender/carshq.cjs` takes out the cars. Run it again when that file changes on `main`.

## Where they stand

- In the parking garages (`js/parking-decks.js`), in place of the box cars. The mix and the sizes are `STREET` in `js/car-models.js`. A long car sticks out into the aisle.
- Three levels of detail: close-up within 26 m and at most 14 at a time, plain to 45 m, 160 to 260 triangles beyond. A floor up or down counts as farther away.

## Not done

- Driving, stealing, traffic and police. The code for them is loaded but still made for the old roads.
- Street parking and surface lots are empty.
- The airport's garage roofs and drop-off lanes still have their own simple cars (`carShape`, `vehicle` in `js/airport.js`), and so do the lots in `js/industry.js`.
- Left on `main`: changes to walking people in `kit.js`, and to police and theft in `cars.js` and `law.js`. They need files this build doesn't have.

## Checks

With the repository served on 8172: `node raw/rig/car-models.cjs` (sizes, noses, colliders, cars touching, drawing cost) and `node raw/rig/parking-decks.cjs 0 50` (walks one or two garages, which is enough for a change to the cars).
