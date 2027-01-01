# Wheelies and close passes (1:1 map)

`js/stunts.js`. The words, records and the feel come from the first game's `Cut` (js/moto8.js). They work on the motorcycle, the scooter, the dirt bikes and the quads, as they did there. Cars and the golf cart don't score.

- **Wheelie:** hold Space above 7 mph. Near the balance point, tap to stay up. Hold on and you go over: the run and most of your speed are gone. S brings the front wheel down. Space is no handbrake on these any more; S brakes.
- **Close pass:** above 21 mph, get past a vehicle with less than 1.35 m between you. Oncoming, between two cars, and on one wheel pay more. Waiting at a light pays half. Each vehicle counts once in 20 seconds.
- **What counts:** traffic, police cars on the move, buses and trolleys. Parked cars never do, and neither does riding close behind somebody.
- **Pay:** everything adds to one score. After 3.4 seconds without a pass or a wheelie it is paid out, a dollar for 14 points, $300 a run at most, plus what the Hustle skill adds. Hitting something loses it. Eight records pay cash and XP once (`GO` in moto8.js, `XP` here).
- Saved in `Game.save.stunts`.

Different from the first game: the $300 limit, as at the car meets, because there is much more traffic here; XP for the records; no extra speed during a long run; and going over costs no health and doesn't damage the bike. Riders are never thrown off.

Test: `node raw/rig/stunts.cjs 8172 wheelie`, and the same with `passes` and `crash`, with `python3 play.py 8172` running. The balance and the pay are guesses that nobody has played yet.
