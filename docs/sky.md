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

## The far skyline and distant lights

`js/skyline.js` draws what lies past the detailed map, which ends about 560 m out: 1,174 buildings over 24 m with lit windows, street lamps, headlights and tail lights moving on the fast roads, red lights on tall roofs, and the lights of the Ben Franklin Bridge. Five draw calls. Lights come on at dusk; how many cars there are follows the hour.

- The data is `map/skyline.bin`, written by `raw/rebuild/skyline.py` from the map's own files. Run that again when buildings, lamps or fast roads change. Shapes of the crowns of known towers are in the same script.
- A far building hides within 430 m (`HIDE`), where the real one stands. Lamps fade in between 260 and 470 m, cars between 330 and 430 m.
- Materials with `defines.TALLFOG` let the upper parts of near tall buildings come out of the low haze too. `Sky.tall(material)` makes such a copy.
- The Clouds setting also thins the lamps (`Sky.q.lamps`).
- Approximate: the places and heights of the four Roxborough antenna masts, which windows are lit, the colors of the lit crowns.

Cost, same view and software drawing at 960 by 540: from above at night 261 ms without and 328 with, by day nothing that stands out from the noise. Not measured on a real graphics card.
