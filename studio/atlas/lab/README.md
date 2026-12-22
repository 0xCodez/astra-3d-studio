# Experiments you can run

Try one change at a time. Work from the root of the repository. After dependency installation,
the experiments work offline. No account is required. Use `python` or `py -3`
instead of `python3` where appropriate.

## Inspect in a browser

After `npm ci`, run `npm run models` to write a self-contained viewer to
`renders/studies/models.html`. Use `npm run models -- second` for a fresh copy.
Open the file locally in a WebGL 2 browser. The viewer embeds all four GLBs.
Select **Atlas** or **Skiff**, drag to orbit, pick a material or use **Detail**.
Use **Clay** to check form and **Wire** to check mesh density. **Final** uses a neutral
studio lighting rig. The [catalogue](../README.md) includes the actual film stills.

For an editable version run `npm run dev` and open `/examples/inspection/?model=atlas`
on the printed local address. Stop the server afterwards.

## Frame an actual mesh

Open [Atlas](../models/atlas.glb) or the [skiff](../models/skiff.glb) in a glTF
viewer. In Blender, File → Import → glTF 2.0 will also work. For a repeatable
neutral view, run a fresh background process with [this inspection script](inspect_models.py).

```sh
blender --factory-startup -b --python-exit-code 1 -P studio/atlas/lab/inspect_models.py -- atlas --render
blender --factory-startup -b --python-exit-code 1 -P studio/atlas/lab/inspect_models.py -- skiff --render --top
```

Omit `--render` to print the triangle count and bounds alone. Add `--out renders/second-view`
for a new folder. The script refuses to replace a render. Blender 5.3 was used for
the checks. Measurements below are the sizes of the imported meshes in Blender's
world axes. X spans the beam of Atlas and the long axis of the skiff.

| Model | X × Y × Z (m) | Triangles | Test |
|---|---|---:|---|
| [Atlas](../frames/atlas-model.jpg) | 33.28 × 44.23 × 11.10 | 268,260 | Compare the opening between shoulder and pod from above and from the three-quarter camera. |
| [Skiff](../frames/skiff-model.jpg) | 5.90 × 1.14 × 1.17 | 99,806 | Sight along the boards. Look for a rib that would poke through the hull. |

These are static exports under a studio light. The skiff uses vertex colours.
A viewer that ignores `COLOR_0` may show pale wood. Reimporting a GLB cannot
reconstruct a procedural shader, the load, the water or the original rig.

## Vary one cause

```sh
python3 studio/atlas/lab/surfaces.py
```

[Surfaces and movement](surfaces.py) uses the Python standard library. Try the
following in a Python prompt from the repository root.

```python
from studio.atlas.lab.surfaces import engine, grass, paint, sea, skiff

for f in (0, 24, 36, 48):
    t = f / 24
    print(f, sea(0.3, 0.1, t), grass(0.3, 0.1, 0.65, t), engine(t))
```

- Keep the same point in `sea`, then walk along the wind direction. The far swell
  should persist under the finer waves. Use `ripple` only after contact.
- Check the two lengths in `grass`. A gust changes angles while the root stays put.
- Change `engine` gain. The shaft angle accumulates revolutions across the power ramp.
  Use a separate response time for the exhaust and the ground disturbance.
- Vary distance to an exposed edge in `paint`. Compare it to a sheltered seam.
  Give `fastener` the distance below a bolt and inspect the direction of runoff.
- Sample `skiff` at the same station for a rib and a board. Change the station
  and compare again near a rising end.

## Cut a drainage channel through a shelf

[Relief](relief.py) needs NumPy. With no arguments it runs a synthetic valley test.
With a local square big-endian HGT grid, supply an in-bounds window and optionally
a fresh output path.

```sh
python3 studio/atlas/lab/relief.py
python3 studio/atlas/lab/relief.py local.hgt --crop 100 150 512 512 --radius 29 --out valley.npz
```

`metres` retains the measured elevation. `detail` is a local relief cue. Try two
radii, keep the camera fixed and compare where a drainage line crosses the
shelf. A bigger window preserves broader valleys. The small-scale result can steer
erosion in the geometry. It cannot by itself place debris convincingly.
Record the source, resolution and units of any data you bring in.
See [how Skyfleet used survey data](../SOURCING.md).

[Back to the studies](../README.md)
