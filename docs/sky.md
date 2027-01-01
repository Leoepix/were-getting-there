# The sky (paused, unfinished)

Asked for on January 1, 2027: volumetric clouds, pink and blue sunsets inspired by GTA 6, distant lights. Paused by dox3 the same day at 3:50 PM ET. Everything is on `claude/project-thread-pcstbi`, not on `dox-branch-map-rebuild`.

## Runs, first version

- `js/sky.js`: colours through the day, volumetric clouds, sun, moon, stars, ice clouds. It replaces `updateSky` and the dome's shader, and gives the haze on all built-in materials the colour of the sky behind it (`skyAt`, shared uniform `fogK`).
- Clouds are marched into a round picture of the whole sky, one of 64 squares a frame, so the cost stays small. `Sky.look('low'|'medium'|'high'|'ultra')` sets the quality.
- The clock in the new map stood still at 11:30 AM outside dev mode. On this branch daylight lasts 30 minutes and the night 10, as the owner asked (`Sky.DAY`, used in `js/rebuild.js`; the night's speed is in `updateSky`).

## Prepared, not drawn yet

- `raw/rebuild/skyline.py` writes `map/skyline.bin`: 1,174 buildings over 24 m, the crowns of six known towers, about 112,000 street lamps and 5,278 stretches of fast road for moving headlights. Its header explains the format. Nothing loads it.

## Left

1. `js/skyline.js`: far towers with lit windows, lamps, moving headlights, red lights on tall roofs. The detailed map ends about 560 m out and the haze hides everything past it. Hide each far building within about 420 m, where the real one stands. The camera's far plane (2200 in `js/rebuild.js`) must grow.
2. Set `defines.TALLFOG` on the building materials (`js/mason.js`, `js/architecture.js`) and the Ben Franklin Bridge, so tall ones rise out of the haze like the far towers.
3. Colours: daytime clouds too white and flat, sunset too pink in the haze seen from high up, night haze too light. The sun is often behind cloud at sunset. The river doesn't reflect the sky.
4. A button for the quality in the Esc menu. No automatic downgrade by default.
5. Measure the cost on a real graphics card; check indoor rooms, minigames, the dungeon, the opening film, rain and snow. None of that is tested.
6. SOURCES.md and the changelog.

Pictures: `node raw/rig/sky.cjs FOLDER [PORT] [VIEW@DAY[@WEATHER] ...]`, for example `bridge@.79`.
