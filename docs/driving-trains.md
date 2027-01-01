# Driving trains and super speed

Brought over from the original game (js/cab.js, `Game.drive`). Everything is in `js/operator.js` (`Operator`). Buses are not in here.

## For the player
- In the first car of any train or trolley, E takes the controls. W is power, S or Space the brake, H the horn. Stop within 5.5 m of the mark and the doors open by themselves; within 1.2 m is a perfect stop. E hands the train back.
- Running past a stop by 7 m skips it. At the end of a line the train changes ends and the player drives back.
- F held on board is super speed, 3.6 times as in the original, riding or driving. A short tap keeps it on until the next tap. Off a train, F is still freecam, and the Freecam button works on board.

- At super speed any vehicle blocking your way blows up: cars, police, tanks, other buses, trolleys and trains. It brings no police and no XP, and it can't hurt you on board.

## How it works
- `js/clear-way.js` (`ClearWay`) looks 5 to 32 m ahead along the route itself, farther the faster you go, so oncoming lanes and the next track are spared. `Buses.way`, `Trains.way` and `Metro.way` give the places ahead. A blown up bus or train stays away for half an hour of the timetable. While `Operator.swift` is on nothing you ride brakes for vehicles. A bus still stops for people, red lights and stops.
- Trains are placed by the clock alone. Super speed runs the clock of all of them faster (`Operator.tick` in Rebuild's frame), so they keep their distance. It drops to normal while the land around is still loading.
- `Metro.wheel()` and `Trains.wheel()` return a handle for the train the player rides: `o` (where it is), `first`, `after`, `away`, `limit`, `ahead`, `move`, `turn`, `release`. A bus needs the same members to be drivable.
- While driven, that train ignores its timetable. After `release` it follows it again, some minutes late or early (`base`), until the player is 900 m away; then it is back on time.
- A driven or late train can meet others on its track. One in front holds it back (`ahead`). Any other that would touch it is not drawn (`meets`).
- Speed limits are the timetable's own (`limits` in js/rail-plan.js, `cap` in js/metro.js) plus 12%, as in the original. The train slows by itself for curves and the end of the line. Pull and brakes are about a quarter stronger than the timetable's.
- `unfold` in js/metro.js drops 45 m of track points near Huntingdon where map/metro.bin doubles back on itself. Every El train used to jerk back there.

## Express trains

`js/express-city.js` (`Express`) reads SEPTA's own weekday timetable in `js/express-data.js`. A Regional Rail train that the timetable lists as an express around this hour runs through the stations it skips. It keeps the local's times where it stops, so trains still don't meet on one track: on the way out it runs ahead and waits, on the way in it leaves later. The Broad Street Express (B2) only runs in its real hours, 5:47 to 10:30 AM and 1:32 to 6:51 PM.

Signs, the station board and the rider's line say Express, a toast lists the stations it passes, and a pillar on the platform has the timetable (E). Dev mode, tab You, Express trains: get on one. Check: `node raw/rig/express.cjs 8172`.

## Check
`node raw/rig/operator.cjs 8172 El,B1` drives real stops on the lines named, one of each kind without a list. Run several at once with one line each.
