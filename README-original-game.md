# We're Getting There

An open-world Philadelphia you can walk, bike, drive and ride. The street grid, hills and transit lines are real, including 142 SEPTA bus and trackless trolley routes, Regional Rail, the subway, the El and the trolleys. Collect 30 stamps, explore landmarks, work odd jobs, buy a home, and beat Gridlock in the dungeon under City Hall.

This is version 8.5. See [CHANGELOG.md](CHANGELOG.md) for what each version added.

## Play it

**On a phone, right now:** open **[We're Getting There on your phone](https://claude.ai/artifact/1rkf6ZobUXmnbi4eTbPztZ)**. Nothing to download. It's updated by hand, so it can be a little behind `main`, and it's for playing on your own.

On a computer, you need a desktop browser with WebGL 2. There is nothing to install or build.

**Windows:** download the repository (Code > Download ZIP), unzip it, and double-click `PLAY.bat`. Leave the black window open while you play.

**Mac or Linux:** for updates and local multiplayer, use Node.js 18 or newer in this folder, then open <http://localhost:8123>.

```sh
node server/server.js --local
```

## Updates and saves

Use **PLAY.bat** or the Node command above from an unzipped game or a clean checkout of `main`. The host checks GitHub’s `main` branch shortly after launch and every five minutes while visible. Choose **Later** to skip that revision until the next launch. **Check for updates** on the right of the title menu installs a new build immediately if available. In Pause → Settings you can check and confirm before installing.

The repository is public, so updates need no Git, GitHub CLI or account. Older desktop builds that ask for GitHub CLI need one more download from the releases page.

Use the same browser profile, hostname and port to keep your local save. An in-game update verifies the existing `wgt` save before downloading and automatically continues after reload. Street positions and facing are saved. On board, you return to a nearby stop. Active fights and other temporary encounters reset. Completed bosses, money and rewards remain saved. No save data goes to GitHub.

The launcher stages browser files in `runtime/releases` and checks each file against the GitHub tree before activation. It leaves the original folder contents, audio and Node server intact. For changes to the launcher, server or audio, download a fresh ZIP. To revert to the bundled browser files, stop the server and move `runtime/releases` out of the game folder. Static hosting (including `python3 -m http.server 8123`) still supports play and saves, but in-game installation requires the local Node host. Developer branches and edited builds are excluded.

## Natural disasters

While exploring the streets solo, open **Pause → Natural disasters** or press **O** and choose **Natural disasters** in Sandbox. Select a challenge and press **Start disaster**. You get six seconds of warning. Follow the alert and the moving outline on the minimap. Stay on the street until the all-clear to earn **$30 the first time you survive each kind**.

You can start a disaster during the opening lesson, **First stop**, outside of combat. To leave the lesson altogether, choose **Pause → Skip tutorial**. Your game saves that choice.

- **Tornado** — run across the funnel’s path to escape its pull.
- **Volcano** — keep ahead of the spreading lava and move out of the orange impact rings.
- **Tsunami** — climb above the crest or get past the ends of the wave.
- **Earthquake** — jump over three expanding shockwaves.
- **Hurricane** — follow the calm eye inside the green ring or escape the outer winds.
- **Hailstorm** — take cover under a road bridge, get in a car or leave the storm.

Random events give ten seconds of warning and occur every 8–14 minutes of solo street exploration by default. Choose **Every 1–2 min** or **Off** in the same menu. Random tsunamis come from nearby water. You can call a wave anywhere by hand. **End disaster** stops a disaster early. **Sandbox → Repair the city** restores broken trees and street furniture.

## All Hands on the Schuylkill

Find **Tailgate radio** on the map just north of the Sports Complex game marker near NRG Station. Walk up, press **E** and send the chant. At the river, broadcast on all three channels to bring in the neighborhood crews.

Protect the **Pennsport** through three waves. Move clear of the red impact circles, divert incoming missiles and focus fire on the flagship during its countdown to interrupt the barrage. If the Pennsport sinks, the three stadiums are permanently replaced by ruins and the Pretzel Marshal on that save. The home run derby and passport stamp stay available. Leaving a live battle through the pause menu lets you return to the radio and try again.

| Station | Controls |
| --- | --- |
| **1** Battleship | **W/S** ahead and reverse, **A/D** rudder. Hold **Shift** to zoom. Guns track your selected target. |
| **2** Shore battery | Hold **Shift** to zoom. Aim shells at groups of ships for splash damage. Use missiles against fighters. |
| **3** Fighter | **W/S** throttle, **A/D** bank, **↑/↓** climb and dive, **Q/E** yaw, **Shift** boost, **B** airbrake. Toggle mouse steering with **M** and cockpit view with **V**. Hold **C** to pursue a target and line up another pass. |
| Any station | **Tab** cycles targets. Hold **Space** or click to fire. **R** or right-click launches a missile once locked. **F** deploys decoys. **G** repairs up to 32 hull points once per battle. **Esc** pauses. Touch controls include a flight stick. |

Both endings include a bright flash. Press **Enter** or tap **Skip** to go straight to the debrief. Replay your ending there or return to the radio after a win or the bronze plaque after a loss. Replays preserve your result and rewards.

## Losing the police

Check the minimap or open the passport map. Triangles mark patrol SUVs and dots mark officers. Gold cones show where they’re looking. Red means they see you. Break sight around a corner or behind a parked car. Police search your last reported position while the heat timer counts down. A new sighting or crime resets the timer.

Officers warn you before attempting a Taser. Move sideways when you hear the warning. A hit slows you briefly. Staying stopped within reach of an officer for three seconds can lead to arrest. At two or more stars, a Taser attempt and a final warning can lead to gunfire.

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

### New stops

| Place | What to try |
| --- | --- |
| Friends' Central School on City Avenue | Sort returns in the library. |
| Switchback Apartments on Main Street in Manayunk | Check the lobby mailboxes and take a parcel upstairs. The building and apartment are fictional. |
| The Velvet Room on Columbus Boulevard | Run the lighting desk for a 21+ club show. |
| Pulse Rhythm Arcade on South Street | Earn one star on each cabinet in any mode to win a neon token. |
| Heavy Rotation off Girard Avenue | Use **Phone → Studio** to route there. At the mixing desk, tap the six instrument rows to make a 16-step loop. Change the tempo, play it and save it by name. Load a saved beat before editing it. |

Use **Phone → Career** to spend a point per promotion through level 13 on health, ice capacity, healing or pay. You can redistribute points and equip one of 18 quest items. Each level through 13 adds 3% to eligible job and prize income. Training and quest gear can bring the total bonus to 60%. The original 12-site reward still uses the original landmarks.

**Rider IDs** lets you create alternate names and outfits. Sharing the name in a room is optional. **Hacks** locates the city's pulse boxes. Solve the three-light puzzle on foot to distract the crowd and choose a speed boost or a full BOO meter. In combat, press **B** when the crowd is ready. Boss fights have a live score that changes during the fight.

Jump onto a hood and then the roof. Platforms, vehicle bodies and moving traffic support your feet. Explosions leave scorched wreckage and smoke. Use **O → Blood and dismemberment** to turn the effects off. Ragdoll movement still works.

## Pulse Rhythm Arcade

Pick a cabinet, then choose a mode, one of its two tracks and a difficulty. The cabinets need **55%, 65% and 75%** accuracy from left to right. You can switch modes between runs. Each song keeps separate best scores by mode and difficulty, including your previous Four Keys scores.

| Mode | How to play |
| --- | --- |
| Four Keys | Press **D F J K** or tap a lane as the note reaches the line. Hold long notes through the tail. |
| Drumline | Hit red circles with **F** or **J** and blue diamonds with **D** or **K**, or tap the matching pads. Hit every beat of a gold roll. |
| Fruit Catch | Move with **A D** or the arrow keys and hold **Shift** to sprint. You can also drag the cart under falling fruit. |
| Orbit | Use **Q W E / A D / Z X C** or tap the eight outer targets. Follow gold arrows by swiping or pressing the next key. |

Use **Esc** to pause and **-** or **=** to change note speed. You can adjust the timing offset and remap the four lane and drum keys before you start.

## Last Load

Take the L to Frankford Transit Center and cross to **Last Load Laundromat** on Frankford Avenue. Look for the teal washer sign and press **E** at the door. This fictional storefront hosts a solo horror shift, even when you're in a shared city.

You have 100 seconds to get three bags into the van. Hold **E** at the marked washer, return to the striped bay and stay there after the third bag. **Q** rings a bell across the room to distract the Attendant. Freeze during **SPIN** until **GO**. Your first catch costs a spare life and drops any bag you're carrying.

## Play on a phone, or with friends

**On your own:** open the [phone link](https://claude.ai/artifact/1rkf6ZobUXmnbi4eTbPztZ) in the phone's browser. Your progress is saved on that phone.

**On your Wi-Fi:** one computer runs the game and everyone else joins it.

1. Start the game with `PLAY.bat` on Windows. On a Mac or Linux, install [Node.js](https://nodejs.org) 18 or newer and run `node server/server.js --local --open` in this folder.
2. Start a ride, open **Pause → Multiplayer**, enter a name and room, then choose **Open to Wi-Fi**. If Windows asks, allow private networks.
3. On another device on the same network, scan the code or type the displayed address in a browser. Enter a display name on the title screen and start a ride. The game joins the host's room automatically. If joining manually, use the host's address and leave the room blank for the hosted room.

Until you open it, only your computer can reach the game. **Stop hosting** closes it again, and so does closing the black window. A room holds 16 people. Everyone sees each other, and each player keeps their own stamps, money and missions. A phone's progress is saved under the address it used, so it starts fresh if your computer's address changes.

**Pause → Multiplayer** shows the room roster and lets you change your name. Teal markers identify other riders on the street and map. Use **Enter** or **Chat** to talk, then **Esc** or **Back to game** to return. Online posts in **On Broad** also go to room chat. Offline posts and likes stay local. Chat history clears when you disconnect.

### Shared streets

- Stand beside a stopped player's car and press **E** or tap **Use**. Use the same control to get out. The driver controls the car. Seat counts vary by vehicle.
- Nearby riders hear the nearest playing car stereo when the track is in the game's bundled catalog. Imported songs and your own recordings stay on your device.
- Players can hurt one another outdoors with melee attacks, gunfire and explosions. Each pursuit follows the wanted player. Others can see and hit the same officers and patrol cars.
- **O** opens the sandbox. Ramps, walls, trampolines, barrels, cones and crates disappear from other players' games when their owner leaves. Only the owner's save stores the placements.
- The room tracks building damage, removed street props, taken parked cars and public vehicle checkouts. Late arrivals see the changes. Rebuilding the city repairs damage for the room. Emptying the room clears its temporary map.
- Players close together share traffic and pedestrians. Time, weather and pulse-box diversions are shared outdoors. Debris and ragdolls use local physics. Personal garages, bank accounts, progression, quest and minigame sessions, and individual transit rides stay with each player.

Use the same game and server version on every device for the shared street features.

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

Unofficial fan game. Not affiliated with SEPTA, PATCO, NJ Transit or any business shown. Musicians and other public figures appear as fictional cameos; they aren't affiliated with this game and haven't endorsed it.
