# Diseases, clinics and Twenty-One Days on the 1:1 map

`js/diseases.js` holds the illnesses, medicines and vaccines of the original game, unchanged. `js/sick-city.js` (`Sick`) is what they touch in this city.

- You can catch something from a coughing person, food, a park, the river, a flood or a wound. The Health app on the phone says what you feel; a walk-in clinic says what it is.
- The six walk-in clinics are inside real pharmacies, through the real door (`CLINICS`; store kind `H`). Any other pharmacy sells the shelf medicine.
- Every now and then a neighborhood has an outbreak. It is a colored circle on the map.
- Dev mode, tab You, Diseases: catch one, get well, start an outbreak, go to a clinic.
- Saved in `Game.save.sick`.

## Twenty-One Days

`js/twentyone.js` (`Ebola`, saved in `save.ebola`). Aminata's flight, the ride, the health department's van, the list of people to reach, the shop, and the dash at the end. The prize is a thermometer: food and medicine heal a quarter more. The outbreak is made up; the medical facts follow the sources in SOURCES.md, so check there before changing a line.

`js/stand.js` (`Stand`) has story people wait on the sidewalk of a real address.

## Check

`python3 play.py 8172`, then `node raw/rig/sick.cjs 8172` and `node raw/rig/twentyone.cjs 8172`.
