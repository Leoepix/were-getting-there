# We're Getting There

An open-world Philadelphia you can walk, bike, drive and ride. The street grid, hills and transit lines are real, including 142 SEPTA bus and trackless trolley routes, Regional Rail, the subway, the El and the trolleys. Collect 30 stamps, go inside twelve landmarks, work odd jobs, buy a home, and beat Gridlock in the dungeon under City Hall.

This is version 8.5. See [CHANGELOG.md](CHANGELOG.md) for what each version added.

## Play it

You need a desktop browser with WebGL 2. There is nothing to install or build.

**Windows:** download the repository (Code > Download ZIP), unzip it, and double-click `PLAY.bat`. Leave the black window open while you play.

**Mac or Linux:** run a local web server in this folder, then open <http://localhost:8123>.

```sh
python3 -m http.server 8123
```

Progress is saved in your browser, so it doesn't move with the folder.

## New controls and activities

| Action | How to use it |
| --- | --- |
| Open the in-game phone | Press **Y** or choose **Phone** in Pause. Use its apps to reach the map, City, gear, bank, music, room chat and On Broad feed. Some apps depend on where you are or what you've unlocked. |
| Find a setting | Open **Pause → Search**. Try “sensitivity”, “volume”, “automatic graphics” or “jump”. **Resume** stays at the top. Automatic graphics reduction is off for new saves. Existing saved choices are preserved. |
| Earn XP | Open the level row in **Pause → Settings**. Stamps, quests, photos, stars, medals and boss wins count. Returning players get credit for recorded progress. Repeating the same achievement gives no extra XP. |
| Listen on foot | Press **K** or open **Music**. Choose the iPod or MP3 player and a playlist. Play equips headphones. **J** pauses, **,** and **.** skip, **–** and **=** change volume. The players share the car radio's local music library. |
| Bank and trade | In **Phone → Bank**, locate one of seven ATMs. Walk up and press **E** to deposit or withdraw. Select cash or debit for gear shops and food counters. Review the last 40 transactions and visit the trading floor at Broad Street Exchange to trade three fictional stocks. |
| Save wages | In the Bank app, select a 401(k) contribution rate. Jobs, deliveries and driving shifts offer a match up to 5% of wages. The plan grows every third contribution and can pay out after six. |
| Drive | Use **W** to accelerate, **Shift** for nitrous, **Space** for the handbrake and **V** to see the suspension, wheels and exhaust from outside. Boost blur follows your motion blur setting. |
| Search the dev menu | Press **F2**, then **T**. The search field looks across all tabs. Search for **Drop police heat** to clear a pursuit. |

## Last Load

Take the L to Frankford Transit Center and cross to **Last Load Laundromat** on Frankford Avenue. Look for the teal washer sign and press **E** at the door. This fictional storefront hosts a solo horror shift, even when you're in a shared city.

You have 100 seconds to get three bags into the van. Hold **E** at the marked washer, return to the striped bay and stay there after the third bag. **Q** rings a bell across the room to distract the Attendant. Freeze during **SPIN** until **GO**. Your first catch costs a spare life and drops any bag you're carrying.

## Play on a phone, or with friends

**On your Wi-Fi:** one computer runs the game and everyone else joins it.

1. Start the game with `PLAY.bat` on Windows. On a Mac or Linux, install [Node.js](https://nodejs.org) 18 or newer and run `node server/server.js --local --open` in this folder.
2. Start a ride, open **Pause → Multiplayer**, enter a name and room, then choose **Open to Wi-Fi**. If Windows asks, allow private networks.
3. On another device on the same network, scan the code or type the displayed address in a browser. Enter a display name on the title screen and start a ride. The game joins the host's room automatically. If joining manually, use the host's address and leave the room blank for the hosted room.

Until you open it, only your computer can reach the game. **Stop hosting** closes it again, and so does closing the black window. A room holds 16 people. Everyone sees each other, and each player keeps their own stamps, money and missions. A phone's progress is saved under the address it used, so it starts fresh if your computer's address changes.

**Pause → Multiplayer** shows the room roster and lets you change your name. Teal markers identify other riders on the street and map. Use **Enter** or **Chat** to talk, then **Esc** or **Back to game** to return. Online posts in **On Broad** also go to room chat. Offline posts and likes stay local. Chat history clears when you disconnect.

Place a **Ramp** or **Mega ramp** in the sandbox with **O**. Everyone in the room can use it while you are connected. The owner can undo or remove it. Copies never enter another player's save.

The first time, `PLAY.bat` downloads a copy of Node.js (about 35 MB) from nodejs.org into the `runtime` folder, unless it's already installed. Nothing is installed on the computer; delete the folder to remove it.

**Over the internet:** run the same folder on any host that runs Node and allows WebSockets (start command `npm start` in `server/`, listening on `PORT`). Players open **Pause → Multiplayer**, type a name and room, and join.

## Work on it

It is plain JavaScript with three.js r160, with no build step: edit a file in `js/` and reload the page.

| Path | What it is |
|---|---|
| `index.html`, `css/`, `js/`, `lib/` | The game |
| `models.html` | 3D model viewer |
| `raw/` | Map data, Blender sources, generators and test tools. Not needed to play |
| `docs/briefs/` | What versions 7, 8 and 8.5 set out to do |
| [`CLAUDE.md`](CLAUDE.md) | The technical guide: code map, how to rebuild generated files, tests, known problems. Useful to people and to any AI agent |
| [`SOURCES.md`](SOURCES.md) | Where the facts, map data and references came from |
| [`CONTRIBUTING.md`](CONTRIBUTING.md) | How to work on this together |

In the game, press <kbd>`</kbd> for dev mode and then <kbd>T</kbd> for a menu that jumps to any place or mission.

## Credits

- Streets, tracks and map tags: © OpenStreetMap contributors, [ODbL](https://opendatacommons.org/licenses/odbl/). The map data in `raw/` and the map files generated from it in `js/` stay under that license.
- Buildings and places: Overture Maps Foundation.
- Routes and stops: SEPTA's public schedule feed.
- Terrain: USGS 3D Elevation Program, public domain.
- [three.js](https://threejs.org), MIT license. The game server includes [ws](https://github.com/websockets/ws) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator), both MIT ([licenses](server/lib/LICENSES.txt)).

Unofficial fan game. Not affiliated with SEPTA, PATCO, NJ Transit or any business shown. Musicians appear as fictional cameos; they aren't affiliated with this game and haven't endorsed it.
