# West and Southwest Philadelphia

## Building choices

- **West Philadelphia and Cobbs Creek** use `west_row` for ordinary attached residential lots. A brick party wall, full-width porch, masonry piers, steps and painted second-floor bay repeat along the block. Keep the porch inside its lot so that the steps leave the sidewalk clear.
- **Kingsessing and Southwest Philadelphia** use `west_apartment` for a two-unit variant with paired doors and mailboxes, a lower garage, projecting windows and separate balconies. The [Philadelphia Rowhouse Manual, printed page 8](https://www.phila.gov/media/20190521124726/Philadelphia_Rowhouse_Manual.pdf#page=10) documents elevated entries, lower garages, porches and bays in Southwest Philadelphia. The duplex arrangement is a game design choice. A footprint by itself cannot establish the number of households.
- **Cedar Park, Spruce Hill and the Clark Park area** suit `west_ornate`. A steeper cross gable, deep contrasting eaves, corbelled chimney, porch brackets and patterned siding distinguish the Queen Anne front. The [Chester–Regent district nomination](https://www.phila.gov/media/20190514141300/Chester-Regent-District-Nomination.pdf#page=38) describes how the style tied together rows, twins and individual houses. [Penn’s West Philadelphia Collaborative History](https://collaborativehistory.gse.upenn.edu/node/787) also documents Queen Anne rows and English Gothic influences on the 4200 block of Spruce.

These are placement recommendations for ordinary housing. Keep schools, university buildings, landmark residences and industrial sites separate. The street study’s West Philadelphia sample at 39.954° N, 75.216° W includes 1,021 footprints including the margin. The number counts mapped features across several building uses. It is not a target for the number of houses. Use the cleared plot to determine the orientation and outer dimensions. The mesh supplies detail inside that envelope.

## Blender assets reviewed

[Victorian Building Stylized by Aresdex](https://sketchfab.com/3d-models/victorian-building-stylized-ee27d96934234fe68301b6dfaffdb5af) is a 110,500-triangle Blender and Substance Painter study published under Creative Commons Attribution. [Haunted Victorian House by Gravity3D](https://sketchfab.com/3d-models/haunted-victorian-house-07d00daba8ea42608cc0c1f440507705) is a 216,900-triangle Blender model with 4K textures under Creative Commons Attribution. Both would need extensive reduction for repeated city blocks. The latter also has an unsuitable haunted-house treatment.

The three game designs in [region_west.py](../raw/blender/region_west.py) are original Blender assemblies. They use 74, 82 and 96 boxes respectively. Neither third-party geometry nor textures are bundled. All parts including stairs, balcony railings, cornices and rotated gable pieces fit the shared 6 × 10 × 12 m model envelope before lot fitting.
