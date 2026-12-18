# From an idea to a working scene

`npm run brief` gives an artist or coding agent a local Three.js scene, the original request and a review checklist. **The first object is a calibration gyroscope.** The command runs no language model. Give the generated brief to an agent or build the requested subject yourself.

## First run

With project dependencies installed, run these from the repository root.

```sh
npm run doctor
npm run brief -- "A brass tide dial with a blue enamel face and a turning moon" --slug tide-dial
npm run dev
```

Open `/work/tide-dial/` on the local origin printed by Vite. Drag to orbit and pinch or scroll to zoom. **Play** runs the eight-second calibration cycle. Drag the time slider to inspect any pose. **Reset** restores the initial time and camera. With the canvas focused, **Space** toggles playback and **Home** resets it.

To continue in an agent session, give it this instruction.

> Read `work/tide-dial/BRIEF.md`. Replace the calibration gyroscope with the requested tide dial. Agree on dimensions, material slots and pivot names before splitting the work. Keep time-based capture and controls working. Check three passes and a narrow phone view. Record evidence in `work/tide-dial/QA.md`.

### Choosing a folder

- With no `--slug`, the CLI derives a lowercase name. It folds accents, transliterates Cyrillic and uses a stable `scene-` identifier when there is no portable name.
- Explicit names accept up to 48 lowercase ASCII letters or digits with single internal hyphens. Device names, paths, dots and traversal are rejected.
- Each run needs a **new** `work/<slug>/`. Existing files, folders and links are preserved. If a write fails partway, inspect the partial output and rerun with a new name. The CLI writes `BRIEF.md` last.
- Keep credentials out of requests. The text is stored in Markdown and may also appear in terminal history. It never becomes executable page code.

## Divide the work

The [scene template](../templates/scene/) is copied locally. Each scene imports its own modules and the shared installed Three.js package. The template stays separate from existing projects. Keep the `__IDEA__` placeholder if you customize its `BRIEF.md`.

| Owner | Files | Agreement |
| --- | --- | --- |
| Lead | `BRIEF.md`, `index.html`, `style.css`, `main.js`, `stage.js` | Replace sample labels, integrate the model, preserve camera controls, framing and capture. |
| Model | `geometry.js` | `createSubject(materials)` returns one group. World units are metres, +Y is up, +Z is the front and the table is at y = 0. |
| Finish | `materials.js` | `createMaterials()` supplies names agreed with the model owner. The sample separates brass, bronze, silver, steel and enamel. |
| Light | `lighting.js` | `lightScene({ scene, renderer, camera })` returns `target` and `eye` vectors plus the vertical `fov` in degrees. Adjust the table contact radius with the new foot. |
| Motion | `motion.js` | `DURATION` is in seconds. `pose(subject, seconds)` must produce the same transforms after a seek, a replay or a fresh load. |
| Review | `qa.js`, `QA.md` | `inspect({ subject, camera })` measures the submitted object. Inspect actual frames before signing off. |

The ruler projects 50 mm at the camera target. Objects closer to the lens appear larger. The sample gyroscope is 226 mm wide and 287 mm tall. Its rings follow a prescribed motion. It is suitable for checking pivots, reflections and scale. Use the [bell study](physics.md) for an example with a physical solver.

## Capture and review

Use a new output folder. Alternatively, append `?t=0&ui=0&pass=final` to the dev URL, then change the pass to `clay` or `wire`. Wait for `window.__frameReady === true` before reading the canvas.

```sh
npm run render -- work/tide-dial --out ../tide-dial-proof
```

`window.__sceneQA` reports dimensions in millimetres, mesh instances, triangle count, floor offset and visibility checks for rigid and instanced geometry. The default check accepts a floor error below 0.5 mm and requires every projected vertex to fit in the frame. Adapt those criteria for a floating object, a deliberate crop or a deforming mesh. The automatic checks cannot judge exposure or composition.

**Measured on the calibration scene.** In Chrome at 1280 × 720, the two ends of the cycle matched byte for byte in final, clay and wire on Apple M4 Metal and on SwiftShader, comparing each renderer to itself. The sample contains 58,080 triangles including repeated tick marks. **By eye**, the gold scale, base and rotor remain distinct on the desktop. Phone layouts were checked with touch emulation.

A local dev build on Apple M4 took a median **16.6 ms** for a time change on Metal (48 samples) and **447.7 ms** with software WebGL on SwiftShader (12 samples). Each warmed sample included a frame and a one-pixel readback at 1280 × 720. Hardware acceleration is recommended for playback.

## Read the environment check

`npm run doctor` checks Node, npm, Three.js and Vite. Missing core tools give a nonzero exit status. Playwright and a Chrome or Chromium executable are reported separately for capture. Set `ASTRA_CHROME` to the absolute executable path when using a nonstandard browser location.

Blender and the [Unreal bridge](unreal.md) are optional. The bridge runs its read-only `discover` command with Python bytecode writes disabled. Executable discovery does not establish that a renderer can draw a frame. The check starts no GUI, installs no packages and prints no machine paths.

For machine-readable output use `node tools/studio.mjs doctor --json`. Run `node --test tests/brief.test.mjs` for the standalone folder and scene checks. They need no browser or server.
