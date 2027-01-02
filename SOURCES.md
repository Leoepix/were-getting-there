# Photo and data sources for version 4.5
Photos were looked at to get shapes, colours and layout. None are in the game or in this folder.

69th Street: Wikimedia Commons, Category:69th_Street_Transportation_Center (SEPTA69thStreetTerminalExterior2007.jpg, SEPTA69thStreetTerminalExterior2017.jpg, 69th_Street.jpg, 69thStrTerminalFront1908.jpg, 69th_Street_Transportation_Center.jpg and _2.jpg, SEPTA_Light_Rail.jpg); SAH Archipedia node 18010 (McClatchy Building); Wikipedia, 69th Street Transit Center.

The 1:1 station model in `js/terminal69.js` also uses these architectural and photographic references.

- [Historic American Engineering Record PA-507-A](https://tile.loc.gov/storage-services/master/pnp/habshaer/pa/pa3700/pa3703/data/pa3703data.pdf), pp. 1–3 and 8, for the 1906 station, arches, gables, mezzanine and circulation. The site plan is schematic.
- SidewalkMD’s [Great Hall](https://commons.wikimedia.org/wiki/File:69th_St_Transit_Center_Great_Hall.jpg) and Ii2nmd’s [interior](https://commons.wikimedia.org/wiki/File:SEPTA69thStreetTerminalInterior2017.jpg), [entrance](https://commons.wikimedia.org/wiki/File:SEPTA69thStreetTerminalExterior2017.jpg) and [street view](https://commons.wikimedia.org/wiki/File:69th_Street_Transportation_Center_2.jpg) for the gallery, ceiling, fan, lamps, floor and facade.
- Mtruch’s [footbridge](https://commons.wikimedia.org/wiki/File:SEPTA69thStreetTerminalExterior2007.jpg), Mr. Matté’s [Market Street view](https://commons.wikimedia.org/wiki/File:PA_3_wb_at_69th_Street_Transportation_Center,_March_2025.jpg) and Yesums’s [West Terminal](https://commons.wikimedia.org/wiki/File:69th_Street.jpg) for the truss, lettering and bus canopies.
- David Wilson’s [El stairway](https://commons.wikimedia.org/wiki/File:20140526_15_Market_Frankford_El_@_69th_St._\(16602513850\).jpg) and [platform](https://commons.wikimedia.org/wiki/File:20140526_16_Market_Frankford_El_@_69th_St._\(16772888036\).jpg) for the railings, blue column bases and canopy supports.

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

## Chamounix Woods

The [Fairmount Park Conservancy](https://myphillypark.org/chamounixwoods/) identifies the woodland between Chamounix Drive, Greenland Drive and Ford Road in West Fairmount Park. The clearing is placed using the game's existing street and park data. The event and its characters are fictional.

The Leor and CJ rigs in js/guestModels.js use proportions and outfit details from the contributor's front, side and back character sheets. Only the hand-built geometry and colors are included. Tree Line, Crossfeed and Out of Order are original instrumental scores synthesized in the game for Dead Air and Last Load.

## Additional activities

[Friends' Central School directions](https://www.friendscentral.org/about/directions) locates the City Avenue campus. The game uses an original, simplified building and library activity. Switchback Apartments, the Velvet Room, Pulse and Heavy Rotation are fictional.

## Airport and reading locations
- SEPTA Airport Line official route/stops/transfers: https://schedules.septa.org/current/AIR.pdf — reuses existing game track and adds the absent Terminal B platform at an interpolated game-scale position.
- PHL passenger terminal and ground transportation guide: https://www.phl.org/about/accessibility/ground-transportation
- PHL public airport overview and terminal configuration: https://www.phl.org/drupalbin/media/airportrevenuerefundingbondsseries2025a-bweb_compressed_0.pdf
- Free Library Parkway Central: https://libwww.freelibrary.org/locations/parkway-central-library
- Free Library Fishtown: https://libwww.freelibrary.org/locations/fishtown-community-library
- Head House Books: https://headhousebooks.com/contact-us
- Buildings and interiors are stylized original game models, not reproductions of real interiors; West Philly Book Nook is fictional. All Friends stories are original in-game fiction. Aircraft are ambient scenery, not a real-time flight simulator.

## Metric preview landmark dimensions

- [Philadelphia Visitor Center, City Hall Tower Tour](https://www.phlvisitorcenter.com/CityHallTowerTour) gives 548 ft through the top of the statue.
- [Comcast Technology Center fact sheet](https://corporate.comcast.com/media/file/corporate/2017/12/PK-CTC-02-CTC-Fact-Sheet-UPDATED-5.2017.pdf) gives 1,121 ft.
- [The Skyscraper Center, One Liberty Place](https://www.skyscrapercenter.com/building/one-liberty-place/593) gives a peak of about 288 m.

## Philadelphia map rebuild

The map pages use City of Philadelphia public GIS records. See the [city open data policy](https://www.phila.gov/open-data/). All geometries have been projected into local metres, tiled and simplified to centimetre precision. Local model changes, inferred architecture and reconstructed grades are independent of the City.

- [City limits](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/City_Limits/FeatureServer/0), [building footprints](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/LI_BUILDING_FOOTPRINTS/FeatureServer/0), [street centerlines](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Street_Centerline/FeatureServer/0), [curbs](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Curbs/FeatureServer/0), [rail lines](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Rail/FeatureServer/0) and [Parks & Recreation properties](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/PPR_Properties/FeatureServer/0).
- [NOAA 2022 Philadelphia LiDAR DEM](https://www.fisheries.noaa.gov/inport/item/70174) sampled at 4 m. [Bridge deck returns](https://noaa-nos-coastal-lidar-pds.s3.amazonaws.com/laz/geoid18/9848/index.html) informed eastern profile controls. Elevations outside measured spans are inferred.
- [Census TIGER 2024 area water, Philadelphia County](https://www2.census.gov/geo/tiger/TIGER2024/AREAWATER/tl_2024_42101_areawater.zip) for the atlas and runtime water. Intermediate water outlines from raw/water.json are © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright).
- [Philadelphia 30th Street Station District Plan](https://www.phila.gov/media/20190517161458/Philadelphia-30th-Street-Station-District-Plan-2016.pdf) and [DRPA bridge information](https://www.drpa.org/bridges/ben-franklin-bridge.asp) informed structure estimates.

## City rebuild transport phase

- Philadelphia [Bike Network](https://opendataphilly.org/datasets/bike-network/) via the [City feature service](https://services.arcgis.com/fLeGjb7u4uXqeF9q/ArcGIS/rest/services/Bike_Network/FeatureServer/0). The snapshot contains both dedicated facilities and shared routes. Three records lack geometry.
- Existing raw/roads-major.json and raw/tags.json contain © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) data under the [Open Database License](https://opendatacommons.org/licenses/odbl/1-0/). Transport pages and atlas overlays incorporate those alignments, structure tags, lane counts and tunnel indications. Structures and markings are interpreted for gameplay.
- Class 17 deck controls use the previously sampled NOAA Philadelphia LiDAR tiles. Most heights away from the observed corridors use the 4 m terrain grid and estimated grade profiles.

- Bridge and approach heights: [NOAA 2022 Philadelphia LiDAR point cloud](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/ept.json), the survey behind the terrain grid (raw/rebuild/survey.py). It also set the covers over Vine Street, road widths at 30th Street and the river bridges, and the JFK Boulevard deck.
- The El (raw/rebuild/metro.py): alignment © OpenStreetMap contributors, ODbL; platform outlines from [Overture Maps](https://overturemaps.org/) (OpenStreetMap data, ODbL); open-air heights from the same NOAA point cloud. Tunnel depths, stair positions and station fittings are estimates, see docs/metro.md.
- Regional Rail, Broad Street, trolley, G and PATCO lines (raw/rebuild/railgraph.py, services.py, railnet.py): track © OpenStreetMap contributors, ODbL; routes, stops and running order from SEPTA's GTFS feed; platforms from Overture Maps; open-air track, platform and canopy heights from the NOAA point cloud. PATCO publishes no feed used here: its stops and times are set by hand, and it ends just past Camden. Tunnel depths, passages and most stair positions are estimates.
- Station fittings (raw/rebuild/stationfacts.py): tile colors, columns and exits as described on nycsubway.org ([Broad Street Subway](https://www.nycsubway.org/wiki/SEPTA_Broad_Street_Subway), [Regional Rail](https://www.nycsubway.org/wiki/SEPTA_Regional_Rail), [PATCO](https://www.nycsubway.org/wiki/PATCO_High-Speed_Line), [Subway-Surface Lines](https://www.nycsubway.org/wiki/SEPTA_Subway-Surface_Streetcar_Lines)), mostly as of 1995 to 2012, plus City of Philadelphia historical commission papers on the 1928 cast-iron entrances. No picture was copied. Where nothing was found the fitting follows the line's own style.
- Station entrances (raw/rebuild/streetdoors.json): © OpenStreetMap contributors, ODbL, read from the main API in December 2026.
- Station looks (js/tilework.js, js/entrances.js): drawn by hand while looking at photos on [nycsubway.org](https://www.nycsubway.org/wiki/SEPTA_Broad_Street_Subway) and [SubwayNut](https://subwaynut.com/). No photo or part of one is in this repository.
- Land past the city limit: [AWS Terrain Tiles](https://registry.opendata.aws/terrain-tiles/), zoom 13, from USGS 3DEP. Water, parks and roads there are © OpenStreetMap contributors, ODbL (raw/rebuild/outer.py).

### Ground surfaces

How they are combined is in [docs/ground.md](docs/ground.md). Read 30 December 2026.

- [Impervious Surfaces 2015](https://opendataphilly.org/datasets/impervious-surfaces/), City of Philadelphia, [download from PASDA](https://www.pasda.psu.edu/download/philacity/data/PhiladelphiaImperviousSurfaces2015.zip). 1,111,561 polygons drawn from 3 inch spring 2015 orthophotos. City terms of use, no access constraints. PASDA's credits also name Pictometry, Intergraph and Sanborn, who made it for the City.
- [Philadelphia Imagery 2025](https://imagery.pasda.psu.edu/arcgis/rest/services/pasda/PhiladelphiaImagery2025/MapServer), City of Philadelphia, served by PASDA. Looked at to correct four paved areas by 30th Street Station; no part of the pictures is in the game.
- [Philadelphia Land Cover Raster 2018](https://opendataphilly.org/datasets/philadelphia-land-cover-raster/), University of Vermont Spatial Analysis Laboratory for the City, [download from PASDA](https://www.pasda.psu.edu/download/philacity/data/PhiladelphiaLandCoverRaster2018.zip). Seven classes at 6 inches, used here at 2 feet. City terms of use.
- [Land Use](https://opendataphilly.org/datasets/land-use/), City Planning Commission, [2016 edition from PASDA](https://www.pasda.psu.edu/download/philacity/data/PhillyPlanning_Land_Use.zip), and [Airport airside pavement](https://www.pasda.psu.edu/download/philacity/data/PhillyAirport_Airside_Pavement.zip). City terms of use.
- Sports pitches, tracks, playgrounds, golf, wetland and woodland © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL (raw/rebuild/surface.ql). The ground pages in map/ground are partly derived from it.
- Outside the city limit: © [ESA WorldCover project 2021](https://esa-worldcover.org/), 10 m, [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Contains modified Copernicus Sentinel data (2021) processed by the ESA WorldCover consortium. Regrouped into game surfaces.

### Property records and zoning

`map/uses.bin` comes from the City of Philadelphia's services at `https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/`, fetched 2026-12-30: `OPA_PROPERTIES_PUBLIC` (583,770 properties, edited 2026-12-29), `PWD_PARCELS` (547,421, edited 2026-12-30), `Land_Use` (608,310, late November 2026) and `Zoning_BaseDistricts` (29,220, edited 2026-12-29). Only building descriptions, categories, land use, zoning and positions are used; no owner names, mailing addresses or sale data are kept. A record describes the property, not a verified current tenant. `Commercial_Corridors`, `Landmark_Poly` and building names in the city's footprint layer were used to check the result.

### Buildings at real size

- Outlines and heights: the City building footprints above. Rowhome colors, trim, props, window counts and room heights are designed, not surveyed. No photographs were used.
- City Hall: [an illustrated description of the building](https://archive.org/details/illustrateddescr00phil) for storey heights, pavilion and wing heights, the 90 ft tower base, the 18 by 30 ft archways and the clock storey, and [Wikipedia](https://en.wikipedia.org/wiki/Philadelphia_City_Hall) for the 548 ft total, 26 ft clock faces, 37 ft statue and the eagles. The tower's intermediate stages, window spacing, sculpture and roof slopes are estimates.
- One Liberty Place: [Wikipedia](https://en.wikipedia.org/wiki/Liberty_Place) and [Philadelphia YIMBY](https://phillyyimby.com/2021/01/designing-one-liberty-place-the-tower-that-transformed-the-skyline.html) for 945 ft, 61 floors, recessed corners, four gabled setbacks and the 146 ft spire. Shaft width, setback heights and the podium front are estimates.
- Neighborhood home types: the mix and its bounds are a judgment about each area's usual housing, not a record of individual houses.
- Art Museum: [SAH Archipedia](https://sah-archipedia.org/node/18509) and [Wikipedia](https://en.wikipedia.org/wiki/Philadelphia_Museum_of_Art) for the three temples, stone and pediment. Column counts, storeys, roof color and step size are estimates.
- Towers: Wikipedia on the [Comcast Center](https://en.wikipedia.org/wiki/Comcast_Tower), [BNY Mellon Center](https://en.wikipedia.org/wiki/1735_Market), [PSFS Building](https://en.wikipedia.org/wiki/PSFS_Building), [Cira Centre](https://en.wikipedia.org/wiki/Cira_Centre) and [Two Liberty Place](https://en.wikipedia.org/wiki/Liberty_Place), and the [Skyscraper Center](https://www.skyscrapercenter.com/building/comcast-technology-center/16192) and [Dezeen](https://www.dezeen.com/2019/10/24/comcast-technology-center-foster-partners-philadelphia-pennsylvannia/) on the Comcast Technology Center, for heights and described shapes. Setback heights, cutout sizes, crowns and window grids are estimates.
- [Independence Hall](https://home.nps.gov/inde/learn/historyculture/places-independencehall-architecture.htm) and [Christ Church](https://en.wikipedia.org/wiki/Christ_Church_(Philadelphia)): lengths, steeple heights and described features. Steeple stages are estimates.
- Other towers: [tallest buildings in Philadelphia](https://en.wikipedia.org/wiki/Philadelphia_skyline) for names, years, heights and positions, matched to footprints by position. Facades from [Three Logan Square](https://en.wikipedia.org/wiki/Three_Logan_Square) (red granite) and [Commerce Square](https://en.wikipedia.org/wiki/Commerce_Square) (pale gray granite, setbacks, stone diamonds); [Centre Square](https://en.wikipedia.org/wiki/Centre_Square_(Building)) for its two concrete towers. Commerce Square's setbacks are not drawn. Every other tower's color, window pattern and setbacks are a judgment from its age and type.
- Shops, offices, churches, gas stations and the other building types: the type follows the city's records above, which cover 99% of outlines, otherwise zoning, size and place. The designs are invented.

### Street markings

City of Philadelphia layers on services.arcgis.com (org fLeGjb7u4uXqeF9q): Bike_Network for bike lanes, Intersection_Controls for signals and stop signs, Street_Centerline for road classes and ramps. Crosswalk positions are derived from the curb polygons and the controls, so an individual crossing can differ from the paint on the street.

### Street furniture demo, 18th and Walnut

- City of Philadelphia [Street Poles](https://opendataphilly.org/datasets/street-poles/) (streetlights, wood poles and signal posts, 203,140 citywide), Street Centerline (block numbers, street class), [Intersection Controls](https://catalog.data.gov/dataset/intersection-controls) and Bigbelly waste baskets, through the City feature service. City of Philadelphia License, the city keeps its rights in the database.
- Bus shelters, bins, bike racks, hydrants and Indego stations: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), through Overture Maps release 2026-12-16.0. `map/street/-1_0.json` is derived from it and stays under the ODbL.
- Signal colours, post heights, mounting heights and sign placement: Philadelphia Streets Department [traffic engineering standards](https://www.phila.gov/media/20220210142438/Streets-traffic-engineering-standards.pdf). Sidewalk light height: [CNU](https://cnu.org/node/1955). Hydrant colour: [Inquirer](https://inquirer.com/philly/news/think-you-cant-park-there-take-a-closer-look-at-that-fire-hydrant-20170824.html).
- Bus routes at the stops: SEPTA GTFS already in raw/gtfs8.json.

### Parks at real size

- The other city parks (`raw/parks/cityparks.py`): trees from the NOAA 2022 laser survey; paths, bridges, walls, benches, lamps and fountains from the same Overture extract; park outlines from the City. Fountains marked as invented in docs/parks.md are not real.
- Paths, lawns, beds, walls, benches, trails, creeks and dams: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), through [Overture Maps](https://overturemaps.org/) release 2026-12-16.0. Anything that ships this data must show that credit. Park outlines and Rittenhouse's tree records: City of Philadelphia, through [PASDA](https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer).
- Trees outside the parks (map/trees/street): place, height and crown from the [NOAA 2022 Philadelphia LiDAR point cloud](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/ept.json), public domain. Land use that keeps them off industry and the airport: City of Philadelphia, Land Use 2016, through [PASDA](https://services.pasda.psu.edu/server/rest/services/pasda/PhillyLULC/MapServer/0). Kinds, and small trees the survey missed: the City's [PPR Tree Inventory 2023](https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer/11), 151,607 trees, through PASDA.
- Trees are the project's own models. In the Wissahickon, where trees stand and how tall they are comes from the NOAA 2022 LiDAR below, in 4 and 8 m squares; the exact spot and the species come from a rule.
- Forbidden Drive's gravel, fences and lamps, and the look of Thomas Mill Covered Bridge and the stone bridges, were judged from freely licensed photos on Wikimedia Commons (categories Wissahickon Valley Park, Forbidden Drive, Thomas Mill Covered Bridge, Blue Stone Bridge). None are in the repository. Bridge heights are estimates.
- Devil's Pool and the 1892 stone arch about 65 ft above it: [Friends of the Wissahickon](https://fow.org/virtual-valley/trails-to-the-past/devils-pool/). The arch follows the mapped pipeline; its span and thickness are estimates.
- Valley Green Inn: the City outline and [its 1850 date](https://fow.org/the-valley-green-inn-is-the-heart-of-the-wissahickon/). Walls, shutters, porch, dormers and roof heights are a judgment, not checked against a photograph. So are the dams' heights, the Fingerspan's frame, benches, lamps, signs and every rock.

<!-- wissahickon landmarks -->
### Wissahickon landmarks

- Places of the statues, cave, steps and trails: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, through Overture Maps.
- Teedyuscung (John Massey Rhind, 1902): pose and ledge judged from [a photo on Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Teedyuscung_Statue_in_Wissahickon_Park.jpg), CC BY-SA 4.0. Height, 15 ft: [That's Near Philly](https://thatsnearphilly.com/wissahickon-valley-park-features/).
- Toleration (Herman Kirn, 1883): pose, dress, stump, base and lettering judged from three photos at [Philadelphia Public Art](https://www.philart.net/art/Toleration/391.html), looked at, not copied. 9.5 ft figure on a base of 4 ft 3 in: That's Near Philly, above.
- Gorgas Cave: a tunnel about 20 ft into a 20 ft outcrop, probably dug by the Roxborough Mining Company in 1763 and 1764: [Hidden City](https://hiddencityphila.org/2012/07/lost-goldmine-of-the-wissahickon/). The way it faces is OpenStreetMap's. Its width and height are estimates.
- The rocks' beds, cracks and outlines are made by rule on the surveyed ground.
- RittenhouseTown homestead: [HABS PA-16 measured drawings](https://commons.wikimedia.org/wiki/Category:Historic_RittenhouseTown), public domain. Colours, and the whole bake house, judged from CC BY-SA 4.0 photographs there.
- RittenhouseTown's other houses and barn: the written descriptions in the [National Historic Landmark nomination](https://npgallery.nps.gov/AssetDetail/NRIS/92001878), and [the Abraham Rittenhouse home page](https://rittenhousetown.org/abraham-rittenhouse-home) for 206. Wall colours of 208, 209, 210 and the barn, and most of their heights, are estimates.
- Wissahickon Environmental Center (300 Northwestern Avenue): walls, doors, windows, trim and stucco base of the porch side, and the porch's planted roof, skylight and tree-shaped rail, judged from photos by Friends of the Wissahickon, [2016](https://fow.org/846-2/) and [2015](https://fow.org/tree-house-porch-goes-green/), looked at, not copied. The ends, the back, the porch posts and the steps are estimates.
<!-- end wissahickon landmarks -->

### Outdoor stations

- Looks of the open-air Regional Rail stations (canopies, station houses, shelters, lamps, fences, colors): photographs on [nycsubway.org's SEPTA Regional Rail pages](https://www.nycsubway.org/wiki/SEPTA_Regional_Rail) and in the categories that [Wikimedia Commons](https://commons.wikimedia.org/) keeps for single stations, looked at only. No photograph or part of one is in the game or in this repository. Sizes are estimates from the photos; positions are from the rail data above.
- Places of platforms, canopies, walkways and station houses in `map/station-fix.json`: worked out by looking at [Philadelphia Imagery 2025](https://imagery.pasda.psu.edu/arcgis/rest/services/pasda/PhiladelphiaImagery2025/MapServer), City of Philadelphia, served by PASDA, with the City's building outlines. No part of the pictures is in the game.
- Not shown: SEPTA's logo.

### Ports and industry

- Pier outlines and names, and round tank outlines: City of Philadelphia Building Footprints (LI_BUILDING_FOOTPRINTS) through the City feature service.
- Container stacks, parked imports, cranes, ships, lamp masts, plant columns, and the heights of tanks, chimneys and decks: worked out from the [2022 Philadelphia lidar survey](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/ept.json), NOAA Digital Coast dataset 9848. No point of it is in the game.
- Tanks, piers, chimneys, cranes, water towers and substations: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), from its API and through [Overture Maps](https://overturemaps.org/) release 2026-12-16.0. `map/industry.json` is partly derived from it and stays under the ODbL.
- The models are the project's own. Colors, ships' upper works and substation gear are a judgment, not checked against photographs.

### Philadelphia International Airport (`map/airport/`)

- Outlines, runways, taxiways, stands, gates, jet bridges and lights: © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), [ODbL](https://opendatacommons.org/licenses/odbl/1-0/), downloaded 2026-12-30. `map/airport/` is derived from it and stays under the ODbL.
- Roof shapes and heights, pavement edges and parked aircraft: NOAA 2022 Philadelphia laser survey (dataset 9848), public domain.
- Written descriptions: green-tinted entry glass and composite stone at [Terminals D and E](https://aviationindustry-news.com/phl-upgrades-entryways-at-terminals-d-and-e/); clear and blue glass and metal panels at [Terminal F](https://build-construct.com/transportation/philadelphia-airport-terminal-f-architectural-glass-leed-gold-airport-expansion-design/); aluminum and metal-panel walls at [Terminal A-West and the ramp tower](https://www.turnerconstruction.com/projects/philadelphia-international-airport-terminal-a-west-and-ramp-control-tower). The patterns are estimates.
- Terminal A-West's layout and materials, from written descriptions by [KPF](https://www.kpf.com/project/us-airways-international-terminal-one), [Severud](https://www.severud.com/2016/02/18/terminal-a-west) and the [facade engineer](https://mauve-giraffe.squarespace.com/philadelphia-airport): aluminum panels, a glass ticket hall, north clerestories. Where each material sits is an estimate.
- Plaques inside the terminals: phl.org's history pages for the [1980s](https://www.phl.org/about/history/history1980), [2000s](https://www.phl.org/about/history/history2000) and [2010s](https://www.phl.org/about/history/history2010), its [guide to the terminals](https://www.phl.org/newsroom/guide-to-PHL-Terminals) and [FAQ](https://www.phl.org/faqs). Facts only; the rooms, art and flights are invented.
- King of Prussia mall plaque: [Wikipedia](https://en.wikipedia.org/wiki/King_of_Prussia_(shopping_mall)). Facts only; the rooms and shops are invented.
- Photographs, looked at for color and shape and not copied into the game: Philadelphia International Airport's [media album](https://www.flickr.com/photos/phlairport/albums/72177720312325293/), offered for media and general public use with credit (the views from the ramp tower and the FAA tower over the hangars were used most); an [aerial by formulanone](https://www.flickr.com/photos/formulanone/32906478202), [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/).
- The original terminal's brick and the A-West roof: [SAH Archipedia](https://sah-archipedia.org/buildings/PA-02-PH202).
- Curbside fronts, canopies and sign wording are estimates, not checked against a photograph. Aircraft colors are invented; no airline name or logo is shown.

## The land past the city line (`map/suburb/`)

| Data | Used for | Source and license |
|---|---|---|
| Overture Maps 2026-12-16.0 | streets, bridges, building outlines and heights, tracks, platforms, parks, water, places, town and county lines | [overturemaps.org](https://overturemaps.org/). Transportation, buildings and base: ODbL 1.0, © OpenStreetMap contributors and others named there. Places, addresses and divisions: licenses listed by Overture for each source |
| USGS 3D Elevation Program, 1/3 arc-second | ground height | US Geological Survey, public domain |
| National Structure Inventory | home type, storeys and census-block-group age of each building | US Army Corps of Engineers, public |
| DVRPC 2023 land use | what each lot is used for | Delaware Valley Regional Planning Commission |
| ESA WorldCover 2021 v200 | woods and open ground | © ESA WorldCover project, contains modified Copernicus Sentinel data (2021), CC BY 4.0 |
| SEPTA December 2026 schedule feed | routes and stop order | SEPTA |

What was estimated rather than taken from a record is listed in `docs/suburb-homes.md`, `docs/suburb-rail.md` and `docs/suburb-atlas.md`.

## Store names

- Names and positions: [Overture Maps](https://overturemaps.org/) places, release 2026-12-16.0 (Meta, Microsoft, Foursquare, AllThePlaces and others; CDLA-Permissive-2.0 and Apache-2.0). Names only, no logos.
- City neighborhood outlines, used for counting: [OpenDataPhilly](https://github.com/opendataphilly/open-geo-data) (Azavea).
- Which stores are "best known" is an estimate from how well each is recorded, plus a hand-written list of famous names. Businesses may have closed or moved.

## Gun models

The SAR, HMLMG, revolver, Custom SMG, AK, hunting bow, Eoka, MP5 and Thompson (`js/meshesguns.js`, `img/guns`) are made by `raw/blender/guns_pack.py` from 3D models Maddox supplied on 2026-12-31. The project team says it has the licensing for them.

The Broad Street 9 is made by `raw/blender/gun_add.py` from a low poly model of an Atlas Nemesis (`atlas-nemesis-v2-low-poly`) Maddox supplied on 2027-01-01. The download had no author or license note in it.

## Gun and rocket sounds

The recordings in audio/sfx (AK, rocket, headshot and hit marker) were added by a contributor. The project team says they are free to use. Where each one came from is not recorded here yet.

### Gun sounds from recordings (audio/sfx/gun-*.wav)

The Barrett (from an L96), the revolver (from a Python), the Eoka, the Thompson, the MP5, the Custom SMG, the LR-300, the SAR, the Broad Street 9, the HMLMG, the nailgun, the flamethrower (fire only), the crossbow, the hunting bow, the pump shotgun and the double barrel, with their bolt, pump, reload and draw, are cut by `raw/sound/supplied.py` from recordings Maddox supplied on 2026-12-31. They are sounds of the game Rust (Facepunch Studios), going by the file names and gun names. The project team says it has the rights to use them.

The rest are public domain ([CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/)), fetched 2026-12-31 and cut by `raw/sound/guns.py`. None of these come from another game's files.

- Shots: [The Free Firearm Sound Library](https://opengameart.org/content/the-free-firearm-sound-library) by Ben Jaszczak, Brian Nelson, Kevin Heras and Matthew Nanney, single takes from [this copy](https://github.com/blkpanfa/sidekick-sounds). Which real gun is heard:
  Buzzer: Carl Gustav M45, 9 mm. Carbine: Savage 10, .300 Blackout. M4: AR-15.
- Flare gun: [Flare ignition](https://opengameart.org/content/flare-ignition) by qubodup.
- Reloads and racking: [Gun reload sounds](https://opengameart.org/content/gun-reload-sounds) by SpringySpringo, [Gun reload sound effects](https://opengameart.org/content/gun-reload-sound-effects) by BMacZero, [Catching fire](https://opengameart.org/content/catching-fire) by themightyglider, [Handgun reload](https://opengameart.org/content/handgun-reload-sound-effect) by zer0_sol, [Toy double barrel shotgun](https://opengameart.org/content/toy-double-barrel-shotgun-sounds) by JumboSizedFish.

## Speeds of the real cars

Top speed or 0 to 60 mph of the named models, read 2026-12-31. The rest in `js/car-specs.js` are generally known figures or estimates from similar vehicles.

- [Jeep Grand Cherokee Trackhawk](https://www.slashgear.com/1814002/jeep-grand-cherokee-trackhawk-top-speed/), [and against a Corvette C8](https://www.hotcars.com/hennessey-races-jeep-trackhawk-vs-c8-corvette/)
- [Dodge Scat Pack, 0 to 60](https://www.slashgear.com/1818535/scat-pack-dodge-0-60-speed-acceleration-time)
- [Nissan Altima 2018](https://autozine.org/Archive/Nissan/new/Altima_2018.html)
- [Polaris Slingshot 2023](https://www.slashgear.com/1284265/how-fast-is-the-2023-polaris-slingshot)
- [Yamaha Raptor 700R](https://www.slashgear.com/1643054/yamaha-raptor-700r-top-speed/)
- PATCO from Camden to Lindenwold (raw/rebuild/suburb/patco.py, lindenwold.py): track, platforms, streets, buildings and land use from Overture Maps 2026-12-16 (© OpenStreetMap contributors, ODbL, and the providers Overture lists); ground from USGS 3DEP 1/3 arc second. Station names and order as on [nycsubway.org](https://nycsubway.org/wiki/PATCO_High-Speed_Line). Station roofs, steps and colors are estimates, not checked against photos.

## Eastern State Penitentiary

- Plan and heights: NOAA 2022 Philadelphia laser survey (public domain), as for the stadiums. Building names: OpenStreetMap contributors, ODbL.
- Front and gate: Historic American Buildings Survey, HABS PA-1729 (public domain). Yards, guard tower and corridors: photographs on [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:Eastern_State_Penitentiary), looked at only, none copied.
- Facts: [National Historic Landmark file](https://npgallery.nps.gov/NRHP/GetAsset/NHLS/66000680_text) and the site's [Historic Structures Report](https://www.easternstate.org/sites/easternstate/files/inline-files/history-vol2.pdf).

## Stadiums

- Shapes and heights (js/stadium-*.js): [NOAA 2022 Philadelphia LiDAR point cloud](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/ept.json), public domain.
- Lincoln Financial Field: [Wikipedia](https://en.wikipedia.org/wiki/Lincoln_Financial_Field).
- Citizens Bank Park: the club's [facts and figures](https://www.mlb.com/phillies/ballpark/information/facts-figures-fun-features), its design history page on mlb.com, and [Wikipedia](https://en.wikipedia.org/wiki/Citizens_Bank_Park).
- Franklin Field: [SAH Archipedia](https://sah-archipedia.org/buildings/PA-02-PH200).
- Photographs, looked at for color and shape and not copied into the game: [aerial view of Lincoln Financial Field](https://commons.wikimedia.org/wiki/File:Lincoln_Financial_Field_(Aerial_view)_(cropped).jpg) (CC BY 2.0), and Creative Commons and public domain results on [Flickr](https://www.flickr.com/search/?license=4%2C5%2C9%2C10&text=citizens%20bank%20park) for each venue's name.
- Facade details not visible in those pictures follow written descriptions and are estimates.

## Time of day

- People and cars on city streets: [DVRPC travel monitoring counts](https://www.dvrpc.org/traffic/), read through the public [counts API](https://cloud.dvrpc.org/api/traffic-counts/v1/docs) and the [count locations](https://arcgis.dvrpc.org/portal/rest/services/transportation/pedestriancounts/FeatureServer). Weekdays only: 1,010 pedestrian locations in Philadelphia (2010 to 2021; 356 of them in Center City, roughly river to river from South to Spring Garden) and 446 streets from a random sample of vehicle counts since 2022. js/crowd.js (`WALK`; people only so far) holds the share of the day in each hour, busiest places weighing most. Weekends look different (later, and livelier after midnight) but the game has no weekdays.
- The numbers come from js/hours.js on `main`, made there by raw/gen/hours.py. The downloads are not in the repository.

## People in train stations

Weekday boardings per station, in `ON` in js/riders.js. They come from different years and set how busy a station is next to the others, not today's count.

- El and Broad Street lines: SEPTA High Speed Stations 2012, weekday boardings, from [PASDA](https://mapservices.pasda.psu.edu/server/rest/services/pasda/SEPTA/MapServer/2). 15th Street/City Hall on the Broad Street Line, where the table has one entrance only, is an estimate.
- Trolley tunnel, Norristown, Media and Sharon Hill lines: stop counts of fall 2022, both directions added, from the City's [SEPTA_Ridership_change](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/SEPTA_Ridership_change/FeatureServer/0) layer.
- Regional Rail: Wikipedia's [list of stations](https://en.wikipedia.org/wiki/List_of_SEPTA_Regional_Rail_stations) (CC BY-SA 4.0), which gives no year for the figures.
- PATCO and stations missing from these lists use a flat guess. The share per hour is the one under "Time of day". Minutes waited are a choice.

## Buses, bus stops and Indego stations

- Routes, stops and directions: SEPTA's GTFS feed of December 2026 (raw/gtfs8.json), buses an hour from js/timetable-data.js on `main`. Streets past the city line, stops and shelters: Overture Maps 2026-12-16 (© OpenStreetMap contributors, ODbL).
- Bus sizes: New Flyer sheets for the [Xcelsior CHARGE NG](https://californiahvip.org/wp-content/uploads/2020/09/AL-MY26-Xcelsior-CHARGE-NG-35-40-60-Spec-Sheet-260304.pdf), the [XE60](https://www.havis.com/wp-content/uploads/2025/01/Xcelsior-CHARGE-XE60-Specification-Sheet-1.pdf) and the [Xcelsior trolley](https://newflyer.com/site-content/uploads/2021/04/Xcelsior-Trolley-Brochure.pdf). Fleet: [New Flyer D60LF](https://en.wikipedia.org/wiki/New_Flyer_D60LF) and [Trolleybuses in Philadelphia](https://en.wikipedia.org/wiki/Trolleybuses_in_Philadelphia) (CC BY-SA), the [CPTDB wiki](https://www.cptdb.ca/wiki/index.php/SEPTA), [Mass Transit](https://www.masstransitmag.com/bus/press-release/12013423/southeastern-pennsylvania-transportation-authority-septa-septa-begins-operation-of-new-fleet-of-hybrid-electric-articulated-buses).
- Signs: SEPTA on [its new signs](https://wwww.septa.org/news/5-ways-we-are-making-septas-bus-signs-better/) and [maps and signs](https://wwww.septa.org/initiatives/bus/maps-signs/). Shelters: [Philadelphia Magazine](https://www.phillymag.com/news/2015/11/18/new-septa-bus-shelters/), the City's [slim shelter plans](https://www.phila.gov/media/20210827091725/Micro-bus-shelter-submission.pdf).
- Indego: the [City](https://www.phila.gov/2026-12-04-indego-system-improves-wayfinding-experience-for-users-as-it-celebrates-record-breaking-year/) and [Billy Penn](https://billypenn.com/2026/09/30/indego-ebikes-philadelphia-bike-share-electric-vs-regular-bikes/). Facts only, no pictures copied.

## Interface font
- Barlow, by The Barlow Project Authors (https://github.com/jpt/barlow), SIL Open Font License 1.1, in css/barlow-latin-*.woff2 with its license beside it.

## Car traffic

- Cars a day: FHWA Highway Performance Monitoring System, as listed at [Statistics of the World](https://statisticsoftheworld.com/demographics/traffic-count/pennsylvania/philadelphia-county), and DVRPC's [report 23108](https://www.dvrpc.org/Reports/23108.pdf) for Center City (2019).
- Past the city line, busiest stretches from the same list: [Montgomery](https://statisticsoftheworld.com/demographics/traffic-count/pennsylvania/montgomery-county), [Delaware](https://statisticsoftheworld.com/demographics/traffic-count/pennsylvania/delaware-county) and [Camden](https://statisticsoftheworld.com/demographics/traffic-count/new-jersey/camden-county) counties, read 2026-12-31. All other roads there carry an estimate by kind.
- Share by hour: DVRPC street counts and PennDOT's urban interstate table, as in js/hours.js on `main`.
- Lanes: © OpenStreetMap contributors, ODbL. Average speeds and the mix of vehicles are estimates.
- Signals past the city line: PennDOT [Traffic Signal Asset Management System](https://gis.penndot.gov/arcgis/rest/services/tsams/tsams/MapServer) (marked Operational, read 2026-12-30) in Pennsylvania, [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) (ODbL) in New Jersey and Delaware and for the heads of divided junctions. Taken over from `js/signals.js` of the main game (`raw/gen/official-signals.py`), so to a third of a metre. West of longitude -75.38 read straight from PennDOT on 2026-12-31 (`raw/rebuild/suburb/signals.py`). Timing and phases are the game's own.

## Launch film

- The Dubb Studios clip at the start of video/intro.mp4 is an AI-made video supplied for the game. Its spoken line, "This is a Dubb Studios production", was made with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache 2.0), stock voice am_michael.

## Side stories

- Fountain of Youth Med Spa is made up, and so is the Injector. The building, the rooms, both characters and the furniture are original models (raw/blender/spa_people.py, spa_props.py). Shukun is in the game with his agreement, as the game’s owner reports.
- audio/sfx/spa-*.mp3 were made with ElevenLabs (elevenlabs.io) with the stock voice "Callum", on a free plan. The terms noted above for audio/voice apply to them too: credit, and no commercial use.
- The musicians are made-up cameos. The river battle stands on the map data listed above; the fleet, the radio and the Pretzel Marshal are original models.

## Chinatown

js/chinatown.js is drawn from written descriptions and map data. No photograph of the gate was traced or used as a texture.

- Friendship Gate: place and size on the ground from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. Height, date, colors, stone bases and the four characters 費城華埠 from the [Association for Public Art](https://www.associationforpublicart.org/?p=663), the [Historical Marker Database](https://www.hmdb.org/m.asp?m=274267), [Wikipedia](https://en.wikipedia.org/wiki/Chinatown,_Philadelphia) and the [Inquirer](https://www.inquirer.com/arts/philadelphia-chinatown-gate-history-tianjin-20260219.html). The exact beams, panels and brackets are a guess in the Qing style those describe.
- 125 N 10th Street: the Preservation Alliance's Chinatown nomination and WHYY's article on the building.
- Chinese names of shops: OpenStreetMap contributors, for the 19 listed as `REAL` in the file. Every other shop shows the Chinese word for what it sells, not its real name.
- Lions and the Lin Zexu statue at 10th and Vine: places from OpenStreetMap, shapes original and simplified.

## Willow Grove

- Mall, stores, doors, footbridges, parking aisles, islands and footways (map/suburb/willow.json, raw/rebuild/suburb/hand): © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL, read through api.openstreetmap.org. Colours, lettering, roofs, the carousel's look, cars, trees and lamps are estimates, see docs/willow-grove.md.

## Express trains

- js/express-data.js, the trains that skip stations, comes from the [SEPTA GTFS release v202612200](https://github.com/septadev/GTFS/releases) (rail feed, and B2 in the bus feed), weekday service on 13 January 2027. No other line has expresses today: PATCO's own schedule feed (version 10, 21 May to 31 December 2026, read from the [Mobility Database](https://mobilitydatabase.org/feeds/gtfs/mdb-3035) copy) and M1 in the SEPTA feed list only trains that stop everywhere on weekdays. Rebuild with `python3 raw/gen/express.py`.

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

## The far skyline

- Buildings, heights, lamps and roads come from the map's own files, listed above.
- The stepped crowns of the best known towers (raw/rebuild/skyline.py) are approximate, from general knowledge, not surveyed.
- The Roxborough masts (js/antenna-farm.js): places from OpenStreetMap, tops and shapes from the [2022 Philadelphia lidar survey](https://noaa-nos-coastal-lidar-pds.s3.us-east-1.amazonaws.com/entwine/geoid18/9848/ept.json), the Fox mast's height and who used which mast from [Tower Site of the Week](https://www.fybush.com/site-031009.html).

## City sounds

- Everything in `js/city-sound.js` except three files is worked out in code from sines and noise: cars, trains, buses, birds, insects, water, weather, horns, sirens and bells. No recordings or samples were used for them. The bird and insect patterns are approximations written from general knowledge of their calls, not from a recording or a source that was checked.
- `audio/ambience/traffic-bed.mp3`, `sidewalk-walla.mp3` and `rail-pass.mp3` came with the original game. Its code calls them original generated clips, but nobody wrote down what made them or under which terms. Find that out before the game is sold.
- Park paths people walk on (`map/parks/people.bin`, `raw/parks/independence.json`): © OpenStreetMap contributors, ODbL, the latter through Overture Maps release 2026-12-16.0. How busy each park is is a guess.

## Bikes

Looked up January 1, 2027.
- How many people ride where, and at which hour: [DVRPC bicycle counts](https://cloud.dvrpc.org/), 2010 to 2026, through the commission's public traffic count service. `raw/gen/bikes.py` fetches them and writes `js/bike-data.js`. Streets without a count get an estimate from the counts around them and from what they have for bikes, so those numbers are a calculation, not a count.

## Places to go inside (downtown)

Measurements and materials for js/rooms-downtown.js. Nothing was taken from Street View or Google Earth, and no photograph was copied.

- 30th Street Station: 290 by 135 feet, 95 feet high, coffered ceiling, five-storey windows, Tennessee marble floor ([Great American Stations](https://www.greatamericanstations.com/stations/PHL)); ceiling colours and the war memorial ([SAH Archipedia](https://archipediavm.upress.virginia.edu/buildings/PA-02-PH143)).
- Wanamaker Building: the Grand Court is about 122 by 66 feet and 150 feet high, five bays by three, white marble arcade with green marble, three tiers of piers, the organ on the south wall and the Eagle at the north end ([interior nomination, City of Philadelphia](https://www.phila.gov/media/20190401093001/1301-25-Chestnut-St-interior-nomination.pdf)).
- Reading Terminal Market: four columns of stalls and numbered avenues ([market map, 2023](https://readingterminalmarket.org/wp-content/uploads/2023/08/rtm-map-20230816.pdf)). The stall names are made up or generic.
- Franklin memorial and statue: nps.gov (Benjamin Franklin National Memorial), en.wikipedia.org/wiki/Benjamin_Franklin_National_Memorial. Giant Heart: fi.edu/en/history-giant-heart, en.wikipedia.org/wiki/The_Giant_Heart. Pendulum: fi.edu/en/foucaults-pendulum. Locomotive: en.wikipedia.org/wiki/Baldwin_60000
- Art Museum: en.wikipedia.org/wiki/Diana_(Saint-Gaudens), ushistory.org (tapestries, Ghost), registry.clir.org/projects/1810 (Kienbusch's armor). The paintings in the game are original.
- Parkway Central: en.wikipedia.org/wiki/Parkway_Central_Library, the library's welcome guide, en.wikipedia.org/wiki/William_Pepper, atlasobscura.com (Grip). Fishtown: the branch's page on freelibrary.org and phila.gov (Rebuild)
- Head House Books: the store's publicity kit; en.wikipedia.org/wiki/New_Market_and_Head_House. Friends' Central: en.wikipedia.org/wiki/Friends%27_Central_School. Room layouts in both are made up.
- City Hall: Mayor's Reception Room 50 feet square and 30 high, Conversation Hall (the Judges' Consultation Room in the book) 42 ft 5 in by 46 ft 3 in by 30 ft 4 in, red granite columns three feet thick in the north vestibule ([illustrated description, 1901](https://archive.org/details/illustrateddescr00phil)); blue and gold ceiling, yellow tile in the corridors, portrait reliefs ([National Register nomination](https://npgallery.nps.gov/GetAsset/b7e04e22-561d-42a0-95da-9cea7148d3a9)); deck ([Wikipedia](https://en.wikipedia.org/wiki/Philadelphia_City_Hall)).
- Independence Hall: seating in two blocks with an aisle ([National Park Service](https://home.nps.gov/inde/learn/historyculture/places-independencehall-assemblyroom.htm)), the courtroom's bench, dock, jury boxes, arches and coat of arms ([National Park Service](https://www.nps.gov/articles/000/pa-supreme-courtroom-history.htm)), the stair and its Venetian window ([National Park Service](https://www.nps.gov/inde/learn/historyculture/places-independencehall-architecture-interior.htm)). The 40-foot rooms, 20-foot ceilings, paint and floors are from general knowledge, not a cited survey.

## The bars and restaurants inside

Facts for js/bar-rooms.js. Nothing was taken from Street View or Google Earth, and no photograph was copied. Footprints are the mapped buildings'; the furniture's places are guesses.

- McGillin's: the tile floor, the bells behind the bar, the carved arm of the Bell in Hand sign and the licenses since 1871 ([Wikipedia](https://en.wikipedia.org/wiki/McGillin%27s_Olde_Ale_House)), the family and the 1971 fire ([McGillin's](https://mcgillins.com/history)), tea upstairs during Prohibition ([National Trust](https://savingplaces.org/stories/mcgillins-olde-ale-house-in-philadelphia)).
- Ralph's: the family and the two addresses ([Ralph's](https://ralphsrestaurant.com/history)), the mosaic floor and the five-cent spaghetti ([Philadelphia magazine](https://www.phillymag.com/restaurants/2015/05/11/retro-week-revisiting-ralphs/)).
- Dalessandro's: the dates and streets ([Wikipedia](https://en.wikipedia.org/wiki/Dalessandro%27s_Steaks)), the narrow room, the stools on one side and windows on the other, and the fixings bar ([Patch](https://patch.com/pennsylvania/roxborough/dalessandros-lives-up-to-its-reputation)).
