# West Philadelphia rail district

The map uses metres east and south of City Hall. West owns geometry west of both diagonal boundaries through City Hall. Station geometry belongs to the tile containing the headhouse. Individual rail spans belong to their starting tiles. This keeps the station, signs and colliders in the streamer's regular disposal cycle.

The local `?start=yard` view places the player under the William H. Gray III 30th Street Station headhouse. Its limestone exterior reuses the original game's portico model. The station footprint and a small adjacent enclosure are replaced, while the office tower and former post office keep their surveyed footprint models. The ground above the station remains available to pedestrians. The shed contains five lower islands, and the elevated part has three upper islands. Deck, track and platform heights under cover are estimates. Platforms are not connected by working escalators.

## Checks and limitations

The [Philadelphia rail GIS layer](https://services.arcgis.com/fLeGjb7u4uXqeF9q/arcgis/rest/services/Rail/FeatureServer/0) supplies the plan geometry. The [30th Street Station District Plan](https://www.phila.gov/media/20190517161458/Philadelphia-30th-Street-Station-District-Plan-2016.pdf) identifies ten lower through tracks and six upper tracks. Eleven lower alignments intersect the sampling line in the GIS, so one alignment is still unverified. The model keeps that alignment. It is not assigned a platform number of its own.

The station-specific rail data and js/west-paths.js are a matched pair from the corridor survey. If rail features are reordered or refreshed, regenerate the paths from that survey's tracks.py before relying on chain indices. West.prepare checks every pair of consecutive segments sharing a node in each selected path at its own level. Inspect West.counts for the number of joins and maximum endpoint gap in metres. The checks cover centerline continuity. They cannot determine switch routing, current passenger service, train clearance outside the station, or survey-grade elevations under roofs.

For a smoke test, start at the lower station, walk north along the tracks, travel to West Philly and return. Confirm there is one headhouse and one train shed after reloading. A separate rendering pass should check the view from the street. The rail yard uses no routes or geometry from the compressed street network.
