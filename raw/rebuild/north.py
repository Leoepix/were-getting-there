"""Validate north and northeast sectors against the prepared Philadelphia GIS.
Run with a trusted directory produced by prepare.py. No files are modified.
"""
import argparse
import collections
import json
import math
import pickle
from pathlib import Path
import zlib

import numpy as np
import shapely as sh

# Reference junctions from the municipal street graph. IDs identify the surveyed
# intersections even if several adjacent parallel lanes have the same name.
CHECKS = {
    18361: "Broad / Girard", 12603: "Broad / Erie", 7901: "Broad / Olney",
    8591: "Germantown / Chelten", 2262: "Germantown / Evergreen",
    2376: "Ogontz / Cheltenham", 6281: "Roosevelt / Cottman",
    530: "Roosevelt / Woodhaven ramp F", 160: "Bustleton / Byberry",
}


def north(i, j):
    return -(2*j+1) >= abs(2*i+1)


def read_page(path):
    return json.loads(zlib.decompress(path.read_bytes(), -15))


def validate(source, folder):
    def load(name):
        with (source / (name + ".pkl")).open("rb") as stream:
            return pickle.load(stream)

    houses, attributes = load("LI_BUILDING_FOOTPRINTS")
    centres = sh.get_coordinates(sh.centroid(houses))
    owners = np.floor(centres / 128).astype(int)
    expected = {(int(i), int(j), fid) for (i, j), (fid, _) in zip(owners, attributes)
                if north(i, j)}
    del houses, attributes
    boundary = load("City_Limits")[0][0]
    sh.prepare(boundary)
    x0, z0, x1, _ = (math.floor(v / 128) for v in boundary.bounds)
    planned = {(i, j) for i in range(x0, x1+1) for j in range(z0, 0)
               if north(i, j) and boundary.intersects(sh.box(i*128, j*128, i*128+128, j*128+128))}
    network = read_page(folder / "network.bin")
    counts = collections.Counter()
    junctions = collections.defaultdict(set)
    spreads = collections.defaultdict(float)
    probes = collections.defaultdict(list)
    for label, layer in (("street", "Street_Centerline"), ("rail", "Rail")):
        geom, meta = load(layer)
        graph = {row[0]: row for row in network[label]}
        ends = {}
        for g, (fid, _, name, start, end, *_) in zip(geom, meta):
            if g.bounds[1] > 0:
                continue
            for n, point, idx in ((start, g.coords[0], 0), (end, g.coords[-1], -1)):
                x, z = point[:2]
                i, j = math.floor(x/128), math.floor(z/128)
                if (i, j) not in planned:
                    continue
                counts[label+'_ends'] += 1
                if fid not in graph or graph[fid][2 if idx == 0 else 3] != n or math.dist(graph[fid][-1][idx], (x,z)) > .01:
                    counts[label+'_lost'] += 1
                if n in ends and math.dist(ends[n], (x,z)) > .1:
                    counts[label+'_source_spread'] += 1
                    spreads[label,n] = max(spreads[label,n], math.dist(ends[n], (x,z)))
                ends[n] = (x,z)
                probes[i,j].append((label,fid,x,z))
                if label == 'street' and n in CHECKS:
                    junctions[n].add(name)
    del network
    seen = set()
    edges = {}
    seen_tiles = set()
    for u,v in json.loads((folder / "index.json").read_text()):
        if not any(north(i,j) for i in range(u*8-1,u*8+9) for j in range(v*8-1,v*8+9)):
            continue
        for k, tile in read_page(folder / f"{u}_{v}.bin").items():
            i = (int(k)+2048)//4096
            j = int(k)-4096*i
            h = tile["h"]
            edges[i,j] = h[:33],h[-33:],h[::33],h[32::33]
            if not north(i,j):
                continue
            seen_tiles.add((i,j))
            counts["missing_DEM_samples"] += tile["missing"]
            for name in ("s", "rail", "c", "b"):
                counts[name+"_tiles"] += bool(tile[name])
            for height, rings, faces, fid in tile["b"]:
                seen.add((i,j,fid))
                if height <= 0 or len(rings[0]) != len(faces) or len(set(map(tuple,rings[0]))) < 3:
                    counts["bad_shells"] += 1
            streets = collections.defaultdict(list)
            for entry in tile["s"]:
                streets[entry[2]].append(sh.LineString(entry[1]))
            rail = [sh.LineString(entry[0]) for entry in tile["rail"]]
            for label,fid,x,z in probes[i,j]:
                if label == "street":
                    if not any(path.distance(sh.Point(x,z)) < .02 for path in streets[fid]):
                        counts["missing_street_at_node"] += 1
                elif not any(path.distance(sh.Point(x,z)) < .02 for path in rail):
                    counts["missing_rail_at_node"] += 1
    for i,j in seen_tiles:
        for adj,a,b in (((i+1,j),3,2),((i,j+1),1,0),((i-1,j),2,3),((i,j-1),0,1)):
            if adj not in edges or ((i,j)>adj and north(*adj)):
                continue
            counts["terrain_seams"] += 1
            if not north(*adj):
                counts["regional_seams"] += 1
            if edges[i,j][a] != edges[adj][b]:
                counts["bad_seams"] += 1
    counts.update(city_tiles=len(planned), tiles_lost=len(planned-seen_tiles),
                  source_houses=len(expected), houses_lost=len(expected-seen),
                  houses_extra=len(seen-expected), junctions=len(junctions))
    print(json.dumps(dict(counts), indent=2))
    for (kind,node), gap in sorted(spreads.items()):
        print(f"Check {kind} node {node} before routing, observed endpoint spread {gap:.2f} m")
    for n, label in CHECKS.items():
        print(n, label, sorted(junctions[n]))
    if (any(counts[k] for k in ("tiles_lost","houses_lost","houses_extra","bad_shells",
            "bad_seams","missing_DEM_samples","street_lost","rail_lost","missing_street_at_node","missing_rail_at_node"))
            or any(len(junctions[n])<2 for n in CHECKS)):
        raise SystemExit("Northern geometry or connectivity regression")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("--map", type=Path, default=Path(__file__).resolve().parents[2] / "map")
    opts = parser.parse_args()
    validate(opts.source, opts.map)
