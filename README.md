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

## Last Load

Take the L to Frankford Transit Center and cross to **Last Load Laundromat** on Frankford Avenue. Look for the teal washer sign and press **E** at the door. This fictional storefront hosts a solo horror shift, even when you're in a shared city.

You have 100 seconds to get three bags into the van. Hold **E** at the marked washer, return to the striped bay and stay there after the third bag. **Q** rings a bell across the room to distract the Attendant. Freeze during **SPIN** until **GO**. Your first catch costs a spare life and drops any bag you're carrying.

## Play on a phone, or with friends

This needs [Node.js](https://nodejs.org) 18 or newer on one computer:

```sh
cd server
npm install
npm start
```

It prints two addresses: one for that computer, one for phones and laptops on the same Wi-Fi. Open it, start a ride, press **Pause**, type a name and a room under *Play with friends*, and join. Everyone in the same room sees each other. Each player keeps their own stamps, money and missions.

To play over the internet, run the same folder on any host that runs Node and allows WebSockets (start command `npm start` in `server/`; it listens on `PORT`).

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
- [three.js](https://threejs.org), MIT license.

Unofficial fan game. Not affiliated with SEPTA, PATCO, NJ Transit or any business shown. Musicians appear as fictional cameos; they aren't affiliated with this game and haven't endorsed it.
