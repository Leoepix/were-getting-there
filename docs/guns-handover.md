# Guns: handover

Branch `claude/project-thread-apezev`, from `dox-branch-map-rebuild` at e0de778c. Written 2026-12-31, 2 AM Eastern.

The owner's list: flames for the flamethrower; rockets must explode on the ground instead of passing through it; bullets seen leaving the muzzle while hits are still decided from the eyes; the arrow leaves the bow and is strung again; the weapon wheel must equip what is clicked; real recordings for guns without their own (**do not touch the Rust sounds**: ak-*, rocket-*, headshot, hitmarker); every gun is racked **every time** it is taken out, also on a weapon switch. No pull requests, no force pushes, nothing to `main`. Quick tests only.

| Item | Where | State |
| --- | --- | --- |
| Sounds | `js/gun-sounds.js`, `audio/sfx/gun-*.wav`, `raw/sound/guns.py`, `SOURCES.md` | done |
| Racking on takeout | `js/gun-sounds.js` | done; every takeout, the AK uses its own `ak-ready.wav` |
| Wheel | `js/weapon-wheel.js`, end of `css/guns.css`, `check()` in `js/rebuild.js` | done |
| Flames | `Flames` in `js/gun-effects.js` | done |
| Bow and crossbow | `Bows` in `js/gun-effects.js` | done |
| Bullets and rockets from the muzzle | `streak`, `bullets`, `barrel`, `launch` in `js/guns.js` | done |
| Rockets and the ground | `floorHit`, `shell` in `js/guns.js`, `Rebuild.deckAt` | streets and highways tried at 30, 60 and 144 fps; `shell` (station walls and tracks) NOT run, tests were stopped by the owner |

Tried in Chromium before `shell` was added: every gun hits, wheel, sounds play, pictures. Safari not tried; nobody has listened to the sounds. The owner tests from here.

Causes found: the wheel's middle panel lay over the six inner guns and took their clicks. The ground test for flying things started half a metre ahead, further than a rocket moves in a frame, and only knew the floor the player stood on.

`claude/project-thread-v23dq8` (XP and gun skills, another account) also changes `js/guns.js` and is not merged. When it is, `Arms.ray` clashes: keep its `strike`, `pierce` and `bounce`, and this branch's `streak(from, end, w, stick)`, where `from` null means the muzzle.

Test: `node raw/rig/guns.cjs` with `python3 play.py` running.
