# City sounds (1:1 map)

Asked for on January 1, 2027: the map was silent, because the first game's `atmosphere.js` runs from `Game.step`, which this map never calls. `js/city-sound.js` replaces it here; `atmosphere.js` is no longer loaded by index.html. It also held back the music of the closed rooms (dungeon, vaults, side stories), which plays again now.

## What you hear

| Sound | Follows |
| --- | --- |
| Traffic, highway roar, four passing cars, one bus with its air brakes | The cars and buses that are there (`Traffic.a`, `Buses.live`), their speed and distance |
| Trains: roar, rumble, joints in the rail on the El, squeal in tight curves | `Trains.now`, `Metro.trains` |
| Voices | How many people are near (`Crowd.a`, `Riders.a`) |
| Wind, leaves, water, fountains, crickets, katydids | The ground within 60 m (`GroundCover`), park fountains, the hour |
| Robins, cardinals, sparrows, pigeons, crows, gulls | Daylight, grass and trees, open water |
| Far horns, sirens, dogs, a truck backing up, a dirt bike, jets, train horns, a church bell at 9, 12, 3 and 6 | Chance, by neighborhood and hour |
| Station hum, drips, the next train in the tunnel | Being below the street |
| Rain, and rain on the roof | The weather |

A car, a bus, a train or a building round you makes the street quieter and duller. No far sirens sound while the police are after you, so one never gives a false alarm.

## Code

- `levels(scene, wind)` says how loud every loop is. Loops are all brought to the same loudness first, so its numbers compare. Change the balance there.
- `EVENTS` holds the single sounds: `every` is the average number of seconds between two, `w` how likely here and now.
- `MAKE` works the sounds out from sines and noise the first time they are needed. Only `audio/ambience/*.mp3` are recordings.
- It runs on its own timer, because the menus and minigames stop the game's clock. Silent in the menus, minigames, closed rooms and wherever `Snd.quiet` is set. Half as loud under the car radio, a party or speech.
- Volume: Esc menu and main menu, City sounds (`Hud.city`). The main Volume counts too.

## Check

`node raw/rig/city-sound.cjs 8172 - noon,night`, also `rain,woods`, `river,el`, `ride`, `subway,menu`, with `python3 play.py 8172` running. A folder instead of `-` saves a recording of each place. Checked on January 1, 2027 in headless Chromium: loudness, no clipping, 0.1 ms a look, ten looks a second. The balance was set by measuring and has not been heard by a person. Safari and phones are not tried.

Not in it: trains in the Broad Street tunnel heard from the sidewalk, echo between buildings by their real shape, footsteps, and seasons.
