# Chinatown

`js/chinatown.js`, 1:1 map only. Go there with `?start=chinatown`, or "Chinatown · Friendship Gate" in dev mode. `?nochinatown` leaves it all out.

## What is there

- **The Friendship Gate** over 10th Street just north of Arch: 12 m tall, three tiled roofs, painted beams with dragons and phoenixes, 費城華埠 on both sides. The stone bases are solid and 5.5 m is clear under the beams, so buses fit. The city's survey lists the gate as a building (5367), which used to put a brick house in the middle of 10th Street. That outline is now skipped.
- **Shops** from 9th to 11th and Arch to Vine. `look(b)` gives each one a style by its number: `temple` (tiled roof over the shop and along the top, red columns), `pent`, `eave`, `balcony` or `plain`. Some stay plain brick, as on the real streets.
- **Signs** in Chinese and English, and tall ones that stand out from the wall. They glow at night. A shop's own name (`n`) is not changed, so its door and menu work as before.
- **125 N 10th Street**, the old Chinese Cultural Center, as a landmark of its own.
- **Lanterns** over 10th and Race. These are for looks: they aren't from a record of where lanterns really hang.
- **10th and Vine**: two lions and the statue of Lin Zexu. **The firehouse** has its "House of Dragons" sign.

## How it fits in

`dress()` runs after `BlockTypes.draw`, in the same mesh, so it costs no extra draw calls and gets simpler with distance. The gate, lanterns and signs are a few meshes a tile, built one a frame. The gate is about 12,800 triangles.

To change a shop's Chinese name, add it to `REAL` by its English name. Only put a name there if the shop uses it. Other shops get a word for what they sell from `WORDS` or `KIND`.

## Test

`node raw/rig/chinatown.cjs [PORT] [PICTURE FOLDER]` with `python3 play.py PORT` running. Without a folder it also goes away and comes back, and checks that nothing doubles.
