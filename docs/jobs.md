# Jobs, deliveries and races on the 1:1 map

`js/city-jobs.js`. Names, words and pay are the original game's (`JOB85` in jobs85.js, `SHIFTS` in six.js, `courier.js`, `RACES` in cars.js), and so are the six job minigames. What needs streets, cars or people was written again for the real-size map.

## Playing it

- Every job and race is in the quest list (L) under Jobs and Races, and on both maps: green for a job, purple for a race. Go there and press E.
- **Six minigames:** pretzels on the Boulevard, gas in New Jersey, the crane, the mural, scrap, busking.
- **Three on foot:** dogs round Rittenhouse, a tour of Old City, crates on 9th Street. Getting in a car or on a train ends them.
- **Four driving shifts:** cab, ice cream, school bus, snack cakes. The vehicle is lent. Stop at the mark and hold still. Knocks, hard corners and hard braking spoil the ride. Leaving the vehicle for 15 seconds ends the shift.
- **Deliveries:** at the counter of any food stand. A nearby bag, as often as you like, and three courier routes that open one after the other.
- **Five races:** press E at the banner, in a car or on foot. On foot you get the car you last drove. The clock is the only opponent.
- The first shift of each day (700 seconds of play) pays half again. One star or more in all ten original jobs pays $800 once.

## Numbers that are first guesses

| What | Where |
| --- | --- |
| XP: 10 for finishing, 40 for each new star, 60 for each new medal | `XP` |
| Medal times: average 47, 37 and 27 mph, less where there are more lights (`v`) | `goals` |
| Seconds for a delivery or fare: metres by road divided by a pace, plus 45 | `ROUTES`, `SHIFT` |

## How it works

- `stop(x,z,r0,r1,used)` finds a place to pull up on the lanes of map/traffic.bin. `road()` measures the way there by street, so nobody orders from across the river. With `/?notraffic` it takes the nearest street instead.
- One job runs at a time, as a `Miss` (friend-kit.js). `Quests.errand` is where its beam and map pin point; it goes ahead of the place you follow and doesn't change it.
- A place in quests.js can have `build`, which returns what stands there, and `over`, whether it is all done.
- Saved in `Game.save`: `work`, `races`, `courier`.
- Race gates (`LANES`) are measured. After map/traffic.bin changes run `node raw/rig/races.cjs PORT` and paste what it prints.
- Dev mode, tab You, starts any of them.

## Different from the original

- Distances are real, so a race is 4 to 10 km and takes 4 to 12 minutes.
- The crane stands on Columbus Boulevard, because the original spot is under the Walt Whitman Bridge here.
- The rolling goals and the union card's place in the passport are not here.

## Checked

By script on 2026-12-31 (`node raw/rig/jobs.cjs PORT FOLDER IDS`): each one starts, runs to the end and pays, and all four deliveries do. The script jumps from mark to mark and ends the minigames itself. Nobody has walked or driven one, so times, pay and difficulty are untested.
