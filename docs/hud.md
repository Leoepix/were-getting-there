# The interface of the 1:1 build

js/hud.js decides what is on screen, css/hud.css how it looks. The style sheet loads last and settles what the older ones say.

- **Corners.** Bottom left: map, health as the ring round it, street, cash. Top left: the followed quest. Top center: train and bus boards. Top right: police, then messages. Bottom right: weapon or speedometer. The health number only shows when you are hurt.
- **Esc** opens the menu and the game stands still (`Hud.paused`). Any button added to `#navigator section` lands there; text like `Skills · K · 3` becomes a name, a key and a count.
- **Keys on screen** show for nine seconds, the first three times you do something. The full list is `KEYS` in js/hud.js and stands in the menu.
- **For other files:** `Hud.board(id, data)` for a board at the top, `Hud.line()` with `Hud.ask(el, 'E  ·  Open')` for a line about a key, `Hud.hold()` before letting go of the mouse for something else than the menu.
- **Colors** are the `--u-*` variables at the top of css/hud.css. Yellow is only for what wants an answer.
- Settings (volume, size, keys) are in localStorage `phl-hud`.
