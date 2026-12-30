[out:json][timeout:300][bbox:39.85,-75.30,40.15,-74.94];
(wr[leisure~"^(pitch|track|playground|golf_course|garden|park|nature_reserve|swimming_pool)$"];
wr[landuse~"^(cemetery|grass|meadow|forest|farmland|allotments|recreation_ground|railway|brownfield|greenfield|village_green|construction)$"];
wr[natural~"^(wood|scrub|wetland|grassland|sand|beach|mud|bare_rock|heath)$"];
wr[golf~"^(bunker|green|fairway|tee|rough)$"];
wr[amenity=parking];wr[aeroway~"^(runway|taxiway|apron)$"];);
out geom;
