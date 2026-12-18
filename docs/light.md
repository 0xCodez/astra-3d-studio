# Vesper · Opal table lamp

Follow the highlight from the 72 pressed ribs down to the rolled bronze rim. Switch off the lamp and the same ribs catch the window instead.

![Vesper at dusk on honed charcoal stone](../gallery/light/hero.jpg)

## Try the controls

With the repository dependencies installed, run `npm run dev` and open `/examples/light/` on the local origin. Use a browser with WebGL 2 and floating-point render targets. The scene builds its geometry, textures and lighting locally.

- Click the lamp or press **Space** to pull the chain. **Day** and **Dusk** change the room independently.
- Drag or use the arrow keys to orbit. Pinch, scroll or use **+ / −** to zoom. **D** switches lenses and **Home** resets the camera. For shortcuts, focus the canvas.
- Use **Bronze roughness** in **Final**. **Clay** and **Wire** hold the lighting fixed and disable finish controls.

| Dusk, lamp on | Day, lamp off |
| --- | --- |
| ![The lower diffuser lights the turned walnut and brass bead chain](../gallery/light/detail.jpg) | ![The same glass catches tall studio reflections in daylight](../gallery/light/day.jpg) |

## Change one variable

![Polished bronze on the left, satin bronze on the right](../gallery/light/comparison.jpg)

**Left 0.14 · Right 0.68.** Only the bronze roughness control changes. Watch the sharp reflection of the diffuser spread across the foot. The rolled trim retains a finer polish than the oxidized apron. Each half uses the same 1200 × 1000 camera, light, exposure and texture seed.

## Reproduce the frames

Start at `/examples/light/?ui=0&t=0&seed=1931`. Set the viewport at device scale 1 before loading. Wait for `window.__frameReady === true` before capturing. The optional `t` samples a 16-second camera orbit in seconds. The page renders on demand and rests after input settles.

| Frame | Viewport | Append to the URL |
| --- | --- | --- |
| Hero | 1920 × 1080 | Defaults |
| Close-up | 1600 × 1000 | `&view=detail` |
| Daylight | 1600 × 1000 | `&view=detail&room=day&power=0` |
| Bronze pair | 1200 × 1000 each | `&view=foot&roughness=0.14` then `&view=foot&roughness=0.68` |
| Diagnostics | 1920 × 1080 | `&pass=clay` or `&pass=wire` |

| Clay reveals mould depth | Wire shows selected mesh rings and meridians |
| --- | --- |
| ![Untextured lamp with clearly modelled ribs and foot](../gallery/light/clay.jpg) | ![Hidden-line view with visible profiles and a 50 mm ground grid](../gallery/light/wire.jpg) |

## Reuse the study

[The model](../examples/light/lamp.js) turns millimetre profiles into indexed geometry in metres. Keep the origin at the foot. The lamp measures 351.8 × 423 mm excluding the cord. [The finishes](../examples/light/materials.js) share one Three.js r187 shader program. A 420 lm design target and 0.25 m² diffuser estimate set the radiance scale. Scattering, disk illumination and soft shadows are analytic approximations. Use the result for visual comparisons. Absolute illuminance remains unverified.

[The studio](../examples/light/studio.js) renders a reflected camera into the slab, then applies lens blur and a single display transform. [The controller](../examples/light/main.js) owns lens presets and timing. Keep the camera and seed fixed when adjusting one finish.

## Measured and observed

Two independent 1920 × 1080 hero PNGs were byte-identical on the same GPU. The decoded hero JPEG had zero pixels with all three channels at or above 250. By eye, the ribs remain distinct across the bright centre and the cord contacts the stone.

At 1280 × 720, a local production build took **16.8 ms median** per orbit step on Apple M4 with Chrome 159 (64 steps) and **385.8 ms** on Chromium 160 with SwiftShader (12 steps). Each step includes the next animation frame and one pixel readback after warm-up. Initial navigation through first readback took 0.27 s and 7.87 s respectively on these runs. Shader compilation and system load affect startup. Phone controls were tested with touch emulation.
