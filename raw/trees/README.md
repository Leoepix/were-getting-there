# Philadelphia street trees

Five species missing from `raw/blender/trees.py` (pear, plane, maple, oak, spruce, bush), in the same style: cherry, honeylocust, linden, zelkova and ginkgo. Built by `python3 raw/blender/trees_philly.py`. Not loaded by the game yet.

- `tree_<species>0.glb` is the close version, `tree_<species>1.glb` the light one. Units are metres and the trunk stands at the origin.
- Vertex colour `shade` darkens the inner and lower leaves. three.js multiplies it in when `vertexColors` is on. Leaves need alpha testing, not blending.
- The distant picture (`tree_*2`) that `trees.py` makes for its own trees isn't made here yet.
- Heights (7 to 14 m) are typical figures, not survey data.

Species were chosen from the City of Philadelphia's PPR Tree Inventory 2023, 151,607 trees with position, species and trunk width: maple 18.0%, London plane and sycamore 11.3%, cherry and plum 10.5%, oak 9.1%, pear 4.9%, honeylocust 4.1%, linden 3.6%, zelkova 3.0%, ginkgo 2.5%. Served by https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer/11, 1,000 rows per request.
