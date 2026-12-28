# Philadelphia vehicles — car and radio update

Original procedural models with game-tuned performance, not manufacturer-certified simulations.

- Nissan Altima (2018): common traffic and parked sedan, FWD.
- Dodge Charger and Challenger R/T Scat Pack: RWD muscle cars, heavier and traction-limited.
- Jeep Grand Cherokee Trackhawk: AWD SUV, urban and affluent-neighborhood traffic.
- Chevrolet Corvette C8 Stingray: infrequent rich-neighborhood traffic and parked cars, RWD.
- Polaris Slingshot R: open three-wheel road vehicle, radio-equipped.
- Yamaha Raptor 700R and Honda TRX450R: four-wheel ATVs, off-road grip and road-physics jumps.
- Honda CRF450R and Yamaha YZ450F: dirt bikes with the existing wheelie controls, wheel animation and terrain-crest airtime.
- Riding horse: free-to-mount North Philly curbside spawns (up to four), animated gait and hoofbeat audio, no car radio, engine or wheelie score.

The real-life cars use individually shaped low-poly bodywork and cockpit geometry, steering wheels, moving gauges, and the existing working in-car radio. The ATV and dirt bikes stay open, with handlebars; horses have a riding view and reins. Open vehicles display riders in chase view; moving ATV/dirt-bike/Slingshot traffic uses simplified seated rider geometry. No photos or scanned assets included.

## Find and test
Normal dealers have new five-vehicle lineups. Altimas, muscle cars, and specialty vehicles also spawn in the street traffic pool; rare cars favor richer districts. The M3 remains in Main Line Motorcars. To try any model immediately, enter dev mode with F2 (or backtick), open the dev panel with T, then select Vehicles and Drive. Search for "horse" in the dev places tab to find available North Philadelphia spawns, walk up and press E to mount; E dismounts once stopped. The horse uses W/A/S/D, has no engine and cannot reverse or wheelie. Press V for chase view; K opens radios in equipped cars.

## Validation
Run `node raw/rig/fleet-test.cjs` from the repo root. Verifies all 11 authored meshes and LODs, wheel/leg rigs, dealer stock, powertrain profiles/acceleration, mock horse spawns, road restrictions and neighborhood rules using the actual bundled Three.js and geometry builder. All changed scripts syntax-checked. The second bodywork pass rebuilds the seven reference vehicles with unique body profiles, wheel openings, glazing, lights, fascias, wheel styles, and separate dash layouts. It includes a widebody Charger, quad round-light Challenger, seven-slot Trackhawk, angular mid-engine C8, V-grille Altima, and two distinct sport ATV fairings with exposed suspension. The original dirt bikes, horse and Slingshot are retained. Front/side/rear mesh previews have been inspected; full browser gameplay and Mac performance checks remain outstanding; dirt-bike horizontal motion continues to use the original bike controller, with crest airtime layered onto it.
