# The guns

The original game's 21 guns and the HMLMG on the 1:1 map: `js/guns.js`. The guns, their numbers, sounds, recoil and first person hands are `js/arms.js`, the wheel `js/weapon-wheel.js`, recordings and racking `js/gun-sounds.js`, flames, bowstrings and arrows `js/gun-effects.js`, the models `js/meshesguns.js` (supplied, see below) and `js/meshesYard.js`, the recordings `audio/sfx`. All four are main's newest copies; `arms.js` only had its table of barrel lengths moved out so the third person gun can use it.

| Key | Action |
| --- | --- |
| Z | Weapon wheel: tap and click, or hold and let go on a gun. Z, Esc or right click closes it |
| 1 to 9 | A kind of weapon each: handguns, shotguns, submachine guns, rifles, bows, heavy, knives, bat and hoagie, things to throw. Takes out the one used last; again for the next of its kind. In the wheel too |
| 0 | Empty hands |
| H | Put the gun away, take it out |
| Left click, right click | Shoot, aim (scopes on the carbine and the Barrett) |
| R | Reload. With empty hands R still reports an issue; B always does |
| Scroll | Next gun |
| P | Attachments |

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
- A new game starts with the Broad Street 9, and with the pretzel and the hoagie for close by (`MELEE` in `js/friend-quests.js`, with the Slugger). Both are swung, three in a row, the third hits hardest. The other guns are bought in gun shops, a few in hardware, sports and pawn shops (docs/stores.md). A game saved before the shops opened keeps every gun. Reserves never run out.
- Dev mode hands out any gun: its weapon buttons, or All guns under Stores.
- Practice targets are in dev mode (tab You). They are Tow Crew stand-ins with an enemy's health at your level (docs/skills.md). One runs, none shoot, and they get up after 6 seconds.
- Buildings and poles stop bullets but don't break. Underground station walls (for bullets) and passing trains don't stop them yet. Shooting inside a moving train is not tested.
- People on the street can be shot and run away, and the police come (docs/npcs.md). Not for shooting during a fight the game started, and for 6 seconds after it: `FriendKit.combat()`. Killing a bystander or hitting an officer still counts.
- Cones, boots and other goons without arms and legs are hit as two boxes as wide as they are drawn (`Guns.hull`). Somebody closer than 2.5 m is aimed at where they stand.

## Attachments

New, not from the original: `js/gun-parts.js`, style `css/gun-parts.css`. The counter of a gun shop sells them, P opens the same screen anywhere to put them on and take them off. A part belongs to one gun for good.

| Part | Price | What it does |
| --- | --- | --- |
| Red dot | $90 | Clear dot, aims 25% faster |
| Holo sight | $140 | Ring and dot, slightly closer, aims 10% faster |
| 4x scope | $190 | Zoom, aims 25% slower. AK, SAR, LR-300, HMLMG |
| Suppressor | $240 | Nobody hears the shot, no flash, 8% less damage |
| Muzzle brake | $95 | 35% less kick |
| Choke | $70 | Shotgun pellets 30% closer together |
| Extended magazine | $85 | Half again as many rounds, reloads 12% slower |
| Longer shell tube | $75 | Two more shells in the Pump |
| Foregrip | $65 | 20% less kick, 15% tighter |
| Laser | $80 | A red point where the gun looks, 40% tighter without aiming |

- One part per slot: sight, muzzle, magazine, grip, laser. The prices and effects are a first guess in the table `PARTS`.
- Iron sights are as they were. The Carbine, Barrett and M4A4 keep their built-in optics and take no others. Bows, the Eoka, flare gun, flamethrower and rocket launcher take nothing.
- Parts show in the hands, in third person and on the screen. Guns on shop walls are the plain ones.
- A suppressed shot is also unheard by bank guards in a quiet heist. Hitting somebody in front of witnesses still counts. Crews on corners hear a suppressed gun within 14 m, until the Muffler perk of Sneak.
- To add one: a line in `PARTS`, a shape in `MAKE`, its id in `FITS` for each gun that takes it. Numbers go through `Guns.bonus(what, k, [gun], 'part')`, beside a perk for the same gun.
- Saved as `gunparts` (js/ride.js). Dev mode, You: Own them all.

Test: `node raw/rig/gun-parts.cjs`, with a file name at the end for a picture of every gun.

## Supplied models

The SAR, HMLMG, revolver, Custom SMG, AK, hunting bow, Eoka, MP5 and Thompson are supplied models. `raw/blender/guns_pack.py` turns them, puts the grip under the hand, thins them to 5,000 triangles or fewer and writes `js/meshesguns.js` and one picture per gun in `img/guns`. In the player's hands (`GunSkin` in `js/arms.js`) a gun has its picture, which loads the first time the gun is taken out. Everywhere else, `GUNM` draws the same shape with plain colours. The bow's string is left out of the model because `Bows` draws and pulls it; the arrow is still the one from `js/meshesYard.js`.

The Broad Street 9 is a supplied model with plain colours and no pictures: `raw/blender/gun_add.py` adds it to the same file, so run that again after `guns_pack.py`. Only the player has it. Officers and goons keep the old plain one, `GUNM.sidearm`.

To add one with pictures: a line in `GUNS` in `guns_pack.py`, then its barrel length in `MUZZLE`. If the stock fills the view when aiming, add the gun to the short list in `Arms.hold`.

## For skills, enemies and dev mode

- `Guns.on('shot' | 'hit' | 'down', f)` reports the gun, its `kind` (handgun, shotgun, smg, rifle, bow, heavy), the body part, damage and distance.
- `Guns.bonus('reload', .8, 'handgun')` scales damage, reload, spread, recoil, magazine or rate, for one kind, for all, or for one gun with `['ak47']`.
- Something shaped like a person can be shot once it is in `Guns.marks` with `x, y, z, a, hp, up`, a mesh `m` and clothes `w`.
- `Guns.give(id)`, `Guns.equip(id)`, `Guns.slot(0 to 9)`, `Guns.targets()`, `Guns.trace(from, direction, range)`.

Tests: `node raw/rig/guns.cjs`, and `node raw/rig/encounters.cjs` for shooting every goon and boss, the police and the two starting weapons.
