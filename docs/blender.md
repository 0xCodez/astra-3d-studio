# Meridian No. 7 · Blender

A brass field lens rests on oiled walnut. The polished lips return thin highlights. The satin dial spreads the same light across its engraved scale. Look through the crown glass to find the eleven iris leaves behind it.

![Meridian field lens with a brass aperture scale, dark leather grip and blue reflections in the glass](../gallery/blender/meridian.jpg)

## Run the study

Use a desktop build of Blender with Cycles, Open Image Denoise and the bundled glTF exporter. The script targets Blender 4.5 LTS and newer. The gallery was rendered with Blender 5.3.1 on Apple silicon. Everything runs locally with Blender's Python, built-in vector font and procedural materials. No package install, downloaded art or third-party extension is required.

From the repository root, try a quick proof first.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python adapters/blender/study.py -- --out ../meridian-qa --qa
```

Use a **new directory for every run**. Parent directories may already exist. The adapter refuses an existing destination, including an empty directory or a symlink. It also refuses an interactive session or an input Blender file. If a run fails, its partial files stay in place for diagnosis.

Omit `--qa` for the standard image. For the full gallery, change the destination and preset.

```sh
blender --background --factory-startup --python-exit-code 1 \
  --python adapters/blender/study.py -- --out ../meridian-gallery --publish
```

The `--` separator sends the remaining arguments to the script. Keep `--python-exit-code 1` before `--python` so a Python failure reaches the caller. On macOS, if `blender` is absent from your shell path, use the Blender executable inside the application bundle. See [Blender command line arguments](https://docs.blender.org/manual/en/5.3/advanced/command_line/arguments.html).

| Preset | Main image | Maximum samples | Sampling limit | Extra images |
| --- | --- | ---: | ---: | --- |
| `--qa` | 720 × 480 | 8 | 35 s | Optional |
| Default | 1200 × 800 | 28 | 135 s | Optional |
| `--publish` | 1800 × 1200 | 80 | 390 s | Clay and wire |

`--publish` writes local files only. Add `--breakdown` to a QA or default run for both diagnostic images at the preset resolution. Each diagnostic is capped at 1440 × 960. Clay has a maximum of 20 samples and 100 seconds, wire has 32 samples and 95 seconds. Smaller presets also cap those limits.

Cycles uses up to three CPU render threads. Put `--threads 1` before `--python` to lower that cap. Adaptive sampling and denoising are enabled for the main image and clay. The wire view uses fixed sampling to retain fine lines. [Cycles time limits](https://docs.blender.org/manual/en/5.3/render/cycles/render_settings/sampling.html) cover sampling. Allow additional time for startup, geometry, export, denoising and file writes.

## Read the results

| Output | What to inspect |
| --- | --- |
| `meridian.jpg` | The Cycles beauty pass. Check the aperture numerals, inside edge of the glass and contact with the bench. |
| `meridian.blend` | Editable scene with the camera, lights, table and full procedural node graphs. Open the Layout workspace for the camera view. |
| `meridian.glb` | The instrument alone, with one shared floor pivot, distinct parts and portable materials. |
| `meridian-clay.jpg` | A single plaster material reveals the milled grooves, diamond grip and slots in the fasteners. |
| `meridian-wire.jpg` | Triangulated Cycles wireframe. The front glass and desk are hidden to reveal the iris and isolate the silhouette. |
| `measurements.json` | Completion record with image dimensions, elapsed seconds, rendering limits, exposure, camera, light powers, geometry and file sizes. |

For an automated run, require a successful process exit and parse `measurements.json`. It is written last. The adapter checks the GLB container, embedded buffer, glass transmission, triangle count and source bounds. It decodes each saved JPEG and samples a grid of display values. The three luma percentiles use 8-bit units. The white fraction counts samples with **all three channels** at or above 250. Check the image as well. A low fraction can still hide a missing reflection or an unreadable scale.

| Single material | Render triangles with the iris exposed |
| --- | --- |
| ![Clay pass showing slots, ridges and milled grooves](../gallery/blender/meridian-clay.jpg) | ![Blue wireframe with the eleven iris leaves and lettering highlighted in copper](../gallery/blender/meridian-wire.jpg) |

**Measured on the gallery run.** Blender 5.3.1 used three CPU render threads and took 442 seconds from script start through the three image checks. The GLB held 73 meshes, 16 materials and 219,444 triangles. Blender reimport and Three.js agreed on the dimensions below. Timings vary with hardware and load.

**By eye.** The fine dark ticks remain distinct on the light side of the dial. The leather softens behind the lock wheel, while the blue reflections stay inside the front element. Those are useful details to revisit when changing exposure or focus.

## Make a controlled change

- **Geometry.** [turning.py](../adapters/blender/turning.py) turns radial profiles and wraps mesh lettering around the barrel. [instrument.py](../adapters/blender/instrument.py) assembles the lens, 120 tapered grooves, grip and lock wheel. Draw dimensions in millimetres. Each mesh converts to metres once at construction. Blender uses Z up, with the instrument extending along +Y from the dial.
- **Camera.** [bench.py](../adapters/blender/bench.py) uses a 75 mm camera lens, a horizontal 36 mm sensor and a 0.350 m focus distance at f/24. The engraved 90 mm belongs to the instrument. Try f/12 to soften the rear collar. Both diagnostic views keep the composition and disable depth of field. See [Blender cameras and focus](https://docs.blender.org/manual/en/5.3/render/cameras.html).
- **Light.** The warm window rakes across the knurling. The cool rear strip outlines the leather. Set only the rim's power to zero and run another QA proof. Compare the top edge of the grip against the background at the same exposure.
- **Finish.** In [finishes.py](../adapters/blender/finishes.py), compare the spun brass roughness of 0.32 with the polished value of 0.155. Change the spun value to 0.155 for a second run. Watch the width of the reflection over the aperture numbers. Leave light size and exposure fixed.
- **Render.** [study.py](../adapters/blender/study.py) holds the budgets, exporter and measurements. The seed is fixed. Differences in sampling time, Blender version or denoising can change individual pixels.

## Take the asset into another renderer

The GLB uses metres and Y up. The front faces +Z. Its reference dimensions are **99.681 × 92 × 147 mm** in glTF X, Y, Z order. The near-floor pivot sits below the front element. Keep the assembly together when transforming it.

The mesh carries the numbers, knurling, stitching and blades. During export the adapter substitutes simple Principled materials with explicit base color, metalness, roughness, transmission and index of refraction. It then restores the original node graphs. Fine patina, fibre relief, optical thin film and the studio light rig live in the Blender scene. Other renderers need their own light or environment for the brass to reflect. See [Blender's glTF material mapping](https://docs.blender.org/manual/en/5.3/addons/scene_gltf2.html).

**Three.js** — If the studio's Node dependencies are installed, run the optional [import check](../adapters/blender/check.mjs). It uses the actual Three.js loader, refuses external resources and checks triangle areas, normals, glass transmission, dimensions and the floor pivot. It reads the files locally without starting a server.

```sh
node adapters/blender/check.mjs ../meridian-qa
```

Provide the GLB at a URL served by your application. In an existing lit scene, load the assembly with [GLTFLoader](https://threejs.org/docs/pages/GLTFLoader.html).

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const lens = await new GLTFLoader().loadAsync('./meridian.glb')
scene.add(lens.scene)
```

Start with a camera about 0.35 m from the dial and a near plane below that distance. A camera framed for metre-sized objects can make this lens look like a speck.

**Unreal Engine** — Use **File → Import Into Level** for the assembly or the Content Browser for individual assets. Verify the assembled length is about 14.7 cm and check the crown glass in your target lighting. If the import path ignores transmission, assign a glass material to the crown mesh. See [Epic's glTF import guide](https://dev.epicgames.com/documentation/en-us/unreal-engine/importing-gltf-files-into-unreal-engine).
