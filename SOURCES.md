# Photo and data sources for version 4.5
Photos were looked at to get shapes, colours and layout. None are in the game or in this folder.

69th Street: Wikimedia Commons, Category:69th_Street_Transportation_Center (SEPTA69thStreetTerminalExterior2007.jpg, SEPTA69thStreetTerminalExterior2017.jpg, 69th_Street.jpg, 69thStrTerminalFront1908.jpg, 69th_Street_Transportation_Center.jpg and _2.jpg, SEPTA_Light_Rail.jpg); SAH Archipedia node 18010 (McClatchy Building); Wikipedia, 69th Street Transit Center.

Other places, from Wikimedia Commons searches and categories:
- City Hall (Category:Philadelphia_City_Hall), Dilworth Park, Clothespin
- 30th Street Station (William H. Gray III 30th Street Station (53585709922).jpg)
- Suburban Station, Market East entrance (Jefferson Station), Fashion District
- Frankford, Fern Rock, Olney (also Wikipedia, Olney Transit Center), 40th Street Portal, Broad and Erie
- Walter Rand Transportation Center, Norristown Transit Center, Bryn Mawr station
- Lincoln Financial Field aerials, Citizens Bank Park, South Philadelphia Sports Complex
- Penn's Landing, Category:Temple_University, Main Street Manayunk, Philadelphia Museum of Art

No good photo match, so not remodelled: Fishtown, the Italian Market (it keeps its version 4 awnings) and the Art Museum's wings. 15th Street is covered only by the Clothespin and the Dilworth Park entrances.

Streets, tracks and bridge tags: (c) OpenStreetMap contributors, ODbL. Buildings and places: Overture Maps Foundation. Elevation: USGS 3D Elevation Program, public domain. No Google data.

Ground colours (img/aerial.jpg, built by raw/air/fetch.py): USGS The National Map, Imagery Only, public domain.

# Version 6 places
Built from written descriptions. Four were then corrected against photos on Wikipedia (looked at only, none in the game): Media Theatre, Anthony Wayne Theater and Indian King Tavern (exterior photos in the Media, Wayne and Indian King Tavern articles), and the courthouse clock tower (an old postcard in the Delaware County Courthouse article, so it may not match today). A painting of Cliveden was also seen. The plaque texts in js/sights6.js use only facts from these pages or common history.
- Delaware County Courthouse, Media Theatre: philadelphiaencyclopedia.org/locations/media-pennsylvania
- St. Thomas of Villanova: sah-archipedia.org/node/18028. Parrish Hall: node/18003. Swedish cabin: node/18013 and swedishcabin.info/history. Cliveden: node/18572. Merion Friends Meeting: node/18317 and lowermerionhistory.org/?p=143145. Art Museum wings: node/18509
- Indian King Tavern: nj.gov/dca/njht (Indian King Tavern page). Haddy: cbsnews.com/philadelphia (hadrosaurus-foulkii-bronze-sculpture-new-jersey)
- Scottish Rite Auditorium: whyy.org/articles/collingswood-architectural-tour-photos. Sedgwick Theater: whyy.org/articles/look-art-deco-palace-mt-airy
- Lansdowne Theater: cinematreasures.org/theaters/1808. Anthony Wayne Theater: cinematreasures.org/theaters/10430
- Nitre Hall: haverfordhistoricalsociety.org/nitre_hall. Penn Treaty Park: philart.net/landmark/Penn_Treaty_Park/113.html. Fleisher Art Memorial: fleisher.org/?p=19670
- The orchard is made up, in the spirit of the farm markets near Media (linvilla.com/about was read for what they do in October).
Not certain: Cliveden's roof and dormers, the Swedish cabin's chimney, the Sedgwick's marquee are not described on those pages and are a best guess.

# Version 7 places
Wikimedia refused nearly all downloads. The Library of Congress survey photos (Historic American Engineering Record, public domain) were opened after the first version 7 build and compared with the game. No photo is in the game.
Matched to a photo:
- Spring Garden station on the El, in the middle of I-95: Spring_Garden_MFL;_Southbound_Train.jpg, Wikimedia Commons
- The El over Market Street, columns at the kerb: HAER PA-3708 (56th Street), PA-3707 (63rd Street), PA-3711 (46th Street). These show the old steelwork; the line has since been rebuilt.
- The El leaving Market Street near 66th Street: PA-3702. Crossbeams were shortened to end at their columns because of it.
- Manayunk Bridge: PA-3761 (colour). Rebuilt from it: thick piers, deep round arches, small arches under the deck.
Looked at, nothing changed: PA-3703 (69th Street Terminal), PA-3705 (Millbourne; the photo shows two side platforms, the game has one in the middle), PA-3746 (Mill Creek Bridge, not modelled).
From written sources only:
- The El's tunnel mouth in the median of I-95 beside the Ben Franklin Bridge, and its way out under the southbound lanes and over Front Street: railfanguides.us/septa/market, and Wikipedia, Spring Garden station (SEPTA Metro)
- The El's west portal at 44th Street, in the middle of Market Street: railfanguides.us/septa/market
- PATCO coming to the surface in Camden: Wikipedia, PATCO Speedline. That it runs between the roadways of I-676 there is from general knowledge.
From general knowledge and the map data, not checked against any source: Girard Avenue Bridge over I-76, the Media trolley over I-476, the Sharon Hill trolley and Springfield Road under the Media line, North and South Gulph Road at DeKalb Pike, the Shawmont crossing, the parallel Regional Rail tracks, and everything else in js/fixes.js.

# Version 8 sources
Routes, stops and paths: SEPTA's public schedule feed (bus and rail files, winter 2026-27 schedule). Every route in it with scheduled trips that reaches the map is in the game. Route colors, numbers and end points come from the same feed.
- 142 bus routes (139 buses, plus trackless trolleys 59, 66 and 75), 6 subway and El lines, 9 trolley lines, 13 Regional Rail lines.
- In the feed but with no trips, so not built: MANN, T_BUS, D1_BUS, D2_BUS, M1_BUS, NOR_BUS, WTR_BUS.
- Real routes that never reach the map: 127, 132, 135, 204, 206, 310.
- SEPTA's network changes planned for February 21, 2027 are not applied.
- Stops are thinned: the map is 0.3 scale, so about 4,117 are kept. Both directions share one path.
- Where the map has no matching road there is a gap: 44, 111 and 123. Open ends: 52, 56, 97, 124 and 125.
- The last stretch of the Fox Chase and Trenton lines is drawn from the feed because the track data stops short.
Streets for the new routes: OpenStreetMap, the same extract and license as before (© OpenStreetMap contributors, ODbL).
The textures, normal maps and roughness maps are generated by the game's own code. No photo or downloaded texture is in the game, and the sky is computed, not photographed.

# Version 8.5 sources
Everything on the plaques and in the new places was written from these pages (read December 27 and 28, 2026). No photo was used in the game, and no Google Street View or Earth.
- City Hall: en.wikipedia.org/wiki/Philadelphia_City_Hall, visitphilly.com. Independence Hall and its Assembly Room: nps.gov/inde (Assembly Room page, and the furnishings article).
- Wanamaker Building: en.wikipedia.org/wiki/John_Wanamaker_Store and Wanamaker_Organ (28,762 pipes; the store closed March 23, 2025). 30th Street Station: en.wikipedia.org/wiki/30th_Street_Station.
- Reading Terminal Market: en.wikipedia.org/wiki/Reading_Terminal_Market. Eastern State: easternstate.org. Franklin Institute: en.wikipedia.org/wiki/The_Giant_Heart, fi.edu (Franklin memorial). Diana: associationforpublicart.org.
- King of Prussia: en.wikipedia.org/wiki/King_of_Prussia_(mall). McGillin's: mcgillins.com/history. Ralph's: ralphsrestaurant.com/history, hmdb.org marker 239749, Inquirer July 7, 2020. Dalessandro's: en.wikipedia.org/wiki/Dalessandro%27s_Steaks.
- Jobs: philaport.com (Packer Avenue Marine Terminal), an Inquirer list of iconic Philadelphia jobs (median pretzel seller), en.wikipedia.org/wiki/Filling_station_attendant (no self-serve gas in New Jersey), en.wikipedia.org/wiki/Mural_Arts_Program.
- Old City tour: en.wikipedia.org pages for Christ Church, Elfreth's Alley, Betsy Ross and Christ Church Burial Ground.
Rooms are simplified and smaller than the real ones, and the layouts are the game's own. The Wanamaker Building stands on part of its real block because the map is 0.3 scale. Menus, prices and everybody's lines are made up. The people inside are invented.

# Version 9 sources
Sixteen landmarks were drawn again by looking at photographs in the Library of Congress (js/sights9.js). The photographs are not in this repository and none is used as a texture. Shapes are simplified to the size of the lot.
- Union League: loc.gov/item/pa0938
- Cathedral Basilica: loc.gov/item/2011635114, loc.gov/item/2021670422, loc.gov/item/93508816
- Rodin Museum: loc.gov/item/2019689279, loc.gov/item/2019689280, loc.gov/item/2019689274
- Girard College, Founder's Hall: loc.gov/item/pa0731, loc.gov/item/2021670210
- Germantown Town Hall: loc.gov/item/pa3968
- Betsy Ross House: loc.gov/item/2011630511, loc.gov/item/2008678148, loc.gov/item/2016800213
- Christ Church: loc.gov/item/2021670288, loc.gov/item/2021670452, loc.gov/item/pa1152
- Camden City Hall: loc.gov/item/2017882000, loc.gov/item/2020700301
- Merion Friends Meeting: loc.gov/item/2025674293, loc.gov/item/pa0633
- Cliveden: loc.gov/item/2025674951, loc.gov/item/2025674952, loc.gov/item/2008679527
- Fleisher Art Memorial: loc.gov/item/pa0857
- Masonic Temple: loc.gov/item/2011635136, loc.gov/item/2024692591, loc.gov/item/2024692598
- Academy of Music: loc.gov/item/2016805337, loc.gov/item/pa1077
- Suburban Square, the old department store: loc.gov/item/pa3010
- McPherson Square Library: loc.gov/item/pa4077
- Divine Lorraine: the photograph at the top of en.wikipedia.org/wiki/Divine_Lorraine_Hotel (Wikimedia Commons)
Compared with photographs and kept, apart from a grayer stone on College Hall: Elfreth's Alley (loc.gov/item/2011630510), Second Bank (loc.gov/item/pa0875), Indian King Tavern (loc.gov/item/nj0410), Montgomery County Courthouse (loc.gov/item/2019689991, loc.gov/item/2025674378), the Swedish cabin (loc.gov/item/pa0412), the Water Works (loc.gov/item/2021670206, loc.gov/item/2016645699), Franklin Field (loc.gov/item/2019689545), College Hall (loc.gov/item/2025674897, loc.gov/item/2025674899, loc.gov/item/2016809898).
Still not checked against a photograph, because none could be had (the Library has no usable picture and Wikimedia was refusing downloads): The Met, LOVE, the Franklin Institute, the Barnes, the Italian Market pavilion, King of Steaks, the Uptown Theater, the Beury Building, Dickens in Clark Park, Bryn Mawr's film institute, hospital and college, Haverford College, Barbelin Hall, St. Thomas of Villanova, Parrish Hall, Haddy, the Scottish Rite Auditorium, the Lansdowne Theater, Nitre Hall, the Sedgwick Theater and Penn Treaty Park. The Library's two pictures filed under St. Thomas of Villanova (2011635141, 2011635129) seem to show a different church, so they were not used.
The opening film is made of the game's own city and characters. Dolores and everything she says is invented.
The words and styles of the friends' songs in raw/suno/songs.md were written for this game, and the recordings are made with Suno (suno.com) on a free plan. Suno gives no commercial rights to songs downloaded on a free plan, so selling the game would need a paid plan and new downloads.

The recorded voices in audio/voice were made with ElevenLabs (elevenlabs.io) from the game's own lines, with stock voices from its library, on a free plan. None imitates a real person. ElevenLabs asks for credit and allows only non-commercial use of what is made on a free plan, so selling the game would need a paid plan and new takes. The film's song is Same Old Route from the game's radio.

## Gun and rocket sounds

The recordings in audio/sfx (AK, rocket, headshot and hit marker) were added by a contributor. The project team says they are free to use. Where each one came from is not recorded here yet.

## Chamounix Woods

The [Fairmount Park Conservancy](https://myphillypark.org/chamounixwoods/) identifies the woodland between Chamounix Drive, Greenland Drive and Ford Road in West Fairmount Park. The clearing is placed using the game's existing street and park data. The event and its characters are fictional.

The Leor and CJ rigs in js/guestModels.js use proportions and outfit details from the contributor's front, side and back character sheets. Only the hand-built geometry and colors are included. Tree Line, Crossfeed and Out of Order are original instrumental scores synthesized in the game for Dead Air and Last Load.

## Additional activities

[Friends' Central School directions](https://www.friendscentral.org/about/directions) locates the City Avenue campus. The game uses an original, simplified building and library activity. Switchback Apartments, the Velvet Room, Pulse and Heavy Rotation are fictional.

## Philadelphia paths, bikeways and terrain

- [Philadelphia Parks & Recreation trails](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PPR_Trails/FeatureServer/0) supplies existing centerlines, trail systems and hard/soft surfaces. [Friends of the Wissahickon](https://fow.org/visit-the-park/) and [park photographs](https://en.wikipedia.org/wiki/Wissahickon_Valley_Park) informed the valley canopy, gravel, leaf litter and timber details. Scenery is interpretive. The game does not encode trail access regulations.
- [Philadelphia Bike Network](https://opendataphilly.org/datasets/bike-network/) supplies facilities, grouping, side and flow. [Street Centerline](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Street_Centerline/FeatureServer/0) supplies one-way directions by segment. [Bicycle Coalition of Greater Philadelphia](https://bicyclecoalition.org/a-work-in-progress-w-chestnut-street-parking-protected-bike-lane/) documents the parking-protected West Chestnut corridor. Lane dimensions, barriers and parking adapt to the compressed road network. Run `python3 raw/gen/greenways.py` from the project root to refresh `js/greenway-data.js`.
- [City spot elevations](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Topo_Spot_Elevations_2004/FeatureServer/0) consulted for topographic context. Terrain uses the existing USGS 3DEP grid with isolated one-cell spikes and pits limited before street grading.
- [Temple OWLcard](https://its.temple.edu/owlcard) and [TUportal](https://tuportal.temple.edu/) inspired the fictional student phone screens. The rewards and balances exist only in the game.

## Airport and reading locations
- SEPTA Airport Line official route/stops/transfers: https://schedules.septa.org/current/AIR.pdf — reuses existing game track and adds the absent Terminal B platform at an interpolated game-scale position.
- PHL passenger terminal and ground transportation guide: https://www.phl.org/about/accessibility/ground-transportation
- PHL public airport overview and terminal configuration: https://www.phl.org/drupalbin/media/airportrevenuerefundingbondsseries2025a-bweb_compressed_0.pdf
- Free Library Parkway Central: https://libwww.freelibrary.org/locations/parkway-central-library
- Free Library Fishtown: https://libwww.freelibrary.org/locations/fishtown-community-library
- Head House Books: https://headhousebooks.com/contact-us
- Buildings and interiors are stylized original game models, not reproductions of real interiors; West Philly Book Nook is fictional. All Friends stories are original in-game fiction. Aircraft are ambient scenery, not a real-time flight simulator.

## District reconstruction

- [Philadelphia Neighborhoods](https://opendataphilly.org/datasets/philadelphia-neighborhoods/) © Robert Cheetham, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Selected, combined and reprojected neighborhood polygons from the [OpenDataPhilly archive](https://github.com/opendataphilly/odp-data-storage/tree/master/philadelphia-neighborhoods).
- City of Philadelphia [Street Centerline](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Street_Centerline/FeatureServer/0), [PWD Parcels](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PWD_PARCELS/FeatureServer/0) and [L&I Building Footprints](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/LI_BUILDING_FOOTPRINTS/FeatureServer/0). Street labels, class, one-way flags, street and parcel geometry, approximate heights and counts of linked parcels. Game widths, massing, colors, fronts and shop treatments are interpretations. No parcel IDs, owners or addresses in the game layer.
- Local shortcuts from the [BBBike Philadelphia extract](https://download.bbbike.org/osm/bbbike/Philadelphia/), © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright). The derived map database in js/district-data.js, js/district-junctions.js and the street audit viewer is offered under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). See [the bake notes](raw/rebuild/README.md) for transformations.

## Pedestrians, road traffic and bus passenger estimates

- [SEPTA Fall 2025 Stop Summary (Bus)](https://www.arcgis.com/home/item.html?id=1759615aaf08464796ec9b14398ddc97) provides weekday boardings and alightings by direction. Group nearby stops on the same route around retained game stops, preferring matching names. Skip distant branches. Direction follows the end-to-end route axis. Assignment, per-bus occupancy, time-of-day peaks and passenger turnover are estimates. Unmatched lines and directions use variable simulated loads.
- [DVRPC pedestrian counts, archived ArcGIS copy](https://www.arcgis.com/home/item.html?id=6c477f2d06974fad93f6edd2b16ed26b) supplies annual average daily pedestrians from 2010–2018. [DVRPC Traffic Counts](https://www.arcgis.com/home/item.html?id=2da3cf2a0b2e4b26be975d9857c327e1) supplies annual average daily vehicles from Philadelphia counts through 2020. These historical surveys cover selected locations.
- [US Census Bureau 2020 tracts](https://tigerweb.geo.census.gov/arcgis/rest/services/Census2020/Tracts_Blocks/MapServer/0) provides Philadelphia County population and land area at tract internal points. The game combines local density with nearby counts on a grid of roughly 333 metres. Cells use the latest available survey year. Areas without coverage retain the prior crowd and car baseline.
- To regenerate, open the game with the browser rig and run `./j -f flow-stops.js > stops.json` in raw/rig. From the root, run `python3 raw/gen/flow.py raw/rig/stops.json`. Only js/flow-data.js is bundled. Regenerate after changing which stops a route retains.

## Real heights and infill buildings

Building footprints, heights, kinds and land use: Overture Maps Foundation, release 2026-12-16, buildings and base themes, read from tiles.overturemaps.org. © OpenStreetMap contributors, Microsoft and Overture Maps Foundation, Open Database License (ODbL). No Google Street View or Google Earth data was used. Steps are in raw/scan/README.md.

### Bus frequency
- js/timetable-data.js counts trips per hour from the [SEPTA GTFS release v202612200](https://github.com/septadev/GTFS/releases) (bus feed, weekday service on 13 January 2027, 150 routes). The game waits a quarter of the average real gap, between 20 seconds and 6 minutes. Rebuild with `python3 raw/gen/timetable.py`.
- js/express-data.js, the trains that skip stations, comes from the same release (rail feed, and B2 in the bus feed), weekday service on 13 January 2027. No other line has expresses today: PATCO's own schedule feed (version 10, 21 May to 31 December 2026, read from the [Mobility Database](https://mobilitydatabase.org/feeds/gtfs/mdb-3035) copy) and M1 in the SEPTA feed list only trains that stop everywhere on weekdays. Rebuild with `python3 raw/gen/express.py`.

### Street signals and driver fares
- Which corners have a signal: in Philadelphia, the Streets Department's [Intersection Controls](https://opendataphilly.org/datasets/intersection-controls/) (3,390 signalized junctions, edited September 2026, City of Philadelphia open data terms); in the Pennsylvania suburbs, PennDOT's Traffic Signal Asset Management System ([TSAMS map service](https://gis.penndot.gov/arcgis/rest/services/tsams/tsams/MapServer), signals marked Operational), split at PennDOT's county boundaries. Read on 2026-12-30. Of the 420 mapped signals in neither list, 110 are all-way stops in the city's data. They were left out.
- Where the heads of a divided junction are, and all signals in New Jersey and Delaware, come from [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, via the [BBBike Philadelphia extract](https://download.bbbike.org/osm/bbbike/Philadelphia/Philadelphia.osm.pbf). These were not checked against a state record. Run `python3 raw/gen/signals.py Philadelphia.osm.pbf` with pyosmium, then `python3 raw/gen/official-signals.py`.
- The game models phases, approach orientation and stop lines. They are not measured signal plans. Junctions too close for a car to wait between share one light, though the real ones may be separate.
- The [FTA 2024 SEPTA profile](https://www.transit.dot.gov/sites/fta.dot.gov/files/transit_agency_profile_doc/2024/30019.pdf) reports $122,928,038 in bus fares over 105,093,533 unlinked trips and $2,588,023 over 3,840,931 trolleybus trips. The game divides each average by a $2 reference fare for a simulated chance of a paid boarding. Passes, discounts and transfers affect revenue. These ratios do not measure fare evasion.

### The med spa
- Fountain of Youth Med Spa is made up, and so is the Injector. The building, the rooms, both characters and the furniture are original models (raw/blender/spa_people.py, spa_props.py). Shukun is in the game with his agreement, as the game’s owner reports.
- audio/sfx/spa-*.mp3 were made with ElevenLabs (elevenlabs.io) with the stock voice "Callum", on a free plan. The terms noted above for audio/voice apply to them too: credit, and no commercial use.

## Gun owners

Looked up December 30, 2026, through web search summaries; the pages themselves could not be opened from the build environment.
- Share of adults who own a gun, 20% urban, 30% suburban, 47% rural: Pew Research Center, survey of June 5 to 11, 2023, pewresearch.org/short-reads/2024/07/24/key-facts-about-americans-and-guns/
- These are national figures by kind of place. No count by Philadelphia neighborhood, ZIP code or street was found, and OpenDataPhilly's list of data sets has none. Pennsylvania law bars a registry of firearms (18 Pa.C.S. 6111.4, from general knowledge).
- Which zone counts as city or suburb is our own sorting. The 25% for parts of the city with yards and driveways is a guess half way between the two. How many carry their gun is a game rule, not a statistic.

## Time of day

- People and cars on city streets: [DVRPC travel monitoring counts](https://www.dvrpc.org/traffic/), read through the public [counts API](https://cloud.dvrpc.org/api/traffic-counts/v1/docs) and the [count locations](https://arcgis.dvrpc.org/portal/rest/services/transportation/pedestriancounts/FeatureServer). Weekdays only: 1,010 pedestrian locations in Philadelphia (2010 to 2021; 356 of them in Center City, roughly river to river from South to Spring Garden) and 446 streets from a random sample of vehicle counts since 2022. js/hours.js holds the share of the day in each hour, busiest places weighing most. Weekends look different (later, and livelier after midnight) but the game has no weekdays.
- Expressways: [2024 Pennsylvania Traffic Data, Table 350](https://gis.penndot.gov/BPR_PDF_FILES/Documents/Traffic/Traffic_Information/Annual_Report/2024/Table_350_Hourly_Percent_Total_Vehicles.pdf), pattern group 1, urban interstates, statewide.
- Regenerate with `python3 raw/gen/hours.py <empty folder>`. The downloads are not in the repository.

## Twenty-One Days (the Ebola quest)

Read December 31, 2026. The outbreak, the patient and everybody else in the quest are made up. It is not the epidemic that began in the Democratic Republic of the Congo in May 2026, which is a different virus (Bundibugyo) with no approved vaccine or treatment at the time of writing.
- Spread through the body fluids of somebody who is sick, not through the air, and not before symptoms; symptoms 2 to 21 days after exposure; approved treatments (Inmazeb, Ebanga) for the Zaire kind only: CDC, [Ebola Disease Basics](https://www.cdc.gov/vhf/Ebola/about.html).
- Watching your temperature for 21 days, and calling ahead before going to a clinic: Philadelphia Department of Public Health, [health advisory of May 21, 2026](https://hip.phila.gov/document/6307/PDPH-HAN-04561A-05-21-2026.pdf/).
- Discrimination against West Africans in Southwest Philadelphia in 2014: [WHYY](https://whyy.org/articles/west-african-immigrants-say-qfearbolaq-has-led-to-discrimination). The march and its words, "I am a West African, not a virus": headline of the [Philadelphia Inquirer, October 26, 2014](https://www.inquirer.com/philly/news/20141026_An_anti-Ebola_march_in_SW_Phila____quot_I_m_a_West_African_-_not_a_virus__quot_.html).
- An outbreak is called over after 42 days, two times 21, without a new case: general knowledge of the World Health Organization's rule, not looked up. The van, the isolation unit, the help with rent and the length of a hospital stay are the game's own.

## Builds and neighbors

Looked up December 31, 2026.
- About one in three Philadelphia adults had obesity in the 2018 to 2019 Pennsylvania Behavioral Risk Factor Surveillance System: [Health of the City 2020](https://www.phila.gov/media/20201230141933/HealthOfTheCity-2020.pdf), Philadelphia Department of Public Health. How that turns into body shapes in the game is our own rule, not a statistic.
- The Dewey's sit-ins of April 25 and May 2, 1965: [National Park Service](https://www.nps.gov/articles/philadelphia-s-heritage-of-lgbtq-activism.htm), [Philadelphia Gay News](https://epgn.com/2017/05/24/before-there-was-stonewall-there-was-dewey-s) (more than 150 people, three arrested in the restaurant and Clark Polak outside it). Where the marker stands: [HMDB](https://www.hmdb.org/m.asp?m=135798).
- The eight neighbors in js/neighbors.js are made up. They are not based on real people.

## Diseases

Looked up December 31, 2026. Times, prices and odds are game rules, not medicine.
- Cholera treatment and the 99% survival figure: [CDC, Treating Cholera](https://www.cdc.gov/cholera/treatment)
- Mumps, how it spreads and five days of isolation: [CDC, mumps outbreak strategies](https://www.cdc.gov/mumps/health-departments/strategies.html)
- Legionnaires' disease at the Bellevue-Stratford, July 1976: [WHYY](https://whyy.org/articles/legionnaires-disease-history/)
- The parade of September 28, 1918: [Wikipedia](https://en.wikipedia.org/wiki/Philadelphia_Liberty_Loans_Parade)
- The other short facts in the Health app come from general knowledge and were not checked against a source.
- The Get Well Walk-In Clinics are made up.

## Bikes

Looked up January 1, 2027.
- How many people ride where, and at which hour: [DVRPC bicycle counts](https://cloud.dvrpc.org/), 2010 to 2026, through the commission's public traffic count service. `raw/gen/bikes.py` fetches them and writes `js/bike-data.js`. Streets without a count get an estimate from the counts around them and from what they have for bikes, so those numbers are a calculation, not a count.
