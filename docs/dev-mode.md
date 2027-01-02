# Dev mode

The original game's dev mode on the 1:1 map. ` or F2 turns it on and off. The panel is still `js/devmenu.js`; `js/dev-rebuild.js` replaces what it acts on, with `css/dev-rebuild.css`.

| Key | |
| --- | --- |
| ` or F2 | on, off. You stay where you are |
| T | the panel. The game goes on, WASD walks, dragging the city looks around |
| F | freecam, only in dev mode. The wheel sets its speed, leaving dev mode lands, and jumps keep you flying |
| I | position details: metres, heading, tile, street, nearest station |
| U | hide everything of dev mode, or bring it back |
| B, or R with empty hands | report, as always |

- **Go to:** about 4,700 places from the live map data (streets, stations and their platforms, landmarks, towns), coordinates, and your own saved spots. `Rebuild.go` puts the player on the ground, a deck or a platform near the point.
- **You:** no damage, fast feet, high jump, fly, health, outfits, any gun, no reloading, practice targets.
- **Vehicles** (`js/dev-cars.js`): all 35 vehicles and the patrol car, each with its picture, real figures and paints. Drive puts you at the wheel, also from one car into another; Park puts one in front of you, or, in freecam, on the ground the camera points at. "Out in the city" lists the cars that stand around, to go to, drive or remove; the last eight stay. Go to takes the car you drive along. Cars stay when dev mode ends. A vehicle added to `MOTORS` shows up by itself.
- **Trains:** board a moving train on any line, or skip the timetable to the next train or stop. All lines' clocks move together.
- **World:** time, clock, weather, game speed, street outlines, walls that stop you, layers on and off. People (how many), Police (wanted level, on or off, a patrol car, clear) and Trouble ([npcs.md](npcs.md)). Leaving with "Undo changes" sends the police away and puts the crowd back to normal.
- **Reports:** what the reporter saved, with its picture and a button to fly to the same view. Needs `play.py`, which serves the folder to this game only.

"Undo changes" at the foot puts health, outfit, time and weather back when you leave; "Keep them" doesn't. Your position always stays.

## Adding to it

    if (typeof DevUI !== 'undefined') DevUI.add('you', function () {
      return this.h('Skills') + this.seg([this.b('+1 perk point', () => { Game.save.perk++; })]);
    });

Tabs are `go`, `you`, `cars`, `trains`, `sky` and `rep`. Load the file after dev-rebuild.js. The search box finds new buttons by itself. While dev mode is on `Game.noSave` is 1, so don't write progress to disk. `Hero.boost` and `Hero.god` belong to dev mode; `Hero.bonus` is for perks. `Dev.rate` is the game speed.

## Left out until the game has them

Missions, money, homes, traffic, bicycles and buses to drive.

Test: `node raw/rig/dev-mode.cjs FOLDER [PORT] [PART]`, see the top of the file. The Vehicles tab: `node raw/rig/dev-cars.cjs [PORT]`.
