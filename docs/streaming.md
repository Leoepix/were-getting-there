# Loading the map at car speed

Fast cars reach 90 m/s and more. The map is built in 128 m tiles out to about 560 m, where the fog closes. `js/pace.js` keeps that ahead of a car without freezing a frame.

- **Pieces, not whole tiles.** `build` in `js/rebuild.js`, and the slow parts it calls (street paint, ground, highway decks, openings for tunnels), are generators. `Rebuild.stream` does about 5 ms of the current tile a frame, up to 20 ms when the missing tile is close. Outer land and stations work the same way. A jump or a start still builds everything at once.
- **Ahead, not around.** `Pace.follow` measures the speed of the view. `Pace.lead` is where it will be in two seconds (190 m at most), and tiles are built round that point too. `Pace.route` names the 1024 m pages of the next ten seconds, and `Geography.scout` fetches them.
- **Pages.** A worker unpacks the files. The rest is done in 3 ms steps between frames. A page joins `Survey.data.tiles` only when it is whole. `Geography.near(x, z)` waits for the pages and hurries them; the game's own frames pass `false`.
- **Less work at speed.** Above 18 m/s the closest house models fade out of the plan, and houses already passed don't get a better version. Street details refresh less often.

## Rules for new code

- Anything over a few milliseconds a tile should be a generator that yields. Call it with `yield*` from another one, or `Pace.whole(it)` where it must finish at once.
- A tile is in `Rebuild.tiles` only once it is complete. Whatever holds a half-built thing must drop it when `Survey.data.tiles` no longer has its record.
- `stream(true)` must leave nothing half done.

## Check

`node raw/rig/streaming.cjs [PORT] [broad|i95|west|all] [m/s] [seconds]` flies three routes in real time and reports the frame work and how far ahead the ground reaches. It doesn't draw, so it says nothing about the graphics card.
