# The interface of the 1:1 build

js/hud.js decides what is on screen, css/hud.css how it looks. The style sheet loads last and settles what the older ones say.

- **Corners.** Bottom left: map, health as the ring round it, street, cash. Top left: the followed quest. Top center: train and bus boards. Top right: police, then messages. Bottom right: weapon or speedometer. The health number only shows when you are hurt.
- **Esc** opens the menu and the game stands still (`Hud.paused`). Any button added to `#navigator section` lands there; text like `Skills · K · 3` becomes a name, a key and a count.
- **Keys on screen** show for nine seconds, the first three times you do something. The full list is `KEYS` in js/hud.js and stands in the menu.
- **For other files:** `Hud.board(id, data)` for a board at the top, `Hud.line()` with `Hud.ask(el, 'E  ·  Open')` for a line about a key, `Hud.hold()` before letting go of the mouse for something else than the menu.
- **The main menu** is js/main-menu.js. It opens once the city has loaded, and from the Esc menu, and the game stands still (`MainMenu.on`). Settings and the key list come from `Hud.settings()` and `Hud.keys()`. A link to a place skips it, and so does a browser run by a script; `?menu` shows it there. A new button in the Esc menu gets its icon from `OF` in that file. Nothing is saved while it is open. Both menus and the loading screen are styled by css/main-menu.css. Test: `node raw/rig/main-menu.cjs`.
- **Touch screens** (js/thumbs.js, css/thumbs.css): a stick under the left thumb, looking with the right one, and only the buttons that help right now. `Thumbs.plan()` decides which. Every line about a key shown with `Hud.ask()` becomes a white button by itself, so new prompts need nothing extra; `Thumbs.words()` turns hints that name a key into the words of the buttons. Map, phone, weapons, bag, skills, crouch, camera and pause are behind Menu. Buttons send the keys a keyboard would. Test: `node --test raw/rig/thumbs.test.cjs`. Tried in Chromium's phone emulation, not on a real phone.
- **Colors** are the `--u-*` variables at the top of css/hud.css. Yellow is only for what wants an answer.
- Settings (volume, size, keys) are in localStorage `phl-hud`.
- **The launch film** (js/launch-intro.js, video/intro.mp4) starts with the Dubb Studios clip, 15 seconds, then the developer film. `raw/intro/dubb.sh` joins them and `raw/intro/say.py` makes the spoken line. The same file is also map/launch-intro-*.bin for the hosted build; replace both together. Test: `node --test raw/rig/launch-intro.test.cjs`.
