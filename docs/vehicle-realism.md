# Vehicle realism overhaul

Built on the main revision that merged drifting and random takeover events.
This is an original procedural modelling pass, not an import from a commercial
racing game or a photo-scanned asset library.

- Six car-specific premium interiors: 2018 Altima, Charger Scat Pack,
  Challenger Scat Pack, Trackhawk, C8 Corvette and F80 M3. Other enclosed
  road cars use the new cabin with proportions and trims adapted to the model.
- Padded, swept dashboard sections; layered door cards and upholstery; curved
  seats, bolsters, headrests, belt receivers and stitching; detailed consoles,
  vents, pedals, mats, wheel and controls. Separate material batches and
  repeatable microtextures distinguish leather, cloth, plastic and metal.
- Animated speed and RPM needles, gear/speed display and steering-wheel
  rotation driven by RoadDrive state. The original clickable radio remains
  attached to each cabin's model-specific anchor.
- Original road-car bodywork has denser profile samples, shape-preserving
  curvature, smoothed normals, detailed wheel openings and crowned hood
  panels. The active vehicle gets a rounded tire/rim model, separated
  paint/rubber/metal/glazing/lighting materials, and visible seats behind
  the windows. Calipers pivot with steering/suspension, not wheel spin.
- The owned/driven model gets the highest geometry/material detail.
  Near background cars use a medium mesh; far traffic retains reduced,
  instanced geometry. This avoids using the full interior on every car.
- Existing engine, drift, takeover, suspension, wheel rig, save and radio
  systems remain intact. Bikes, ATVs, horses and the Slingshot retain their
  original open-vehicle models and driving views.

## Verify

In game: F2 (or backtick), T, Vehicles, then Drive. V switches between
cockpit and chase. K opens the existing car radio.

From the repository root:

```sh
node --test raw/rig/vehicle-realism.test.cjs raw/rig/wheels.test.cjs raw/rig/drive-suspension.test.cjs raw/rig/takeover-test.cjs
node raw/rig/fleet-test.cjs
node raw/rig/f80-unit.cjs
```

These exercise the actual bundled Three.js geometry, LODs, six premium
cockpits, material batches, transparent glass, wheel rigs, respray hook,
animation state, and the existing driving/takeover behavior. They do not
measure real GPU performance or demonstrate a full live browser playthrough.

## Limits / next pass

Procedural models have approximate dimensions rather than scan-accurate
manufacturer geometry. Exterior glass is transparent on the actively driven
premium cars; background traffic still uses opaque, inexpensive glazing.
Mirror surfaces use environment reflections, not live rear-facing cameras.
The dashboard shows live speed/RPM/gear, while physical button interaction
outside the existing radio is not implemented. The city's visual style and
other vehicles are unchanged. Commercial racing-game fidelity would require
an additional licensed or original high-poly asset and PBR-texture pipeline.
