# The phone on the 1:1 map

Y opens it, Y or Esc puts it away. The city keeps moving behind it. It is main's phone (`js/handset.js`, `css/handset.css`) with its app list and pages connected to this map by `js/phone-city.js`.

| App | Here |
| --- | --- |
| Map, Skills, Gear, Loadout, Settings | Open the screens this map already has |
| Music | Main's player (`js/portable.js`), headphones and imported songs. In a car, "Car radio" appears as well. K opens the stereo's panel there (on foot K is the skill map), and its song, station and keys stand above the speedometer. J plays and stops, comma and period change the song, minus and equals the volume, brackets the station |
| On Broad, TUID, TUportal, Studio | As on main. Jobs and deliveries can add print credit. The studio itself is in [studio.md](studio.md) |
| Camera, Photos | 22 sights are recognized when they are in the frame and nothing is in the way. Each pays once |
| Tip line | A picture of a crime (camera, or E beside it) is evidence. Sending it pays by how clear it is. Too many tips and people start to wonder |
| Jawn Snapper | `js/jawnsnapper.js`. Posts the pictures you took. Its people stand beside real spots |
| Cornhub | `js/cornhub.js`. Food at our food stands, with its creators beside them. You can rate what you ate |
| Bad Jawn Locater | `js/bjl.js`, `js/bjl-people.js`. Dates, rings, weddings and children at real places |
| Courier, Jobs, Leads, Friends, Stamps, City | Lists from `Quests`, `CityJobs` and the save; Follow puts one on the map |
| Rider IDs, Hacks | `js/streetapps.js`. Hacks work at the amber lights of a food stand that has a game |

The phone stays in your pocket during the opening film and on the seven floors under City Hall.

## Left out

- Stomach: it needs the food effects, which aren’t on this map yet. Health ([diseases.md](diseases.md)), Bank and Garage are in ([bank-homes-cars.md](bank-homes-cars.md)).
- Chat and Players: there is no multiplayer on this map.
- Sandbox and SEPTA+: neither has been brought over.
- Bad Jawn Locater's "move in together": not connected to homes yet.
- Career is replaced by Skills.

## Adding to it

- An app is one line in the list in `open()` of `js/handset.js`, with an icon above it. Draw pages with `PhoneCity.card(html)`; it returns false when something else is on the screen.
- `PhoneCity.guide({x,z,n,key})` sets the pink pin, `PhoneCity.host(key, place, make)` keeps people standing by a place while you are near.
- Saved fields are in `Ride.FIELDS` at the top of `js/phone-city.js`. Each one checks what it reads.
- Sights for the camera are in `SIGHT` in the same file.

Test, with `python3 play.py 8172` running: `node raw/rig/phone.cjs 8172 [picture folder]`.
