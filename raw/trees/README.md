# Philadelphia street trees

Five species missing from `raw/blender/trees.py` (pear, plane, maple, oak, spruce, bush), in the same style: cherry, honeylocust, linden, zelkova and ginkgo. Built by `python3 raw/blender/trees_philly.py`. The game loads them from map/parks/trees.bin (raw/blender/tree_pack.py).

- `tree_<species>0.glb` is the close version, `tree_<species>1.glb` the light one. Units are metres and the trunk stands at the origin.
- Vertex colour `shade` darkens the inner and lower leaves. three.js multiplies it in when `vertexColors` is on. Leaves need alpha testing, not blending.
- The distant picture (`tree_*2`) that `trees.py` makes for its own trees isn't made here yet.
- Heights (7 to 14 m) are typical figures, not survey data.

Species were chosen from the City of Philadelphia's PPR Tree Inventory 2023, 151,607 trees with position, species and trunk width: maple 18.0%, London plane and sycamore 11.3%, cherry and plum 10.5%, oak 9.1%, pear 4.9%, honeylocust 4.1%, linden 3.6%, zelkova 3.0%, ginkgo 2.5%. Served by https://mapservices.pasda.psu.edu/server/rest/services/pasda/CityPhillyParks/MapServer/11, 1,000 rows per request.

## Planting plan (not used by the game yet)

`python3 raw/trees/plan.py <scratch folder>` samples 1 in 15 inventory records and writes:

- `plan.json`: per 1024 m map page, how many street and park trees to plant and the species mix. Positions are meant to be generated as tiles stream in, not stored.
- `rittenhouse.json`: one test park, with its outline and 149 of its 212 recorded trees at their recorded positions, as x, z, model, height. Paths, fountain and buildings are not in it.

Planting shares, set at the top of the script: all recorded trees on streets in Center City and University City, 40% on other streets, 70% in squares and parkways, 40% in other parks (70% inside the two busy zones). About 71,000 citywide.

Suggested drawing distances, not measured in the game: full model to 60 m, light model to 250 m, flat picture to 800 m. In Center City that is about 35,000 triangles on average and 76,000 in the densest spot, if every distance hits its maximum together.

The inventory hardly covers woodland. The Wissahickon and similar conservation land need their own rule. The trees' ground heights, paths and road clearance also wait for the ground and road work.
