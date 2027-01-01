# The sky

Asked for on January 1, 2027: volumetric clouds, pink and blue sunsets inspired by GTA 6, distant lights.

- `js/sky.js`: colors through the day (`KEYS`), volumetric clouds, sun, moon, stars, ice clouds. It replaces `updateSky` and the dome's shader of world.js, and gives the haze on every built-in material the color of the sky behind it (`skyAt`, shared uniform `fogK`).
- **Clouds** are marched into a round picture of the whole sky, one of 128 parts a frame, then faded over. The picture holds how much sun and sky light each cloud gets, not colors, so sunsets stay smooth. A jump in time or place redraws it within 8 frames.
- **Quality:** Esc menu, Clouds: Low, Medium, High (default), Ultra. Touch screens start on Low. It never changes by itself. `Sky.look(name)` in code.
- **Day:** 30 minutes of daylight, 10 of night, as the owner asked (`Sky.DAY`). Before, the clock stood at 11:30 AM outside dev mode. Dev mode can still hold it or run other speeds.
- **Rooms:** `W.ug` above .3 and `W.miniScene` turn the sky-colored haze off; scenes with their own fog keep it.

## Cost

`node raw/rig/sky-perf.cjs [PORT]`. Software rendering at 960 by 540, old sky against new on High: street 235 and 254 ms, bridge at sunset 299 and 321, looking only at the sky 91 and 144, from above at night 224 and 278. Not measured on a real graphics card.

## Pictures

`node raw/rig/sky.cjs FOLDER [PORT] [VIEW@DAY[@WEATHER] ...]`, for example `bridge@.785`.

## Next: far skyline and distant lights

`raw/rebuild/skyline.py` writes `map/skyline.bin` (buildings over 24 m, crowns of known towers, street lamps, fast roads). Nothing loads it yet. To do in `js/skyline.js`: far towers with lit windows, lamps, moving headlights, red roof lights. Hide each far building within about 420 m. `W.cam.far` must grow, and building materials need `defines.TALLFOG`.
