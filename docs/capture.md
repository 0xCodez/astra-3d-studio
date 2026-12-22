# Render a scene

Run `npm run doctor` after `npm ci`. Use an installed Chrome, set `ASTRA_CHROME` to the absolute path of the browser executable, or install a matching browser with `npx playwright install chromium`. The exporter also recognizes Playwright's headless shell.

From the repository root, give each shot a new output directory.

```sh
npm run render -- examples/light --out "../Lamp detail" --view detail
npm run render -- examples/physics --out ../bell --time 0.595 --view cutaway
npm run render -- examples/flags --out ../sun --time 3.25 --width 1920 --height 1080
npm run render -- examples/inspection --out ../lens
npm run render -- examples/inspection --model hall --out ../gallery-proof
npm run render -- examples/inspection --model atlas --out ../atlas-proof
npm run render -- examples/inspection --model skiff --view detail --out ../skiff-detail
```

For a [scene created from a brief](brief.md), use its exact folder. The first capture shows the calibration model until you replace it.

```sh
npm run render -- work/tide-dial --out ../tide-dial-proof --time 0
```

The command starts a temporary Vite server on `127.0.0.1`, opens each pass in a fresh browser context and closes the browser and server after capture. It ignores the site build configuration and leaves the production build alone. Use trusted scene code and local assets. External HTTP requests from the capture page are blocked.

## Framing

Default output is 1280 × 720 at device scale 1. `--width` and `--height` take whole pixels up to 8192 per side. A second limit keeps the requested size within each scene's native drawing budget. The exporter checks the actual canvas size and never stretches a smaller frame.

| Scene | Values for `--view` | Pixel limit |
| --- | --- | ---: |
| `work/<slug>` | full | 3,200,000 |
| `examples/light` | full, detail, foot | 3,200,000 |
| `examples/physics` | full, detail, cutaway | 8,294,400 |
| `examples/flags` | full, detail, loops | 2,400,000 |
| `examples/inspection` | full, detail | 3,200,000 |

- `--view` defaults to `full`. Only the [GLB inspector](inspection.md) accepts `--model`. Choose `lens`, `hall`, `atlas` or `skiff`. Each capture uses the Three.js inspection rig. For the original lighting and water, open the [film studies](../studio/atlas/README.md).
- `--time` is a nonnegative decimal in seconds, with a default of zero. Loops retain their own periods. Bell replay accepts up to 60 seconds and snaps to the nearest 1/480 second.
- `--out` requires an unused local directory name under an existing parent. Quoted spaces and a leading `../` work. Existing files, directories, symbolic links and mixed traversal such as `folder/../new` are rejected. After a partial filesystem write, inspect the output and choose a new name.

## Check the evidence

Review `final.png` for materials and light, `clay.png` for form and `wire.png` for topology. Open `measurements.json` beside them.

- The top level records the requested scene, model, view, seconds, dimensions and browser version. Each pass gives a reproducible relative URL, a PNG SHA-256 digest and the detected rendering backend.
- `camera` describes the last perspective scene draw, including its vertical field of view in degrees. Positions use the scene's own units. `lastDraw` counts calls and primitives for that draw alone. Wire passes may submit lines separately.
- `stats` measures visible pixels of the exported canvas. `meanLuma`, `lumaDeviation` and the 1st, 50th and 99th percentiles use encoded 8-bit RGB. Dark and white percentages count visible pixels with all three channels at most 2 or at least 253. Inspect the actual highlights and edges before judging the image.
- The scene template also reports `sceneQA` with dimensions, grounding, framing and subject triangle counts. The [bell](physics.md) reports the sampled time, shell angle in radians and strike count.

Each pass must signal `window.__frameReady === true` and keep a readable WebGL 2 canvas. The exporter rejects blank or duplicate passes, changed cameras, changed replay states and a failed `window.__sceneQA.ok`. For a custom scene, retain a Three.js perspective camera, the `t`, `ui` and `pass` query contract and `preserveDrawingBuffer: true`. Keep scene checks appropriate for the subject.

For CPU capture, set `ASTRA_CPU=1` in the environment. This selects SwiftShader and prefers the matching Playwright shell over a system browser. An explicit `ASTRA_CHROME` always takes precedence. Run the same command into a second directory to compare hashes. Compare the same browser, driver and backend, since GPU rounding can vary across machines.

Run `node --test tests/capture.test.mjs` for offline argument, destination and measurement checks. These tests do not start a browser or server.
