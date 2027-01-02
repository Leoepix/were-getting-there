# Changelog

The 1:1 rebuild comes first, written for whoever works on it next. Below it are the player-facing notes of the original game. Versions 1 to 4.5 came before these notes.

## 1:1 Philadelphia rebuild

State: January 1, 2027, 2:45 PM Eastern, branch `dox-branch-map-rebuild` at `3207e3b0`. The first game is being moved onto a real-size map.

**Picking this up:** read [PHILLY-REBUILD-README.md](PHILLY-REBUILD-README.md) for how to run it and how the owner works, then [PHILLY-TODO.md](PHILLY-TODO.md) for everything left and who is on what. Each entry below links the notes that explain its code. When something lands, move it from "In progress" to "Done" here and tick it there.

Nearly everything below was checked by script in headless Chromium only. Treat difficulty, pay, sound and Safari as untested unless the linked notes say otherwise.

### In progress

Nothing is listed here right now; open pull requests show what is under way. What is free is under "What to do next" in [PHILLY-TODO.md](PHILLY-TODO.md).

### Decided

- The iron sights are good as they are. That to-do is dropped.
- The main story belongs to another agent. Ask the owner before changing it.
- Features added to the main game from January 1, 2027 are not brought over.
- The recorded voices, the med spa's sounds (both ElevenLabs) and the friends' songs (Suno) come from free plans, which don't allow commercial use. Selling the game would need paid plans and new recordings ([SOURCES.md](SOURCES.md)).

### Done January 2

- **Robbing stores**: aim a gun at the clerk in any shop you can walk into and they fill a bag. Some have a gun of their own, somebody always calls the police, and the money is yours once you lose them ([robberies.md](docs/robberies.md)).
- **Six bars, restaurants and rooms inside**: McGillin's, Ralph's and Dalessandro's in their real buildings, the Velvet Room, the Pulse arcade and the Switchback Apartments, with the first game's tasks. The quizzo and the cabinets moved in from the sidewalk ([bar-rooms.md](docs/bar-rooms.md)).
- **Parties, car meets and disasters run for the first time**: driving at the crowd of a car meet froze the game, and cars had no clear way in. Raves came to churches, and no party ever came to the suburbs. All four are fixed. The disasters needed no changes ([events.md](docs/events.md)).
- **Inside PHL and the King of Prussia mall**: a ticket hall, baggage claim, the C and D walkway, the big checkpoint, and a two-floor mall with 32 shops. Their old tasks are back, with live train times on the transit boards ([airport-mall-interiors.md](docs/airport-mall-interiors.md)).
- **Five downtown landmarks inside, rebuilt at real size**: City Hall, Reading Terminal Market, 30th Street Station, the Wanamaker Building and Independence Hall, with the first game's tasks. City Hall's elevator goes up to the real deck, 150 m over the city. `js/indoors.js` is the shared way to add more ([interiors.md](docs/interiors.md)).
- **Seven museums, libraries and bookshops inside, rebuilt**: the Art Museum, the Franklin Institute with its Giant Heart, the Parkway Central and Fishtown libraries, Head House Books, West Philly Book Nook and Friends' Central School, with the first game's tasks ([museums-libraries.md](docs/museums-libraries.md)).
- **Helicopters** no longer stop the game when your wanted level climbs back while one is leaving.
- **Police**: two tanks instead of one and a new tank model, SWAT vans with four officers from four dots, officers who shoot as soon as they see you shoot, harder hitting helicopter marksmen. Fighting back against robbers, shooters and knife attackers brings no police. Attackers sometimes turn on the officer chasing them ([npcs.md](docs/npcs.md)).
- **Events twice as often**, and three new things on the sidewalk: somebody who wants a smoke, poop from a roof, top hats with double the money. Pickpockets run 25% slower and come 25% sooner ([events.md](docs/events.md)).
- **Neighbors, orange marks, street crimes, ambushes, train fights and traffic trouble run for the first time**: hurting somebody in one could freeze the game, 15 kinds never came in the suburbs or New Jersey, and the car thieves couldn't be photographed. Fixed, with a check for each ([events.md](docs/events.md)).
- **Cyclists** from the region's real bike counts, in bike lanes, on streets and on park paths ([npcs.md](docs/npcs.md)).
- **Playing by touch**: a stick, looking with the right thumb, and buttons that change with what you are doing ([hud.md](docs/hud.md)).

### Done January 1

- **The radio towers over Manayunk** stay when you walk up to them. All 12 stand at their real places, with lattice and guy wires ([sky.md](docs/sky.md)).
- **People in the parks**: walkers, joggers, dogs on leashes, people on benches, at picnic tables and on the grass, in 415 parks. Busy by day, nearly empty at night and in the rain ([npcs.md](docs/npcs.md)).
- **City sounds.** Traffic, trains, voices, birds, water, weather, stations and a quieter night, from what is really around you, with a City sounds slider. The dungeon, vaults and side-story rooms have their music back ([city-sound.md](docs/city-sound.md)).
- **The Pulse arcade, Market Shift and McGillin's quizzo**: three rhythm cabinets off South Street with four modes each, the Reading Terminal kitchen on 12th Street and five questions for cash on Drury Street. They stand on the sidewalk until their rooms are built ([side-games.md](docs/side-games.md)).
- **Wheelies and close passes** on motorcycles, scooters, dirt bikes and quads: hold Space to lift the front wheel, squeeze past traffic, and ride away clean for cash. Parked cars don't count ([stunts.md](docs/stunts.md)).
- **Fishing** on the Schuylkill and the Delaware: 14 signed places, ten kinds of fish, a log in the Esc menu. Any other bank works too. Landing a fish is easier than in the first game ([fishing.md](docs/fishing.md)).
- **Collectibles and the corkboard**: 118 tokens, 40 gnomes, 16 plaques, 22 sights to photograph, 15 of 18 keepsakes, and the board at home. The battleship New Jersey, the Love Letter murals and the zoo balloon were built for the camera ([collectibles.md](docs/collectibles.md)).
- **New sky.** Volumetric clouds, pink and blue sunsets, haze that takes the color of the sky, and a day that passes (30 minutes light, 10 dark). Clouds quality is in the Esc menu ([sky.md](docs/sky.md)).
- **The far skyline and distant lights.** Center City shows from across the map, with street lamps, moving headlights and red roof lights at night ([sky.md](docs/sky.md)).
- **Parked cars along the city's streets.** You can break into them, hit them and climb on them ([street-parking.md](docs/street-parking.md)).
- **Nunzio's tire runs, the clinic escorts and the car theft games**. The pulse box came with the phone ([crime-work.md](docs/crime-work.md)).
- **Shorter waits** (#106): the next bus or train comes in from out of sight, and trains stand at stations for less time. `/?waits` keeps the real waits. One part of `raw/rig/buses.cjs`, `wheel`, fails with and without this change ([buses.md](docs/buses.md), [rail.md](docs/rail.md)).
- **People in train stations** (#110): they wait, board, ride, get off and wander about. Passengers on buses are not part of it ([npcs.md](docs/npcs.md)).
- **Chinatown** (#109): the Friendship Gate over 10th Street, tiled roofs, balconies, signs in Chinese and English ([chinatown.md](docs/chinatown.md)).
- **Eastern State Penitentiary** (#107) at real size, with an open gate, the hub and the seven original cellblocks. The newer blocks are closed shells ([penitentiary.md](docs/penitentiary.md)).
- **Willow Grove Park Mall** (#108): store fronts, carousel, a garage you can walk, real parking lots. The stores can't be entered ([willow-grove.md](docs/willow-grove.md)).
- **The nine features missing from the main game's December 31 update** (#111): diseases, walk-in clinics and pharmacies ([diseases.md](docs/diseases.md)), Twenty-One Days, the Ebola quest, the Woods Party ([woods-party.md](docs/woods-party.md)), mighty old x wise dox, express trains ([driving-trains.md](docs/driving-trains.md)), strength and dunking, the climbing wall, Fine Lil Jawn's bakery, and eight neighbors with more body types ([neighbors.md](docs/neighbors.md)). The phone check, `raw/rig/phone.cjs`, ran out of time and did not pass.
- **All 200 city challenges**, 100 in the city and 100 outside it. Every other level was played by script (#112, [city-games.md](docs/city-games.md)).
- **Weapon attachments**: ten parts for 16 guns, sold in the gun shops ([guns.md](docs/guns.md)).
- **Four musician missions and three side stories**: Dream Run, Two Rooms, Wheels Up, the Storage Job, the Chamounix Woods rave, the Fountain of Youth Med Spa and All Hands on the Schuylkill (#104, [side-stories.md](docs/side-stories.md)).
- **SEPTA+**: after the story, build, ride and run your own lines, one of them to Pittsburgh ([septa-plus.md](docs/septa-plus.md)).
- **Five bank heists, 12 Tow Crew lots, Rita's Impound and ten traffic jams**. The banks open at level 7 (#103, [heists.md](docs/heists.md)).
- **Bank, cars and homes**: ATMs, stocks and a 401(k), seven dealers, three body shops, a garage, 18 homes to buy and Charlie's guest wing (#102, [bank-homes-cars.md](docs/bank-homes-cars.md)).
- **The 13 neighborhood minigames**, with stars and six prizes ([hood-games.md](docs/hood-games.md)).

### Done December 31

- **The phone (Y)**: camera, tip line, Jawn Snapper, Cornhub, Bad Jawn Locater, music and more ([phone.md](docs/phone.md)).
- **Shops you walk into**: 28 kinds inside the real buildings, with guns on the walls of the gun shops (#101, [stores.md](docs/stores.md)).
- **The main story**: opening film, first lesson, Gridlock, seven floors under City Hall and the ending ([main-story.md](docs/main-story.md)). The **eleven bosses** open by XP level ([bosses.md](docs/bosses.md)).
- **30 stamp minigames** ([minigames.md](docs/minigames.md)) and the **12 friend quests** ([friend-quests.md](docs/friend-quests.md)).
- **Jobs, driving shifts, deliveries and five races** ([jobs.md](docs/jobs.md)).
- **31 more random events**, disasters included. These have not been run in the game at all ([events.md](docs/events.md)).
- **Guns**: new recordings, models for nine guns and the HMLMG (#98, #99, [guns.md](docs/guns.md)).
- **Police** rework with witnesses, a search area and a higher helicopter (#93, [npcs.md](docs/npcs.md)). **Slower XP** ([skills.md](docs/skills.md)).
- **Driving and traffic**: cars to drive ([cars.md](docs/cars.md)), traffic in the city, New Jersey, the Main Line and the suburbs (#96, [traffic.md](docs/traffic.md)), and super speed that blows up whatever blocks your bus or train (#97).
- **New interface** ([hud.md](docs/hud.md)), **saves, cash, inventory and quest markers** ([ride.md](docs/ride.md)) and **six stadiums** ([stadiums.md](docs/stadiums.md)).

The map itself, its roads, rails, buildings and parks came before these. [PHILLY-REBUILD-README.md](PHILLY-REBUILD-README.md) describes them.

# Original game

## Next

Surfaces have more to them up close. Pavement, asphalt, grass and flat roofs have fine relief, worn patches and uneven shine, and the same patch no longer repeats down the street. Shadows from the sun are sharp where they touch and soft further away, and fade out in the distance instead of stopping at a line. Corners, and the ground under cars and awnings, are shaded better, now on Medium too. Low and Phone, fastest look as they did.

Fixed: the story could not go past Level 4 under City Hall. The Waiting Room has its missing door back, so you can reach Dot and the way down. You can no longer drop past a locked gate from the stairs, and the presses on Level 5 stay below their ceiling.

Fixed: streets beside and over the sunken highways. North Broad at Vine, Reed Street and a dozen highway exits were shut by walls nobody could see, and Vine Street, Front Street and Columbus Boulevard looked solid but dropped you into the trench. They carry on now, with pavement, walls and railings, and traffic uses them. The exit from Plymouth Road at the Turnpike stays level with the road instead of diving under it.

Fixed: every bus, trolley and trackless trolley comes to every one of its street stops, both ways. At one stop in fourteen it never did. The ride the route guide picked for you comes first, and two buses that meet at a corner let each other through.

Bus shelters and stop poles stand beside the road, not in it. About 600 shelters reached into a lane. Twenty buildings that stood across small streets, or in a bus's way, are gone.

Fixed: the recorded voices and the party sounds were silent when the game was started with PLAY.bat, because its server did not hand out those files.

Voices. Dolores, Dot, Gridlock, your friends when you first meet them, and people on the street now have recorded voices that say what is written. Spoken announcements in Pause turns them off.

The opening film no longer stops between shots. It starts with the El in trouble, a radio song builds behind a wall under it and drops out when Gridlock speaks, three of your friends say a line, and it ends on the exact spot where you start walking.

The first mission talks less at you. Dolores speaks while you walk, you throw your first pretzel at a road sign, the Tower suggests an easy song at half length (pick any you like), and your first ride has an interruption.

A new beginning. New games open with a short film (any key skips it), then Dolores meets you outside the Tower Theater for a first mission: walk, throw, stamp, ride. It shows one control at a time and you can turn it down (talk to Dolores). The first hour is kinder, and the start button fits on a small laptop.

King of Prussia's escalators run. Stand and they carry you, up on the left and down on the right. Indoors, furniture, counters, statues and rubble are solid now, people walk about, stairs can't be walked under, and the Franklin Institute has more to do.

Sixteen landmarks were drawn again from photographs, among them the Divine Lorraine, the Masonic Temple, the Academy of Music, Christ Church, the Betsy Ross House, the cathedral and Camden City Hall.

Walls, barriers, trees and parked cars are out of the traffic lanes: two in three of the bad overlaps that were left are gone. The aquarium and a South Philadelphia car lot moved out of the street.


SEPTA rebuilt under the city. Trains and trolleys no longer go through walls, up tracks that should not be there, or into each other's tunnels. The El, the Broad Street lines, the trolleys, PATCO and Regional Rail each have their own tunnel again, platforms fit their trains, and curves are gentler. Tunnels stay whole near their ends, and the ground, cellars and foundations stay out of them.

Above ground, far fewer buses, trolleys and cars cut into things: about nine in ten of the places found are gone. Buses 38, 124 and 125 take streets that really connect. T3's stops on Chester Avenue are back at their own corners.

The sandbox. Press O on the street (or Pause, then Sandbox) to put down ramps, walls, trampolines, crates, cones and fuel barrels, take any car or gun, change gravity, show hitboxes, and repair the city. What you build is saved.

One gravity for everything: you, cars, bikes, bodies, wreckage and sparks. Cars are faster, have a boost on Shift (Dodge on a phone), leave the ground properly, and pay a little for air time.

People can be hurt. Everyone on the street has a head, a chest and legs, and it matters which one you hit. One star and the police try to stop you; two or more and officers get out and shoot, and two or three seconds in the open is enough to kill you.

New guns at Delco Sporting Goods: AK-47, M4A4, Barrett .50 with a scope, and a rocket launcher.

Things break. Cars have a body, a cabin and wheels to hit, and blow up. Trees, poles, hydrants, benches and ordinary buildings come down. Stations, bridges, landmarks and story places only chip, so the game can still be finished.

Play together: a small server puts friends in the same city, on foot or driving, with their names over their heads. On your own Wi-Fi, choose Open to Wi-Fi in the Pause menu and friends scan the code to join.

Plays on a phone: its own picture setting, smaller panels, a Pause button, full screen on its side. On an iPhone, open it in Safari and use Share, Add to Home Screen for full screen; sound comes back after a call. If the phone is slow the game turns itself down further.

Music in every car. Fourteen songs come with the game on four stations; press K for the radio, and add your own if you like. They load one at a time as they play.

Dead Air, an optional side story in Chamounix Woods, West Fairmount Park. Two boss fights at a rave nobody can leave, with a checkpoint between them and a reward to choose at the end.

Last Load, a laundromat night shift across from Frankford Transit Center. Get three bags to the van before the Attendant gets you.

A more realistic look everywhere: weathered walls, slab pavements, patched streets and worn paint, windows that mirror the block opposite, light rippling in the shallows, haze and shafts of sun, and land coloured from a real aerial photo.

## Version 8.5

Come on in. Twelve famous buildings have doors that open, marked with a house on the map: City Hall (take the tower elevator to the deck), Reading Terminal Market, 30th Street Station, the Wanamaker Building, the Art Museum, Independence Hall, the Franklin Institute and its Giant Heart, Eastern State Penitentiary, King of Prussia mall, McGillin's, Ralph's and Dalessandro's.

Each has people to talk to, plaques with the real story, and one thing to do.

Ten new jobs, marked with an orange $: pretzels on the Boulevard's median, pumping gas in New Jersey, a crane at Packer Avenue, painting a mural, sorting scrap in Kensington, busking on South Street, walking dogs in Rittenhouse, guiding a tour of Old City, hauling crates on 9th Street and a snack cake route. The first shift of each day pays half again. 119 new Blender models. Neighborhoods have more kinds of houses, porches, bays and turrets, plus churches, schools, firehouses, strip malls, gas stations, lofts, and a lot more on the sidewalk.

Sixteen new things for your homes, most of them usable: a pool table, piano, jukebox, drums, train set, telescope, a bell you can ring. Decorate to buy them, or put things away.

Fixed: about 40% of the worst spots where buses and trains cut into things, bridges and platforms that touched, gaps in several routes, and a school run that sometimes refused to start.

## Version 8

Every SEPTA route. 142 bus and trackless trolley routes and all the Regional Rail lines from SEPTA's own schedule data, on the streets they really use.

A new story in four acts. He gets stronger as you do. Six people run the street for him, and nobody will tell you their names.

Beat all eleven, ride the El at night, and then go down: seven floors under City Hall. SEPTA+ opens when you finish it.

Five banks to rob, loud in the day or quiet at night. The money is only yours once nobody is chasing you.

Motorcycles and bikes: hold Space for a wheelie, and let go to balance it.

Close passes add up. Ride clean to bank the points, or fall and lose them.

The map has far more on it, with filters. A question mark gets a name when you go there. Orange marks are happening right now and don't wait.

At home: a board on the wall with everything you know so far.

New graphics: surface detail, reflections, a real sky, shadows in corners, motion blur, particles. Pause to choose Low, Medium, High or Ultra. It turns itself down if your computer struggles.

Dev mode has every new boss, floor, bank and event, and his grip on a slider.

Saved games from versions 1 to 7.1 still load. If you had SEPTA+, you keep it.

## Version 7.1

Cars no longer drive backwards. Twelve of the vehicle models had been built facing the wrong way, in traffic, parked and when you drove them.

Jameo and Luca Sella look like their pictures. Jameo is on 52nd Street in West Philly. Luca is on Delancey Place, a street that was missing from the map and now runs from 18th to 21st.

Every "E" pop-up fades as you walk away from the thing it is for.

Dev mode (press `): the minimap stays on, and T opens a side menu you can click while the game keeps running. Go to any place, home, stop or street, start, finish or reset any mission, infinite money, any vehicle, time and weather. "Leave dev mode" puts your save back as it was. "Leave, keep changes" makes everything you did your real save.

## Version 7

Taking cars works from the moment you start. Walk up to any car and press E.

Lock: press E when the marker is in the lit part.

Wires: press E when the right colour is lit.

Starter: hold E, let go in the lit part.

A car with a driver: step in front so it stops, press E at the door, then tap E fast.

A miss makes noise. Enough noise brings police.

Roads and rails were rebuilt all over the map. Buses keep to the street, streets meet at one height, and the odd places were done by hand: the El in the middle of I-95 and Market Street, Girard Avenue Bridge, the trolley underpass at Clifton-Aldan, Gulph Road in King of Prussia, and more.

Highway exits have signs and traffic uses them.

Loading takes a few seconds longer than version 6.

Saved games from versions 1 to 6 still load.

## Version 6

Twelve minigames, nine of them in the suburbs: mow a lawn in Havertown, blow leaves in Media, throw papers in Springfield, bowl in Drexel Hill, play pinball in Upper Darby, get lost in a corn maze, launch pumpkins, tend goal in Swarthmore, haggle at a Lansdowne yard sale, row the Schuylkill, play bocce with the uncles, and parallel park in South Philly.

Stars add up to prizes.

Ten more homes, most with a yard. Paint them, change the floor and sofa, buy an arcade cabinet that replays your games, have people over.

Driving shifts: cab, ice cream truck, school bus.

Thirteen more vehicles, and two more places to buy them.

Forty garden gnomes to find. Sixteen real places with a plaque to read.

Things that happen in the street. Three goals at a time.

It is all listed in the passport (M) under City. Tap one for directions.

Saved games from versions 1 to 5 still load.

## Version 5

Cars: eleven kinds. Break into parked ones, take one from its driver, or buy at five dealerships (three normal, two nice). Trouble brings police: lose them by getting out of sight, on a train, or at a body shop. Five races.

Homes: eight to buy, from a room in Kensington ($450) to a Gladwyne estate ($45,000). Each gives a place to sleep and more, such as garage space.

Friends: Trey in Narberth, Charlie in far Villanova, and CJ.

Missions: Meek Mill in Strawberry Mansion ("Dream Run"), Lil Uzi Vert and Kur at a studio ("Two Rooms"). They are made-up cameos.

SEPTA+: finish the story, then press M and open the SEPTA+ page. Build bus, trolley, subway, skytrain and flying bullet lines, and ride or drive them.

A bullet line can go to Pittsburgh.

To try SEPTA+ early: press ` for dev mode, press T, pick SEPTA+. Lines built in dev mode are not kept.

Saved games from versions 1 to 4.5 still load.
