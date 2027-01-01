# Heavy Rotation, the recording studio

North Broad Street, just south of Girard Avenue, in place of a made-up record shop. It is on the quest list (L) and the big map. Walk in through the door; nothing loads.

- **The desk** (E): six rows (kick, snare, hats, rim, low, high), 16 steps, 60 to 180 BPM. Name a beat and save it, load it, change it, delete it. Up to 40 are kept in the saved game.
- **In the studio a beat keeps playing** when you close the desk. The meters move with it and the ON AIR sign is lit. The window to the live room stops it or plays your last beat. Leaving the building stops it.
- **The phone's Studio app** is the same desk with the same beats, without the speakers, and has a button that puts the studio on your map.
- The engineer has something to say. There is no reward, as in the first game.

## Code

- `js/studio-city.js`, `StudioCity`: the place, the room and the people. It is kind `S` of `js/store-kinds.js`. `DOOR` picks the building; `Stores.swap` turns its shop into the studio.
- A kind with `build(U, put, look)` furnishes its whole room itself instead of getting shelves and a counter. It has to set `U.folk` and `U.guns`.
- `js/soundstage.js`, `Soundstage`: the beat maker. `resume()` opens it with the beat that was on it, `again()` plays without opening it, `leave()` stops unless you stand in the studio.
- Beats are `save.beats`, checked by `Ride.FIELDS.beats` in `js/phone-city.js`.
- Dev mode, You tab, Beat studio: to the door, or straight to the desk.

The studio's own sign is only there while you are within about 27 m, like every shop's room. From farther away the building still says RECORDS.

## Test

`python3 play.py 8172`, then `node raw/rig/studio.cjs 8172 [picture folder]`.
