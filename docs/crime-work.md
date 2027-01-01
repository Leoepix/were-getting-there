# Tire runs, clinic escorts, car theft and the pulse box

Four pieces of the original game on the 1:1 map. Each is one file, loaded after `woods-party.js`.

Checked by script only. Nobody has played them by hand, so difficulty, pay and XP are guesses.

## Tire runs: `js/tire-runs.js`

Nunzio's yard is on Essington Avenue. Talk to him, pick a load and take his van. Park at the spot, get near the back and press E for each tire, then get 300 m away to be paid.

| Dump | Tires | Pay |
| --- | --- | --- |
| Penrose Ferry Road | 7 | $190 |
| Milnor Street | 8 | $260 |
| End of Allegheny Avenue | 9 | $300 |
| Hog Island Road | 12 | $420 |

- A night run pays a quarter more.
- People and cars that can see you fill a meter. When it is full somebody calls 911. You still get paid once the patrol cars have lost you.
- The pile stays on the street. Go back and haul it away for a smaller sum.
- The Allegheny pile lies in the roadway, because no free spot beside that road was found.
- Places are in `YARD` and `DUMPS`. Saved in `save.dump`: `pile` (tires lying there) and `runs`.

## Clinic escorts: `js/clinic-escorts.js`

Callowhill Women's Health (Spring Garden Street) and Spruce Hill Family Clinic (Spruce Street), both invented names on real walls. They are not the walk-in clinics in [diseases.md](diseases.md), and have no room inside.

- By day only. Three patients, one at a time: walk beside each and stay between them and the protesters. Shouting wears their nerve down; left alone, they go home.
- Pays $20 per patient each time they are walked in, with a bonus the first time.
- Places are in `SITES`. Saved in `save.escort`: `best` and `walked`.

## Car theft: `js/car-theft.js`

Parked cars now need the original timing games: the lock, the wires, then the starter. They stand along the city's streets ([street-parking.md](street-parking.md)), in garages and in the Willow Grove lots.

- The first theft is easy. After that a missed lock makes noise, and an alarm can bring a 911 call.
- Walking away gives up. Your own cars just open. Taking a car from a driver in traffic works as before.
- It uses `Steal` in `js/cars.js`; `CarTheft.needs(near)` says whether a car has to be broken into.

## Pulse box

It came with the phone: `js/streetapps.js` and `boxes()` in `js/phone-city.js`, see [phone.md](phone.md). It gives speed and distracts the crowd. The original's other reward, a full BOO meter, has nothing to fill, because this map has no BOO meter.

## Testing

`python3 play.py 8172`, then `node raw/rig/crime-work.cjs 8172 tires,clinics,theft,pulse [folder for pictures]`. Each part also runs alone. The dev panel (T, You) has buttons for all three.
