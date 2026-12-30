# South Philadelphia building modules

[region_south.py](../raw/blender/region_south.py) supplies three original models to the Blender exporter. Each uses a 6 m wide, 10 m tall and 12 m deep local bounding box. That envelope is a fitting convention. The occupied footprint and height come from the mapped site. Each model includes a rear entrance, rear windows, party walls and a flat roof behind a parapet. The stoop and awning fit inside the envelope, leaving neighboring lots and the street clear when the assigned lot is clear.

| Model | Where to use it | Architectural cues |
| --- | --- | --- |
| `south_row` | Narrow residential blocks in Passyunk Square, Pennsport, Whitman and nearby neighborhoods | Two levels, brick, painted cornice, marble-colored stoop, striped hood and a replacement picture window |
| `south_apartment` | Mixed-use frontages around South 9th Street and the Italian Market | Two flats above a shop, striped valance, glazed storefront and separate stair entrance |
| `south_ornate` | Older Queen Village and Society Hill townhouses | Georgian-inspired three-bay brick facade, decreasing upper sash height, projecting lintels, belt courses and a dentilled cornice |

These are neighborhood types. A specific facade, occupancy or construction date cannot be inferred from terrain heights or parcel outlines. Prioritize mapped landmark geometry and existing entrances. Keep the wide party walls aligned in a row and preserve an actual alley when the surveyed footprints leave one.

## Architectural research

The [Philadelphia Rowhouse Manual](https://www.phila.gov/media/20190521124726/Philadelphia_Rowhouse_Manual.pdf#page=8) describes Georgian and Federal townhouses in Queen Village and Society Hill. Its illustrated typology guided the number of bays and window arrangement. The [Pennsylvania State Historic Preservation Office](https://pahistoricpreservation.com/rethinking-the-row-house/) discusses changes to older facades, including resurfacing and new cladding. The [Philadelphia City Planning Commission’s 9th and Ellsworth plan](https://www.phila.gov/media/20190430143543/9thAndEllsworth_RedevelopmentPlan.pdf#page=3) describes the conversion of rowhouses into stores and the rehabilitation of awnings in the Italian Market.

## Blender assets reviewed

| Asset | Listed terms | Fit |
| --- | --- | --- |
| [Brick appartments by Evolix777](https://blendswap.com/blend/24616) | CC BY, Blender 2.8x | Brick apartment candidate. Its embedded textures would require a material conversion for the shared palette. |
| [Modular apartment block by Wind Kanter](https://blendswap.com/blend/27219) | CC0, Blender 2.8x | Array-based apartment option for longer blocks. Narrow South Philly lots need separate doors and frontage widths. |
| [Brick House Fbx by adam127](https://sketchfab.com/3d-models/brick-house-fbx-7fbd0e7399f547e3a13b1e83e1064073) | CC BY, authored in Blender 2.79 | A general brick-house alternative. The South Philly modules require flush side walls and a fixed curb envelope. |

No third-party model, texture or photograph is embedded. The original geometry lets the game reuse a single palette and fit each facade to its block.

## Geometry check

A Python bounds check validated 54 rowhouse, 64 mixed-use and 92 townhouse solids. All have positive dimensions and remain within the envelope. This check covers each module in local coordinates. Street, traffic and neighboring lot clearance depend on placement in the game.
