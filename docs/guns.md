# The guns

The original game's 21 guns and the HMLMG on the 1:1 map: `js/guns.js`. The guns, their numbers, sounds, recoil and first person hands are `js/arms.js`, the wheel `js/weapon-wheel.js`, recordings and racking `js/gun-sounds.js`, flames, bowstrings and arrows `js/gun-effects.js`, the models `js/meshesYard.js`, the recordings `audio/sfx`. All four are main's newest copies; `arms.js` only had its table of barrel lengths moved out so the third person gun can use it.

| Key | Action |
| --- | --- |
| Z | Weapon wheel: tap and click, or hold and let go on a gun. Z, Esc or right click closes it |
| H | Put the gun away, take it out |
| Left click, right click | Shoot, aim (scopes on the carbine and the Barrett) |
| R | Reload. With empty hands R still reports an issue; B always does |
| Scroll | Next gun |
| J | Three practice targets in front of you, again to clear them |

**As in the original:** damage, rate, spread, recoil, reload times, zoom, the AK, rocket, hit and headshot recordings, muzzle flash, tracers, damage numbers, bodies that fall, blood, blast marks.

**New or different**
- An X on the crosshair for a hit: white, yellow for the head, red when they go down. The original only had the sound and the number.
- In third person the gun is in the player's hand, held low until used. The original didn't draw it there.
- Bullets go where the crosshair is, and sights line up with it.
- Hits are decided from the eyes; the tracer, rocket or arrow is drawn from the muzzle.
- Every gun is racked each time it comes out. Shooting cuts the sound short.
- An arrow leaves the bow and the next is put on the string.
- Most guns have a supplied recording (`raw/sound/supplied.py`), the rest use free ones. SOURCES.md lists both.
- Rockets, flares and arrows burst or stick on streets, bridges, platforms, and station walls and tracks.
- Every gun is there from the start and reserves never run out, until shops and pickups are back.
- The targets are Tow Crew stand-ins with an enemy's health at your level (docs/skills.md). One runs, none shoot, and they get up after 6 seconds.
- Buildings and poles stop bullets but don't break. Underground station walls (for bullets) and passing trains don't stop them yet. Shooting inside a moving train is not tested.
- People on the street can be shot and run away, and the police come (docs/npcs.md).

## For skills, enemies and dev mode

- `Guns.on('shot' | 'hit' | 'down', f)` reports the gun, its `kind` (handgun, shotgun, smg, rifle, bow, heavy), the body part, damage and distance.
- `Guns.bonus('reload', .8, 'handgun')` scales damage, reload, spread, recoil, magazine or rate, for one kind, for all, or for one gun with `['ak47']`.
- Something shaped like a person can be shot once it is in `Guns.marks` with `x, y, z, a, hp, up`, a mesh `m` and clothes `w`.
- `Guns.give(id)`, `Guns.equip(id)`, `Guns.targets()`, `Guns.trace(from, direction, range)`.

Test: `node raw/rig/guns.cjs`.
