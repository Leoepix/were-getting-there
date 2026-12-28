# Drifting and takeover events (first pass)

## Driving
RoadDrive now tracks a persistent rear-slide state, signed slip angle, front and rear slip estimates and low-speed donuts. Handbrake, throttle, steering, surface grip, drivetrain and longitudinal load interact. RWD and AWD can sustain power slides; FWD can handbrake slide but cannot sustain a rear-powered donut. Release the throttle and unwind steering to recover grip; countersteering also reduces slide demand. Existing boost, suspension, airtime, collisions, engine audio and wheel rigs remain in use.

Keyboard controls are unchanged. In the game, W accelerates, A/D steer, Space is the handbrake, S brakes/reverses, Shift boosts. W+S spins the driven wheels when stopped. The drift HUD shows points, multiplier and angle during a slide. The bounded tyre-mark buffer leaves tracks on pavement without changing the road geometry.

## Gatherings
An initial event is scheduled after 75 seconds of eligible outdoor play; subsequent events occur every 180–300 seconds. One at a time, for 150 seconds. The selector samples crossing roads in the simulated grid near the player; a venue must have sufficient flat, clear space for the stunt circle and 56 spectator positions. Bridges, highway ramps, cuts, water and nearby tracks are avoided. A failed scene check reschedules rather than forcing an event into blocked geometry.

The event is marked D on the map. Walk or drive toward it to activate the scene. Two NPC stunt cars take turns displaying scripted drifting and burnouts; normal traffic yields around the perimeter. The crowd is rendered in eight instanced batches, does not replace the regular pedestrian pool, and spectators retreat visually if approached by a moving car. NPC stunt cars give the circle to the player rather than competing for the same space.

Drive a road car into the circle to participate. Controlled slip and donuts earn points and a combo multiplier; stationary burnout scoring is capped, collision or airborne movement interrupts scoring. A completed event awards up to $300 based on score. Best scores and event counts are stored with the local save. The first pass is solo-only; the normal driving physics also work in multiplayer, but shared stunt events and scoring are not synchronized yet.

## Test immediately
Enter developer mode (F2), open the menu (T), select World, and click **Start takeover at nearest intersection**. This bypasses the random timer and picks the closest eligible in-game intersection within 430 world units, including the one under you. The World tab shows both street names, neighborhood and remaining time for active or pending takeovers; the exact intersection label is not added to normal gameplay HUD or notifications. A map pin appears and the scene activates when you approach. End takeover cleans up the current event; end an active gathering before starting another. If no valid space is nearby, try a different in-game neighborhood. The controls are only available in developer mode and in outdoor solo play.

## Validation
Run:
- node raw/rig/road-dynamics.cjs
- node raw/rig/road-integration.cjs
- node raw/rig/takeover-test.cjs

All three passed in the test environment. The complete game script set, bundled model kit, terrain, and real road builder also loaded in a Node DOM mock; the candidate checker found suitable simulated intersections across multiple city districts. Full WebGL rendering, nearby streamed building clearance, spectator appearance, multiplayer replication, and performance on a real GPU remain unverified.
