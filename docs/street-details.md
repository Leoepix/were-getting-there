# Street details (phase 5)

A demo of one corner, 18th and Walnut, with the block up to Sansom Street. Open `/?start=18th`. `/?nostreet` turns it off. Nothing is placed anywhere else yet, and roads, ground, buildings and parks are untouched.

`js/street-details.js` holds the models and draws what is near: one instanced draw per kind, so ten or a thousand streetlights cost the same number of draw calls. `map/street/<page>.json` says where things stand and is loaded per 1,024 m page.

## Rebuild the data

    pip install pyarrow shapely numpy
    python3 raw/street/fetch.py SCRATCH
    python3 raw/street/poles.py SCRATCH        (needs services.arcgis.com)
    python3 raw/street/place.py SCRATCH
    node raw/rig/street-details.cjs 8172       (with the repo served on that port)

## What is real and what is not

- From records: streetlights, signal posts, which corners have signals, Bigbelly bins, bus shelters and their routes, racks, the hydrant, bike stations and how many docks they have, one-way directions, street names.
- By the city's own rules: which way each signal faces, colours, mounting heights, where the name and ONE WAY signs hang.
- Guessed: the outline of the sidewalk lights, signal timing (60 seconds), push buttons, how docks are lined up, which docks hold a bike, the shelter's advert, block numbers (typed in for this corner only).
- Things standing in the roadway or a wall are moved to the nearest free sidewalk.

## Before going citywide

- 203,140 poles are on record, 103,205 of them wood. They need their own model with wires.
- Hydrants: only 954 are mapped in the whole city.
- Stop signs come with Intersection Controls (all 16,992 junctions).
- The sign sheet has 64 slots and never drops an old one. Signals only cover junctions of two one-way streets.
- Bigbelly records can carry a wrong corner: PH216 says SE but its point is NE.
