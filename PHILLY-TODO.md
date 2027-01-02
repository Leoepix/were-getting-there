# Philly 1:1 rebuild: everything left to do

One list for the whole project: the main game's content, the owner's own changes, and the open fixes. It combines the to-do page, the main-game inventory and the to-do part of [the handoff README](PHILLY-REBUILD-README.md).

- **State:** January 1, 2027, 2:45 PM Eastern, branch `dox-branch-map-rebuild` at `3207e3b0`. Read the newest commits before trusting a status. What changed, day by day: [CHANGELOG.md](CHANGELOG.md).
- **When you merge something, tick it here and add a line to [CHANGELOG.md](CHANGELOG.md) in the same pull request.** Add anything you find missing.
- **Ticked** means it is in that branch. Most of it was only checked by script, and the random events haven't been played or tested at all.
- and the like means it is being built and was not merged when this was written. Check [who is on what](#who-is-on-what) first.
- **Goal:** "the game needs to be one to one when we post it." Everything in part 2 has to work on the real-size map before release.

**Contents:** [Just finished](#just-finished) · [Who is on what](#who-is-on-what) · [What to do next](#what-to-do-next) · [Porting rules](#porting-rules) · [Part 1: changes and new ideas](#part-1-changes-and-new-ideas) · [Part 2: main game content](#part-2-main-game-content) · [Part 3: map, transit and fixes](#part-3-map-transit-and-fixes) · [Part 4: built, waiting for the owner's check](#part-4-built-waiting-for-the-owners-check)

## Just finished

January 1:

- [x] **People in the parks:** walking, jogging, with dogs, on benches and on the grass ([npcs.md](docs/npcs.md))
- [x] **City sounds:** traffic, trains, voices, birds, water, weather, stations and a quieter night, from what is really around you ([city-sound.md](docs/city-sound.md))
- [x] **Five downtown landmarks inside, at real size:** City Hall with its tower deck, Reading Terminal Market, 30th Street Station, the Wanamaker Building and Independence Hall ([interiors.md](docs/interiors.md))
- [x] **Seven museums, libraries and bookshops inside:** the Art Museum, the Franklin Institute, the Parkway Central and Fishtown libraries, Head House Books, West Philly Book Nook and Friends' Central School ([museums-libraries.md](docs/museums-libraries.md))
- [x] **The Pulse arcade, Market Shift and McGillin's quizzo** ([side-games.md](docs/side-games.md))
- [x] **Wheelies and close passes** on motorcycles, dirt bikes and quads ([stunts.md](docs/stunts.md))
- [x] **Fishing** on the Schuylkill and the Delaware: 14 signed places, ten kinds of fish, a log ([fishing.md](docs/fishing.md))
- [x] **Heavy Rotation,** the recording studio off Girard with the 16-step beat maker ([studio.md](docs/studio.md))
- [x] **New sky:** volumetric clouds, pink and blue sunsets, and a day that passes, 30 minutes light and 10 dark ([sky.md](docs/sky.md))
- [x] **The far skyline and distant lights:** towers, street lamps, moving headlights and bridge lights, seen from across the city ([sky.md](docs/sky.md))
- [x] **Main menu** with its own logo, and the loading screen and Esc menu in the same look ([hud.md](docs/hud.md))
- [x] **Parked cars along the city's streets,** which can be stolen ([street-parking.md](docs/street-parking.md))
- [x] **Nunzio's tire runs, clinic escorts and the car theft games**; the pulse box was already in with the phone ([crime-work.md](docs/crime-work.md))
- [x] **Short waits**: the next bus or train comes in from out of sight soon after you reach a stop or platform, and trains stand at stations for less time ([buses.md](docs/buses.md), [rail.md](docs/rail.md))
- [x] **People in train stations,** who also board, ride and get off ([npcs.md](docs/npcs.md))
- [x] **Chinatown** with its gate ([chinatown.md](docs/chinatown.md)), **Eastern State Penitentiary** at real size ([penitentiary.md](docs/penitentiary.md)) and **Willow Grove Park Mall** ([willow-grove.md](docs/willow-grove.md))
- [x] **The nine missing features from the main game's December 31 update,** listed [further down](#added-to-main-on-december-31-not-in-the-counts-above)
- [x] **All 200 city challenges** ([city-games.md](docs/city-games.md))
- [x] **Weapon attachments:** ten parts for 16 guns ([guns.md](docs/guns.md))
- [x] **SEPTA+,** the line builder after the story ([septa-plus.md](docs/septa-plus.md))
- [x] **Four musician missions and three side stories** ([side-stories.md](docs/side-stories.md))
- [x] **Five bank heists, 12 Tow Crew lots, Rita's Impound and ten traffic jams** ([heists.md](docs/heists.md))
- [x] **Bank, 19 homes, seven car dealers, three body shops and a garage** ([bank-homes-cars.md](docs/bank-homes-cars.md))
- [x] **The phone (Y)** with its apps ([phone.md](docs/phone.md)), and the **13 neighborhood minigames** ([hood-games.md](docs/hood-games.md))

December 31:

- [x] **Shops you walk into,** 28 kinds ([stores.md](docs/stores.md))
- [x] **New UI:** calm HUD, Esc menu, map search, one style for every panel ([hud.md](docs/hud.md))
- [x] **Slower XP:** practice targets, police and skill levels no longer race you to the top ([skills.md](docs/skills.md))
- [x] **Police rework,** merged December 31: witnesses and 911 calls, a search area you can escape, roadblocks, and a helicopter that circles high up ([npcs.md](docs/npcs.md))
- [x] **Saved game, cash, inventory, food and quest markers** ([ride.md](docs/ride.md))
- [x] **30 stamp minigames,** with a skill boost for every star ([minigames.md](docs/minigames.md))
- [x] **The 12 friend quests** and their gifts ([friend-quests.md](docs/friend-quests.md))
- [x] **11 bosses,** opened by XP level ([bosses.md](docs/bosses.md))
- [x] **The rest of the main story:** opening film, first lesson, Gridlock, seven floors, the ending ([main-story.md](docs/main-story.md))
- [x] **31 more random events,** disasters included, run by script, not played by a person yet ([events.md](docs/events.md))
- [x] **Jobs, driving shifts, deliveries and five races** ([jobs.md](docs/jobs.md))
- [x] **Gun sounds and models:** supplied recordings, nine new models and the HMLMG ([guns.md](docs/guns.md))
- [x] **Super speed blows up vehicles** that block your bus, trolley or train
- [x] **Car traffic** in the city, New Jersey, the Main Line and the suburbs ([traffic.md](docs/traffic.md))

## Who is on what

Check here before starting something, so nothing is built twice.

| Work | Status |
| --- | --- |
| Collectibles and the corkboard | Built, waiting for the owner's play test ([collectibles.md](docs/collectibles.md)) |
| Main story: dungeon, Gridlock, the acts, the ending and SEPTA+ | Built, waiting for the owner's play test. Another agent has the story; ask before changing it. |
| Suburban highways, buses, New Jersey, cars | Other agents had these. Ask the owner before starting |

Work in progress arrives as pull requests into `dox-branch-map-rebuild`. If a row here is old and no branch or open pull request matches it, ask the owner whether it is free.

## What to do next

A suggestion, not the owner's decision. Nobody is known to have started these.

1. Play through what is built and fix it: [part 4](#part-4-built-waiting-for-the-owners-check).
2. Places to go inside, with new rooms.
3. ~~Collectibles and keepsakes~~: built.
4. Railroad crossings and the other free activities.
5. Citywide inspection, optimization and graphics.

## Porting rules

- **Reuse the main game.** Friends, Dolores, the final boss, the SEPTA models and the funny events can come straight over. "we just update their placements. we can make it slightly more polished, but leave it jank since thats its charm."
- **Rebuild the interiors.** The old rooms are not good enough; keep their tasks.
- **Leave out** anything redundant, and features added to the main game from January 1, 2027.
- **Copy newer files over first.** This branch still loads most of the original's quest and minigame files but never starts them, and some differ from `main`. It lacks the newest ones altogether: clinics, tire runs, food effects and railroad crossings.
- **Move everything.** The original map is 0.3 of real size, so its stored x and z positions are wrong here. The 30 stamp places and the friends have real latitude and longitude in the code (`SITES` in `js/places.js`, `FRIENDS`).
- **Hook in** with `Quests.by.<id>.run`, `Ride.earn` and `Skills.award` ([ride.md](docs/ride.md)).

## Part 1: changes and new ideas

### Leveling and quests

- [x] XP, levels, skill map and the five gun skills
- [x] Slow XP down
- [x] Quest list with markers, nearest first
- [x] The other seven skills, with stamina, crouching, blocking and close and thrown weapons ([skills.md](docs/skills.md))
- [x] Friend quests that pay XP instead of a stamp, so players explore freely ([friend-quests.md](docs/friend-quests.md))
- [x] Tie the 30 stamps into leveling and progression: every star is 100 XP for a skill the player picks, and a stamp is 100 XP toward the character level (docs/minigames.md)
- [x] Decide what opens the bosses: the XP level. The levels are a first guess in one table ([bosses.md](docs/bosses.md))

### Police and people

- [x] Rework how police spawn, notice crime, approach and lose you
- [x] Helicopter higher up, on a circling path
- [ ] Check whether three or more wanted dots are still too deadly after the rework
- [ ] Tank drives through poles and thin trees
- [ ] Walkers sometimes pace back and forth
- [x] People in the parks, with dogs, on benches and on the grass
- [ ] More things for people to do: reading on benches, haggling in the street, plus ideas from the main game
- [x] People in the train stations and on the trains: waiting, wandering, getting on and off ([npcs.md](docs/npcs.md))
- [x] Passengers on buses and at bus stops, who get on and off: at most 30 at a time, near you ([buses.md](docs/buses.md))
- [ ] Shop, quest and story characters, and vendors. The 12 friends and CJ are in

### Guns

- [x] Flames, rockets that explode on the ground, tracers from the muzzle, bow, weapon wheel, new sounds
- [x] Weapon attachments: ten parts for 16 guns, sold at gun shop counters, P puts them on ([guns.md](docs/guns.md))
- [ ] Try rockets inside a station; that last fix was never run
- [x] Shops you walk into: 28 kinds, inside the real buildings, with guns sold in the gun shops
- [x] Supplied models for nine guns, and the HMLMG as a new gun
- [x] Better recordings for the MP5, Thompson, nailgun and Barrett

### Cars and driving

- [x] Driving 36 vehicles, crashes, burnout smoke, climbing on hoods and roofs
- [x] Traffic in the city, and taking a car that has stopped
- [x] Traffic in New Jersey, the Main Line and the suburbs, with signals where the records put them
- [ ] Traffic leftovers: cars brush in busy crossings, some turns cut a curb
- [x] Parked cars along the city's streets ([street-parking.md](docs/street-parking.md))
- [ ] Parked cars in open lots (on hold), and along streets past the city line
- [x] Car repairs: body shops fix and respray ([bank-homes-cars.md](docs/bank-homes-cars.md))
- [ ] Trains hitting cars
- [ ] Dents, and poles and signs that break
- [ ] Riders thrown off motorcycles in a crash
- [x] Riding Indego bikes ($1 at any dock) and your own bike after Dox's quest

### Places

- [x] **Chinatown:** the Friendship Gate, tiled roofs, balconies, signs in two languages and lanterns ([chinatown.md](docs/chinatown.md))
- [x] **Willow Grove Park Mall:** store fronts, carousel, a garage you can walk, real lots ([willow-grove.md](docs/willow-grove.md)). The stores can't be entered
- [x] 30th Street Station, Franklin Institute and Reading Terminal at real size
- [x] Stadiums: Lincoln Financial Field, Citizens Bank Park, Xfinity Mobile Arena, Franklin Field, the Palestra and Liacouras Center ([stadiums.md](docs/stadiums.md)). The last three of these are outsides only
- [x] Eastern State Penitentiary at real size, with an open gate and seven cellblocks to walk ([penitentiary.md](docs/penitentiary.md)). The newer blocks are closed shells, and there are no exhibits

### Playing together

- [ ] Multiplayer where everyone sees the same players, cars, traffic and pedestrians (planned, not started)

## Part 2: main game content

Names and counts come from the original game's own data, `main` at `4bf4276a`. Nothing was played through for this list. Times and prices are the original's.

| Kind | In the original | Works in the 1:1 build |
| --- | --- | --- |
| Story bosses and dungeon floors | 5 line bosses, 6 lieutenants, 7 floors, 4 Gridlock fights | All of them |
| Stamp minigames | 30 | 30 |
| Friend quests | 12 | 12 |
| Musician missions and side stories | 7 | 7 |
| Neighborhood minigames | 13 | 13 |
| City challenges | 200 (10 games, 20 levels each) | 200 |
| Other minigames | 5 | 0 |
| Jobs, shifts, courier runs and races | 21 | 21 |
| Bank heists, tow lots, traffic jams, tire runs, clinic escorts | 34 | 34 |
| Random events | 34 | 34 |
| Places to go inside | 25, plus 19 homes | 10 (five downtown, the airport and the mall), plus 19 homes |

### Main story and bosses

The story runs in four acts, told by Dot over the radio and pushed forward by stamps and keys. "Stamps" here means passport entries, which quests, photos, jobs and races also earn.

#### Opening

- [x] Opening film: 45 seconds, ending with Dolores and the passport
- [x] First stop: the tutorial (walk, shoot, stamp, ride), which can be skipped

#### Line bosses, fought on a moving train

- [x] Signal Problem: the El, at level 3
- [x] Big Boot: Broad Street Line, at level 5
- [x] Double-Parked Derrick: the G trolley, at level 8
- [x] The Jersey Devil: PATCO, at level 11
- [x] The Phantom Express: the M (Norristown), at level 14

XP level opens all eleven here, instead of the first game's stamp counts.

#### The six lieutenants, fought on the street

- [x] Expired: parking meters by Rittenhouse, at level 6
- [x] Pothole Pete: Olney, at level 9
- [x] The Rotary: Logan Circle, at level 12
- [x] Lady Detour: Manayunk, at level 15
- [x] The Toll: foot of the Ben Franklin Bridge, at level 17
- [x] Rush Hour: South Philly, at level 20

#### Gridlock

Needs all 11 boss keys and all 12 friend quests.

- [x] Gridlock on the El: the first fight only cracks his shell
- [x] The Standstill: every person and car in the city freezes until the end
- [x] Level 1: Valet
- [x] Level 2: Impound
- [x] Level 3: Dead Letter Station
- [x] Level 4: The Waiting Room
- [x] Level 5: The Works
- [x] Level 6: Hall of Locks
- [x] Level 7: The Interchange
- [x] Final fight: The Driver, The Interchange, then Barnaby Gridley himself
- [x] The choice, the way back up and the parade
- [x] SEPTA+: after the story, build and run your own bus, trolley, rail, subway, skytrain and flying bullet lines, including one to a small Pittsburgh. Built, waiting for a play test: docs/septa-plus.md

#### Story extras

- [x] Dot's and Gridlock's radio calls: 12 story beats, plus Gridlock's taunts now and then. The call about his five banks comes at level 7
- [x] Seven tapes found in the dungeon
- [x] The corkboard at home that fills with what you know

### The 30 stamps

Each is a place with its own minigame, up to three stars and food to buy. Ten of them also give a permanent perk in the original. Those perks are not given here: a stamp boosts a skill instead (docs/minigames.md).

#### The El

- [x] Tower Theater, Upper Darby: Headline the Tower, a four-lane rhythm game
- [x] University City Food Trucks: Lunch Rush, build platters in ticket order (perk: +50% cash)
- [x] The Art Museum Steps: Seventy-Two Steps, run up and hop the tourists
- [x] Dilworth Park Ice Rink: Skate City Hall
- [x] Reading Terminal Market: Hoagie Architecture, stack the layers
- [x] Independence Hall Quizzo: Quizzo with Ben, eight questions
- [x] Spruce Street Harbor Park: Boardwalk Skee-Ball
- [x] Fishtown Arcade Bar: Trolley Invaders
- [x] Port Richmond Pierogi House: Babcia's Pinch Test (perk: slow health recovery)
- [x] The Pretzel Works, Frankford Ave: Do the Twist, trace the knot (perk: throw 25% faster)

#### Broad Street Line

- [x] Germantown & Erie Steaks: The Two-Foot Steak, an eating contest with Big Lou (perk: +25 health)
- [x] Cecil B. Moore Hoops: Big 5 Shootout
- [x] Chinatown Friendship Gate: Steam Table Reflexes, grab dumplings and dodge chili (perk: mustard splash)
- [x] Avenue of the Arts: Guest Conductor, a memory game
- [x] Magic Gardens: Fix the Mosaic, rotate the tiles
- [x] 9th & Passyunk: Work the Window, serve steaks (perk: +30% pretzel damage)
- [x] Snyder Ave Roast Pork: Work the Slicer (perk: 20% chance of a double hit)
- [x] Oregon Ave Water Ice: Scoop School (perk: +2 water ice)
- [x] South Philly Sports Complex: Home Run Derby

#### Girard trolley

- [x] Memorial Hall Train Room: Switch Tower, route the trains
- [x] The Philadelphia Zoo: Zoo Photo Safari
- [x] Eastern State Penitentiary: Cellblock 12, find three keys and avoid the wardens
- [x] Penn Treaty Park Pier: Shad Run, fishing

#### PATCO

- [x] Franklin Square Mini Golf: Philly Mini Golf, three holes
- [x] Camden Waterfront Aquarium: Shark Tunnel Shift, collect pearls
- [x] The Silver Rail Diner, Collingswood: Short-Order Shift (perk: 25% less damage)
- [x] Haddonfield Dino Dig: Marl Pit, 1858
- [x] Atlantic City Boardwalk: Defend the Fries from gulls, in its own scene reached from Lindenwold

#### Norristown High Speed Line

- [x] King of Prussia Mall Dash: Twenty Minutes to Close, a three-lane cart run
- [x] Main Street Zeps, Norristown: Zep Certification, never the lettuce (perk: move 15% faster)

### Quests and missions

#### The 12 friends

Each finished quest gives a gift that changes how you play and a wearable keepsake. Both are in.

- [x] Theo D, Fairmount: find a spring, gear and gauge for the Pretzel Cannon
- [x] Isaac, North Philly: ride all six kinds of transit, for a key that halves waits
- [x] James, Havertown: hit six home runs in his sandlot, for the Havertown Slugger bat
- [x] Luca Sella, Delancey Place: make three food deliveries, for $2 every minute you play
- [x] Lyle, Broomall: calm him through his first bus and El ride to City Hall, for the token finder
- [x] Dox, Manayunk: follow four clues to Valerie the gray sphynx, for your own bike and the cat
- [x] Jameo, 52nd Street: walk Winston the dog, then trade bars in a rhythm game, for Hype Man
- [x] Leo, Overbrook woods: walk with him and answer three questions, for +25 health
- [x] Gabe, University City: ride PATCO with him to a sealed tribunal and choose his fate, for a medical kit
- [x] Bryce, Bryn Mawr: clear the Tow Crew from three Lancaster Avenue corners, for the scoped carbine
- [x] Trey, Narberth: win three staged fights for his animation, then watch the premiere, for slow-motion dodges
- [x] Charlie and CJ, Villanova: race CJ, steal back grandpa's car, then unplug five speakers at the party while she chases you with a leaf blower

#### Musician missions

These are fictional cameos, and the game says so on screen.

- [x] Dream Run (Meek Mill), Strawberry Mansion: lead a bike pack, chase the flatbed, reach the stage in time and play the show
- [x] Two Rooms (Lil Uzi Vert and Kur), Francisville: record four city sounds, build a beat, race a generator across town and play the show
- [x] Wheels Up (Juice WRLD), the airport: find two bottles, talk him off the jet and walk him back
- [x] The Storage Job (Ally Lotti), South Jersey: scout, get a van, cut the alarm, raid the Harrowgate warehouse and drive the boxes home

#### Side stories

- [x] Chamounix Woods: a rave with two boss sets, Leor and CJ, and a choice of reward
- [x] Fountain of Youth Med Spa, Fairmount Avenue: sneak past the Injector, free Shukun with six syringes and take the free cheesesteak pass
- [x] All Hands on the Schuylkill: a tailgate radio starts a three-wave naval battle with ship, shore gun and jet. Losing leaves the stadiums in ruins on that save

### Minigames, jobs and crime

#### Neighborhood minigames

Stars add up to six prizes, ending with a solid gold sports car at 36. All in ([hood-games.md](docs/hood-games.md)), checked by script only.

- [x] Cut the Grass: Mrs. Delvecchio's lawn, Havertown
- [x] Leaf Wars: the Hendersons' yard, Media
- [x] The Morning Route: paper route, Springfield
- [x] League Night: bowling at Pike Lanes, Drexel Hill
- [x] Delco Rollover: pinball at Tilt! Arcade, Upper Darby
- [x] Corn Maze: the orchard, Media
- [x] Punkin Chuckin: the orchard, Media
- [x] Between the Posts: goalkeeping, Swarthmore
- [x] Everything Must Go: haggling with Dolores at a yard sale, Lansdowne
- [x] Head of the Schuylkill: rowing, Kelly Drive
- [x] Bocce with the Uncles: Marconi Plaza
- [x] It'll Fit: parallel parking on Wolf Street
- [x] Last Load: the laundromat horror shift. Three bags in 100 seconds while the Attendant hunts you

#### Other minigames

- [x] Market Shift: run three tickets at once in the Reading Terminal kitchen
- [x] Pulse arcade: Last train, South Street
- [x] Pulse arcade: Over the bridge
- [x] Pulse arcade: After hours
- [x] McGillin's quizzo: five questions for cash

The three Pulse cabinets share four modes: Four Keys, Drumline, Fruit Catch and Orbit. All five are in ([side-games.md](docs/side-games.md)), checked by script only. The cabinets and the quizzo are inside Pulse and McGillin's ([bar-rooms.md](docs/bar-rooms.md)); the kitchen is in Reading Terminal Market and on the sidewalk outside.

#### City challenges

Ten games, 20 levels each, spread over the whole map as gold G markers. All in ([city-games.md](docs/city-games.md)), checked by script only.

- [x] Corner store, work out the change: Morning rush, Snack run, Lunch break, Exact change, After school, Rainy day, Dinner rush, Late shift, Federal holiday, Weekend snacks, Bulk order, School supplies, Cold drinks, Fresh produce, Deli counter, Express lane, Night owl, Bus rush, Pantry restock, Last customer
- [x] Mural studio, repeat the pattern: Paint swatches, Brick tones, Block colors, Artist's study, Alley palette, Sunset mural, Spring flowers, City garden, Window trim, Market signs, Cool tones, Vintage posters, Neon paint, Workshop, River reflections, Festival colors, Transit tiles, Graffiti sketch, Gallery opening, Final coat
- [x] Transit workshop, stop the marker in the zone: Brake check, Door alignment, Welding bench, Wheel balance, Rail joint, Signal tune, Cable repair, Platform clock, Seat repair, Window fitting, Track gauge, Switch test, Motor tune, Fuse check, Workshop safety, Overhead wire, Night inspection, Brake pressure, Coupler fit, Final inspection
- [x] Market stall, catch the good packages: Apple harvest, Pretzel baskets, Tomato delivery, Flower shop, Fresh rolls, Produce truck, Bakery boxes, Book exchange, Tool pickup, Water bottles, Fruit market, Hardware delivery, Street festival, Picnic supplies, Coffee cups, Lunch bags, Plant nursery, Food drive, Magazine rack, Evening cleanup
- [x] Recycling center, sort into four bins: Bottle return, Cardboard day, Can collection, Park cleanup, Paper drive, Glass return, Metal pickup, Office recycling, School cleanup, Street cleanup, Warehouse sort, Market cleanup, Apartment move, Library sort, Community garden, Festival cleanup, Repair shop, Train station bins, Neighborhood drive, Zero waste
- [x] Signal planning desk, find a path through the grid: First junction, Cross-town link, Local service, School route, Depot access, Late connection, Park loop, River shuttle, Market connector, Suburban loop, University link, Factory loop, Museum line, Commuter rush, Airport feeder, Night service, Broad Street link, Interchange, Festival route, Last connection
- [x] Driving course, 3D slalom: Cone weave, Depot slalom, Rain test, Tight turns, Warehouse course, Long sweep, Delivery practice, Quick lane, Garage trial, Parking lot sprint, Bus yard, Weekend autocross, Hill practice, Street fair course, Precision pass, Night circuit, Chicane, Traffic cones, Club qualifier, Final slalom
- [x] Neighborhood cleanup, 3D collecting: Pocket park, Playground patrol, Riverside walk, Garden tools, Picnic cleanup, Campus courtyard, Trail repair, Alley sweep, Street fair, Library garden, Dog park, School yard, Community garden, Market square, Play court, Bicycle park, Bus stop cleanup, Museum courtyard, Block party, Weekend cleanup
- [x] Rec center, 3D target practice: Ring toss, Beanbag practice, Moving hoops, Target wall, Gym challenge, Carnival rings, Court practice, Team training, Arcade aim, Playground targets, Festival booth, Training wall, Speed targets, Indoor games, Weekend league, Field day, Precision challenge, Moving rings, Night tournament, Champion round
- [x] Parking practice, 3D parking: Parallel basics, Market delivery, Narrow bay, Reverse practice, Garage school, Depot parking, Compact space, Back alley, Courtyard spot, Delivery bay, Suburban driveway, Tight lot, School pickup, Night parking, Warehouse docks, Transit depot, Diagonal approach, Precision bay, Double turn, Final parking test

#### Street jobs

Jobs, shifts, deliveries and races are in ([jobs.md](docs/jobs.md)), checked by script only.

- [x] Pretzels on the Boulevard, Oxford Circle: sell at the red light and get off the road
- [x] Pump gas in New Jersey, Cherry Hill
- [x] Run a crane at Packer Avenue
- [x] Paint a mural, Callowhill
- [x] Sort scrap in Kensington
- [x] Busk on South Street: rhythm game
- [x] Walk dogs in Rittenhouse: four dogs around the square
- [x] Guide a tour of Old City: four real places with true stories
- [x] Haul crates on 9th Street: five deliveries, no running

#### Driving shifts and deliveries

- [x] Cab shift, 30th Street: four fares
- [x] Ice cream route, Havertown: six stops
- [x] School run, Springfield: seven stops in a school bus
- [x] Snack cake route, Navy Yard: five stores without crushing the cakes
- [x] Courier: Neighborhood rookie, one stop
- [x] Courier: Cross-town rush, one long stop
- [x] Courier: Dinner rush, three stops
- [x] Food deliveries from any food spot, without limit

#### Races

- [x] Kelly Drive Dash
- [x] Columbus Boulevard Sprint
- [x] Broad Street, Top to Bottom
- [x] Main Line Midnight
- [x] The Boulevard Dozen

#### Crime and street work

- [x] Bank heists, loud by day or quiet at night, where the money is yours only once nobody is chasing you: Gridley Savings Fund (Center City), Standstill Savings (East Passyunk), Third Federal Wait and Loan (Kensington), Delay and Trust (Chestnut Hill), Bank of the Middle Lane (Mayfair)
- [x] 12 Tow Crew lots to shut down: 69th Street, Kensington & Allegheny, Hunting Park, Grays Ferry, Port Richmond, Woodland Avenue, Strawberry Mansion, Washington Avenue, Frankford, 52nd Street, South Camden, Norristown
- [x] Rita's Impound, off Roosevelt Boulevard: the Tow Crew's boss fight
- [x] 10 traffic jams to bust: Broad & the Boulevard, City Ave & Monument, Washington & Columbus, Front & Girard, 63rd & Market, 22nd & the Parkway, Broad & Oregon, Main & Ridge, Torresdale & Kensington, 40th & Walnut
- [x] Nunzio's tire runs, four night dumps you can also clean up: Penrose Ferry Road, Milnor Street, the end of Allegheny Avenue, Hog Island Road
- [x] Clinic escorts: walk patients past protesters at Callowhill Women's Health and Spruce Hill Family Clinic
- [x] Car theft: timing games for lock, wires and starter, where noise brings police. Pulling out a driver at a stop already works
- [x] Robbing stores, new on this map: any shop you can walk into, with clerks who may be armed ([robberies.md](docs/robberies.md))
- [x] Pulse box puzzle: a three-light hack that distracts the crowd and gives speed (this map has no BOO meter)

How they work: [docs/crime-work.md](docs/crime-work.md).

### Random world events

Most need the player on the street, playing solo, with no mission running. The times are the original's own settings. Ported on 2026-12-31 and run by script on 2027-01-02, not played by a person yet: see [docs/events.md](docs/events.md) for what differs. Acts and stamps are XP levels now, all in `LEVEL` at the top of `js/events.js`.

#### Neighbors in trouble

One at a time, about every 3 to 5 minutes, from XP level 1 (was 2 stamps).

- [x] Loose turkey: catch it
- [x] Flat tire: tighten the lug nuts
- [x] Free hoagies: full health and extra speed
- [x] String band practice: do the strut
- [x] Runaway stroller full of groceries

#### Orange map marks

Up to five on the map at once, from the first stamp on.

- [x] Shakedown: Cone Heads charging people to cross
- [x] Block party: free food, health and speed
- [x] Hot delivery: roast pork against the clock
- [x] Corner crowd: hold a drift, donut or burnout for 4 seconds
- [x] A minute leak: grab stolen minutes from a grate (Act 2)
- [x] Runaway meter: chase it down (Act 2)
- [x] Chrome convoy: fight Gridlock's best goons (Act 3)

#### Crimes to photograph and report

A scene about every 1 to 3 minutes: 72% crimes, 28% harassment.

- [x] Vandal spraying over a mural
- [x] Porch pirate
- [x] Car break-in
- [x] Catalytic converter thief
- [x] Tire dumper
- [x] Somebody being harassed: step in with words or fists. Five different victims

#### Natural disasters

Every 8 to 14 minutes by default. Players can start one or turn them off. Each has a warning, a path on the minimap and its own way to survive, and pays $30 the first time.

- [x] Tornado
- [x] Volcano
- [x] Tsunami
- [x] Earthquake
- [x] Hurricane
- [x] Hailstorm

#### Parties and car meets

- [x] House party: music from a real house nearby, about every 3 to 5 minutes
- [x] Warehouse rave: the same, at night
- [x] Street takeover: about every 3 to 5 minutes. Drift in the circle for up to $300; the crowd scatters if a bus or car hits someone

#### Attacks

- [x] Street ambush: goons find you every 2 to 3 minutes, from the first stamp on
- [x] Train fight: goons board while you ride, at least 30% per leg after two quiet legs
- [x] Knife attacker: 30% chance every 5 minutes
- [x] Shooter: 3% chance every 5 minutes
- [x] Pickpocket: 35% chance every 4 minutes. They take 1 to 20 percent of your cash, and you have a minute to get it back

#### Traffic gone wrong

- [x] Daredevil: 1 in 100 people steps out on a green light
- [x] Fed-up driver: block a car for 30 seconds, or a bus for 60, and they ram you

#### Always running in the background

These are not in the count of 34, but the city needs them to feel the same.

- [x] Police, wanted level, helicopters and tank
- [x] Bystanders with guns, and panic that spreads
- [x] Crowds that follow the hour
- [x] Car traffic that turns, queues and makes room for police (everywhere)
- [ ] 31 railroad crossings with gates, where trains hit whoever stays on the track
- [x] Goon types, each with its own attack: Cone-Head, Boot Crab, Rogue Pigeon, Road Rager, Delay Phantom, Ticket Bandit, Out-of-Town Fan, Repo Man, Red Light Camera, Riot Plate and the Tow Crew. Crews with a lockbox on corners ([events.md](docs/events.md))

### Everything else to do

#### Places to go inside, with their task

The interiors need a rebuild; the tasks are what to keep. How a room plugs in, and how the done ones were measured: [interiors.md](docs/interiors.md). The bars, restaurants, arcade and apartments: [bar-rooms.md](docs/bar-rooms.md).

- [x] City Hall: find the tower elevator and go up
- [x] Reading Terminal Market: eat, then feed the pig
- [x] 30th Street Station: find three lost suitcases
- [x] The Wanamaker Building: play the organ
- [x] Philadelphia Museum of Art: straighten three crooked paintings
- [x] Independence Hall: sign the sheet
- [x] The Franklin Institute: walk through the Giant Heart in order
- [ ] Eastern State Penitentiary: find the tunnel
- [x] King of Prussia mall: get upstairs to the food court (built, waiting for the play test: [notes](docs/airport-mall-interiors.md))
- [x] McGillin's Olde Ale House: play quizzo
- [x] Ralph's Italian Restaurant: eat a whole dinner
- [x] Dalessandro's Steaks: order right
- [x] Friends' Central School: sort the library returns
- [x] Switchback Apartments, Manayunk: find the parcel
- [x] The Velvet Room: run the stage lights
- [x] Pulse Rhythm Arcade: clear all three cabinets
- [x] Free Library, Parkway Central: read the Friends stories
- [x] Free Library, Fishtown: the same
- [x] Head House Books: the same
- [x] West Philly Book Nook: the same
- [x] PHL Terminal A: read the transit board (built, waiting for the play test: [notes](docs/airport-mall-interiors.md))
- [x] PHL Terminal B: the same
- [x] PHL Terminals C & D: the same
- [x] PHL Terminals E & F: the same
- [x] Fountain of Youth Med Spa: see Side stories

#### Homes

- [x] 18 homes to buy: Kensington, Frankford, West Philly, South Philly, Fishtown, Manayunk, Rittenhouse, Gladwyne, Queen Village, Drexel Hill, Cherry Hill, Havertown, Collingswood, Conshohocken, Mount Airy, Media, Haddonfield, Chestnut Hill ([bank-homes-cars.md](docs/bank-homes-cars.md))
- [x] Charlie's guest wing, free after his quest
- [x] Decorating: 21 things to buy, paint and floors, with usable items such as a pool table, jukebox, piano, drums and telescope
- [x] Sleeping, cooking and having people over

#### Collectibles

- [x] 16 landmark photos: Love Letter Murals, the skyline, City Hall, I-95 traffic, Ben Franklin Bridge, the Delaware, Battleship New Jersey, Camden Waterfront, Walt Whitman Bridge, PSFS sign, Zoo Balloon, Boathouse Row, Art Museum, Eastern State's walls, the Main Line in autumn, Bridgeport Viaduct
- [x] 16 plaques: Delaware County Courthouse, Media Theatre, St. Thomas of Villanova, Parrish Hall, Indian King Tavern, Haddy the Hadrosaurus, Scottish Rite Auditorium, Swedish Log Cabin, Lansdowne Theater, Anthony Wayne Theater, Nitre Hall, Cliveden, Sedgwick Theater, Merion Friends Meeting, Penn Treaty Park, Fleisher Art Memorial
- [x] 40 garden gnomes
- [x] 118 lost SEPTA tokens
- [x] 14 keepsakes from friends and musicians, one worn at a time
- [ ] 4 keepsakes from places to go inside: ready, waiting for the rooms

#### Free activities

- [x] Fishing: both rivers, 14 named spots, 10 kinds of fish ([fishing.md](docs/fishing.md))
- [x] Recording studio off Girard: build and save 16-step beats ([studio.md](docs/studio.md))
- [ ] Three rolling goals at a time, such as driving 4 km or finding a gnome
- [x] Wheelies and close passes for points and cash ([stunts.md](docs/stunts.md))
- [ ] BOO meter, style and hoagie-to-cannon street fighting
- [ ] Food effects: too many cheesesteaks and pretzels back you up and slow you down. Check what the pharmacies already sell ([diseases.md](docs/diseases.md))
- [ ] Career perks: a point per promotion for health, ice capacity, healing or pay, plus one equipped keepsake
- [x] Rider IDs: other names and outfits to switch between
- [ ] Dismemberment and ragdolls, scorched wreckage, and a switch to turn gore off (guns already leave blood)
- [ ] Map filters, and question marks that get their name when you visit
- [ ] Phone version with touch controls
- [x] Dealers, body shops, garage: seven dealers and three body shops ([bank-homes-cars.md](docs/bank-homes-cars.md)). Boosts came with driving
- [x] Bank account, seven ATMs, debit, three made-up stocks and a 401(k) with a job match ([bank-homes-cars.md](docs/bank-homes-cars.md))
- [x] In-game phone (Y) with apps: jobs, leads, tip line, social feed, music and rider IDs
- [ ] Sandbox: ramps, trampolines, crates, barrels, walls, cones and city repair
- [ ] Breaking the city: rockets and explosions that take down buildings
- [ ] Friends' songs, radio stations and music on foot
- [ ] Multiplayer rooms with shared cars, police and damage
- [x] Driving cars and motorcycles
- [x] Driving trains and trolleys, with super speed
- [x] Driving buses on their real routes
- [x] Chained hops

### Added to `main` on December 31, not in the counts above

These joined the main game after the list above was made (#95), before the January 1 cutoff. All but the last are in the 1:1 build.

- [x] Fine Lil Jawn's cookie bakery, 27th and Snyder (#81)
- [x] Twenty-One Days, the Ebola prevention quest (#82)
- [x] Dunking, strength training and breakable backboards (#83)
- [x] Express trains on the real SEPTA timetable (#84)
- [x] Climbing wall in Crum Lynne (#85)
- [x] mighty old x wise dox, a fortune teller in 12 weird places (#86)
- [x] Cornhub, the in-game food app (#87)
- [x] Heavier body types, trans characters and eight neighbors (#88)
- [x] Diseases, treatments, walk-in clinics and floods (#89)
- [x] Woods Party mission, 69th and Sherwood (#90)
- [x] Jawn Snapper, the in-game photo app (#91)
- [x] Bad Jawn Locater, the dating app (#92)
- [x] Partners and kids get into the car with you, doors and all ([cars.md](docs/cars.md))
- [ ] Shukun's rebuilt model (#69, still open on `main`)

## Part 3: map, transit and fixes

Coordinates are x (east), z (south) in meters. [handover.md](docs/handover.md) and [highways-todo.md](docs/highways-todo.md) hold the full lists of spots, tools and traps; this is the short version.

### Bugs the owner reported

- [x] Can't jump on bridges
- [x] Can't walk onto stoops or house stairs (city porches work; suburban porches still stop you at the top step)
- [x] Trees clip into roads
- [x] I-76 and the Schuylkill missing from the player map
- [x] Burnouts should spawn smoke
- [x] Radio towers over Manayunk vanish when you get close ([sky.md](docs/sky.md))

### Roads, highways and ground

- [x] Road clipping and roads too rough to drive: much improved, with the spots below left
- [ ] Bridge ends that still stop a walker or look wrong
- [ ] City highway spots: ground above the road, tight overlaps, low bridges and steps
- [ ] Suburban highway leftovers, such as the tight interchange near (5238, 8749)
- [ ] Floating highway west of the river (39.96036, -75.18189): check whether later work fixed it
- [ ] Anderson Ave in Ardmore climbs the rail bank and cars get stuck, near (-10850, -6235)
- [ ] I-95 by the airport is drawn at 0.7 m and should be about 11 m high, (-8536, 8440)
- [ ] Support pillars at I-95 by the Ben Franklin Bridge
- [ ] Uneven ground west of I-95, between the highway and the rowhouses
- [ ] I-76 by Manayunk: a hillside covers a corner of the road, (-6797, -9207)
- [ ] Thin curb-like line down the middle of the Delaware, for example (2490, 60)
- [ ] Find why Aramingo Ave at I-95 draws slower

### Transit

- [x] El, Broad Street Line, Regional Rail, trolleys, and PATCO to Lindenwold, all drivable, with super speed on F
- [x] Buses on 141 routes with real stops and signs, SEPTA's December 2026 network ([buses.md](docs/buses.md))
- [ ] Station overhaul: every station and route in full detail, checked against photos (on hold until the owner says so)
- [ ] Station stairs that sit clear of the road and parallel to it
- [ ] 30th Street lower station and tunnel models
- [x] Shorter waits: the next bus or train comes in from out of sight, and trains stand at stations for less time ([buses.md](docs/buses.md), [rail.md](docs/rail.md))
- [ ] Bus stops on bridges have no pole, and a few routes float or sink where heights jump
- [ ] Citywide train clearance scan, then the underpass and ramp checks

### Buildings, trees and parks

- [x] Industry, factories, ports and walkable piers
- [x] Map past the city line, which 23 of the original landmarks need
- [x] Made-up fountains in playgrounds and rec centers: decided
- [ ] Manayunk visual update, with its real, distinct bridges. The owner wants it "eventually"
- [ ] Piers 3, 5 and 9 and Navy Yard Piers 4 and 5: sheds fill the decks, leaving only a ledge to walk on
- [ ] Trim 87 suburban tree crowns that hang over train tracks
- [ ] Ground spike under the Henry Avenue Bridge blocks a Wissahickon trail, (-4604, -10102)
- [ ] Climbable porches on the Wissahickon landmarks

### Final pass

- [ ] Citywide inspection
- [ ] Before the game is ever sold: the voices and the spa's sounds (ElevenLabs) and the friends' songs (Suno) were made on free plans that don't allow commercial use. They need paid plans and new recordings ([SOURCES.md](SOURCES.md))
- [ ] Optimization update
- [ ] Graphics update

## Part 4: built, waiting for the owner's check

- [ ] New UI, slower XP and the police rework
- [ ] Saved game, cash, inventory, food and quest markers
- [ ] 30 stamp minigames and the 12 friend quests
- [ ] 11 bosses: difficulty and the levels that open them
- [ ] Random events and disasters. Parties, car meets and the six disasters now run start to finish by script (`raw/rig/parties-disasters.cjs`); nobody has played them yet
- [ ] Jobs, driving shifts, deliveries and races: times, pay and difficulty
- [ ] Shops you walk into, the phone and its apps
- [ ] Short waits, and people in the train stations. The speed with a full station is unmeasured
- [ ] Chinatown, Eastern State Penitentiary and Willow Grove. Colors and small details are partly estimates, since few photos could be downloaded
- [ ] The 13 neighborhood minigames and the 200 city challenges. Every other challenge level was played by script, and XP is a first guess
- [ ] Weapon attachments
- [ ] The nine December 31 features: diseases, the Ebola quest, Woods Party, wise dox, express trains, dunking, climbing, the bakery, the neighbors
- [ ] Bank, homes, car dealers and body shops
- [ ] Heists, Tow Crew lots and traffic jams: difficulty
- [ ] Musician missions and side stories: difficulty, and the stage shows, which the script won without playing
- [ ] The main story from the opening film to the ending, and SEPTA+ costs and fares
- [ ] New gun sounds and models
- [ ] Super speed explosions
- [ ] Car traffic, city and suburbs
- [ ] Buses and stadiums
- [ ] Player and movement, dev mode
- [ ] Guns, XP, levels and the five gun skills
- [ ] The other seven skills, stamina, crouching, close and thrown weapons, goon types, crews on corners
- [ ] People, and street trouble: pickpockets, knife attackers and shooters
- [ ] Driving cars and motorcycles, train driving and super speed
- [ ] Store name variety and citywide street details
- [ ] Real-size city with hills, buildings, main landmarks and the suburbs
- [ ] Streets, highways, bridges, underpasses, crosswalks and painted ground
- [ ] Trains and trolleys, with PATCO to Lindenwold
- [ ] Rittenhouse Square, the Wissahickon and street trees
- [ ] Airport, ports, piers and industry
