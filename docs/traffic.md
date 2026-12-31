# Car traffic (1:1 map)

Cars drive on every street, ramp and expressway, in the city and past its line: New Jersey, the Main Line, Delaware and Montgomery County. How many there are follows the street and the hour of the day.

## How much
- **Cars a day.** Named streets start from the count on their busiest stretch (raw/rebuild/hand/traffic-counts.txt: FHWA's highway counts, and DVRPC's 2019 counts for Center City). A whole street gets 0.62 of that peak, held to what its class of street can carry. Streets with no count get a typical figure for their class. Expressways and Roosevelt Boulevard are set by name. All of it is an estimate.
- **By the hour.** `HOURS` in js/traffic.js: the share of a day's cars in each hour, one list for streets (DVRPC, 446 streets) and one for expressways (PennDOT).
- **On the road at once** = cars an hour / average speed. The average speeds are guesses. At most 220 cars exist at a time, all within 330 m of you. At rush hour Center City and I-95 want slightly more than that.
- **Past the city line** fourteen busy roads (West Chester Pike, Baltimore Pike, Marlton Pike and so on) start from their FHWA count, the same way. Everything else is a typical figure: 20,000 cars a day on a primary road, 9,000 on a secondary or tertiary one, 500 on a residential street, and 17,500 for each lane of an interstate.
- Double-parked cars, parking cars, weekends, holidays and events aren't in it.

## Code
| Where | What |
| --- | --- |
| js/traffic.js | `Traffic`: lanes, driving, corners, drawing. `Traffic.amount` 0 none, 1 real. `Traffic.a` the cars. `/?notraffic` turns it off |
| map/traffic.bin | Baked lanes for each direction of each street, with stop lines and cars a day |
| raw/rebuild/traffic.py | Makes it: `python3 raw/rebuild/traffic.py SCRATCH` (about 3 minutes; the scratch folder is the one of raw/rebuild/buslanes.py, docs/buses.md) |
| map/traffic-outer.bin | The same for the land past the city line, added to the city's when the game loads. `?nosuburbs` leaves it out |
| raw/rebuild/suburb/traffic.py | Makes it: `python3 raw/rebuild/suburb/traffic.py` (half a minute, needs no scratch folder; `pip install numpy scipy shapely`) |
| Dev panel, World | Car traffic: None, Light, Real, Double |

Cars keep their distance, stop at the painted line, obey the signals of js/street-details.js, take turns at all-way stops, give way when turning left, wait for people, buses and trolleys, change lanes for a turn, and pull over for sirens. Stand beside a stopped car and press E to take it: the driver runs, and it counts as a crime. A car that is hit becomes an ordinary car with its own damage.

Run traffic.py again after streets, bridges or lane markings change, then raw/rebuild/suburb/traffic.py. The second one also has to run after map/suburb, map/highway or map/outer.bin change, because it reads the finished pages back.

Past the city line:
- 1,494 corners have a signal where the records put one: PennDOT's list in Pennsylvania, OpenStreetMap in New Jersey (`raw/rebuild/suburb/signals.json`, metres; `map/street/signals-outer.bin` is what the game reads). West of x -18660 (Media, King of Prussia mall and beyond) no record was at hand, so 121 corners where two bigger roads meet are lit by guess. Elsewhere side streets stop, equal or busy crossings are all-way stops, ramps give way.
- A street that reaches a city corner shares that corner and its signal. One that runs into the middle of a city street (City Avenue) cuts it in two there.
- The Ben Franklin Bridge, the Betsy Ross Bridge and Woodhaven Road have no heights in map/traffic.bin; they get them from the file outside and from js/east.js. Before, cars there drove on the river bed or under the deck.

## Tests
With `python3 play.py 8172` running:
- `node raw/rig/traffic.cjs 8172 cityhall clarion`: numbers, speed, cars inside each other, off the road, jumps in height. `HOUR=8`, `SECS=30` and `SHOT=folder` are optional.
- `node raw/rig/traffic-play.cjs 8172`: taking a car, hitting one, police, the panel.

## Not done
- 45 recorded signals past the line found no corner of ours within 32 m. Stop signs are obeyed there but not drawn.
- Past the city line: service roads and parking lots have no traffic. About 2.5% of the lanes don't connect to the rest, and about 50 ramps stop short of their street, so cars vanish there once nobody looks. A 2.5 m height step on a Betsy Ross Bridge ramp at (7644,-3904), and Anderson Avenue in Ardmore still climbs the rail bank.
- In heavy traffic some cars still brush each other in a crossing: about 18 pairs in 40 seconds among 220 cars at City Hall at 5:30 PM.
- Some turns and lanes cut over a curb, for example by City Hall at (79,-1), and there are small steps in height on an I-95 ramp at (2063,-153) and larger ones (2.8 m) at (-1015,-783).
- Trolleys don't brake for cars. Wheels don't turn. Other players in a room see their own traffic.
- Never tried on a real graphics card. In the test browser it takes about 1 ms a frame for the logic.
