# The Pulse arcade, Market Shift and McGillin's quizzo on the 1:1 map

`js/side-games.js`. The games are the first game's: the cabinets (`pulse.js`, `pulse-*.js`, `philly.js`, `beat.js`), the kitchen (`MarketShift` in `food.js`) and the quizzo questions (`Inn.QZ` in `landmarks85.js`). `Mini.run` plays them through [mini-host.js](minigames.md).

## Playing them

The kitchen is in the quest list (L) under Games and on both maps in lime green; Pulse and McGillin's are under places to go inside. Go there and press E.

| Place | Where | Game |
| --- | --- | --- |
| Pulse Rhythm Arcade | inside, South Street by 4th | Three cabinets, E starts the one you stand in front of: Last train, Over the bridge, After hours. Each has two songs and four modes: Four Keys, Drumline, Fruit Catch and Orbit |
| Reading Terminal kitchen | N 12th Street | Market Shift: 90 seconds, three tickets, one prep board, two burners |
| McGillin's quizzo | inside, Drury Street. Talk to the host at the back | Five questions out of twelve, three answers each |

- One to three stars each, 15 in all. A win is 10 XP, every new star 40 XP (`XP`, the same as the neighborhood games).
- Cabinets and kitchen pay the original's $6 to $12. Cabinet stars count in any mode; best scores are kept for each song, level and mode.
- The first time all three cabinets have a star: $175 and the Neon token keepsake.
- Quizzo pays $25, $50 or $100 for three, four or five right, once every 700 seconds of play, the original's "day". Another round before that is for fun, with no cash and no XP for the win.

Saved in `Game.save.side` (`stars`, `day`, `sweep`). Dev mode, tab You: go to any of them, +3 stars, a new quizzo day, clear.

## Starting one from a room

`SideGames.play(id, done)` from anything in a room. Ids: `pulseEl`, `pulseBridge`, `pulseRiver`, `marketshift`, `alequiz`. Pay, stars and saving are handled, and the player is back where they stood. `done` gets the stars; `play` returns false when it can't start. The cabinets and the quizzo are inside the Pulse arcade and McGillin's ([bar-rooms.md](bar-rooms.md)). The kitchen is in Reading Terminal Market, and its stand is also on the sidewalk.

## Changed from the first game

- The quizzo was a row of cards. Now it is drawn like the other minigames, so it can be paused and works by touch. The questions, the prizes and the three right answers needed are the same.
- Market Shift's bottom line no longer sits under the Quit button.
- `wide` on a place in quests.js keeps something broad off the walls beside it.

## Checked

`node raw/rig/side-games.cjs PORT games|places [PICTURE FOLDER]`, 2027-01-01, headless Chromium.

- games: simple players finish Market Shift and the quizzo; all three cabinets are run through with both songs in all four modes on Normal, with the cabinets' own autoplay and a made-up clock; real key presses count in Four Keys in real time.
- places: the kitchen stands on the sidewalk, starts with E, pauses, can be left, pays and saves; the daily limit, the clean sweep, a reload and a damaged save.

Market Shift's goals (4, 7 and 10 orders) are the original's and may be easy: the script, which acts three times a second and makes no mistakes, serves 26 or 27. Not checked: Safari, touch, how the music sounds, a real graphics card, Easy and Hard, or a person playing.
