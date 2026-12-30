# North and Northeast Philadelphia

Run the check from the rebuild worktree after preparing the city files and compiling the map. Supply the trusted scratch directory containing the local GIS pickle files.

```sh
python raw/rebuild/north.py /path/to/prepared-snapshot
```

This sector covers every 128 m tile whose center is at least as far north of City Hall as it is east or west. Both diagonals belong to North for this test. Data from the surrounding pages lets us compare the other side of the boundary too. The check uses the city street centerlines, rail lines, building footprints and city limits used by the compiler.

## First full snapshot

| Check | Result |
| --- | ---: |
| Tiles intersecting the city boundary | 12,343 of 12,343 |
| Footprint IDs in the correct centroid tile | 297,940 of 297,940 |
| Street endpoints in the network and tiled street geometry | 44,136 of 44,136 |
| Rail endpoints in the network and tiled rail geometry | 4,811 of 4,811 |
| Matched terrain edges | 24,601 of 24,601 |
| Matched terrain edges across sector boundaries | 352 of 352 |
| Missing terrain samples | 0 |

The audit checks the identity and coordinates of each endpoint in the graph, then verifies that the corresponding street or a rail line passes within 2 cm of that point in the tile. A shared node alone cannot prove a track or street is navigable. These checks do not measure vertical clearance, train paths, switch operation, facade fidelity or collisions in play.

## Northern landmarks for inspection

These locations come from survey nodes. The coordinates are local meters east and south of City Hall.

| Junction | Node | X | Z |
| --- | ---: | ---: | ---: |
| Broad and Girard | 18361 | 354.7 | -2117.3 |
| Broad and Erie | 12603 | 1054.0 | -6314.0 |
| Broad and Olney | 7901 | 1608.4 | -9620.8 |
| Germantown and Chelten | 8591 | -949.5 | -9259.9 |
| Germantown and Evergreen | 2262 | -3736.8 | -13785.5 |
| Ogontz and Cheltenham | 2376 | 445.0 | -13517.5 |
| Roosevelt and Cottman | 6281 | 9297.3 | -10239.3 |
| Roosevelt and Woodhaven ramp F | 530 | 14305.2 | -17300.7 |
| Bustleton and Byberry | 160 | 12647.8 | -19002.5 |

## Open routing issues

The source contains 12 street node IDs whose endpoint positions differ by over 10 cm in this sector. Node 9133 appears on Park Line Drive and West Duncannon Avenue, 4,430.62 m apart. Nodes 30019 and 30036 shift by roughly 324 m at Tacony Creek Trail. Other cases include Wyoming Circle, Walnut Lane Circle, Glendale Circle and Cottman Avenue at Ryers Avenue.

Preserve the surveyed linework. Before routing vehicles, check each record for reversed endpoint order and separate distant junctions that reuse a node number. Validate actual grade and direction at the remaining crossings before allowing turns. The audit lists the affected IDs as warnings separately from lost geometry.
