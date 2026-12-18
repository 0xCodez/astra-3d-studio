# Meridian · Ceremonial flags

Watch the sun disc move as a gust passes down the crimson flag. Then look at the six loops on its brass rod. The point swings freely, the short spans between loops sag and the rivets stay put.

![Compass, Sun and Wings hanging in the arched gallery](../gallery/flags/hero.jpg)

## Try the scene

With the repository dependencies installed, run `npm run dev` and open `/examples/flags/` on the local origin. Use a WebGL 2 browser. This standalone Three.js study adapts the standards from the Highwater parade. The geometry, crests and gallery are built locally from code.

- **Wind** ranges from calm to a strong gust. Set it to zero to see the permanent folds. **Pause** holds the current gust. **Play** resumes motion and restores 62% wind if the air was calm. Reduced motion starts paused.
- Choose **Compass**, **Sun**, **Wings** or **Bridge** to bring that crest to the centre. **Full** frames all three in landscape and favours the centre flag in portrait. **Detail** moves close to the embroidery. **Loops** shows how the tape wraps around the rod.
- Drag to orbit. Pinch or scroll to zoom. With the canvas focused, use the arrow keys, **+ / −**, **D** to cycle lenses, **Space** to pause or play and **Home** to reset the camera.

![Raised sun rays, interrupted gold stitches and tone-on-tone woven diamonds](../gallery/flags/detail.jpg)

## Reproduce a frame

Start with `/examples/flags/?ui=0&t=0&wind=62&house=sun&seed=1931`. Set the viewport at device scale 1 before loading. Wait for `window.__frameReady === true` and capture the canvas. The controller caps the drawing buffer at approximately 2.4 megapixels and device scale 2.

| Frame | Viewport | Append to the URL |
| --- | --- | --- |
| Hero | 1920 × 1080 | `&view=full&pass=final` |
| Embroidery | 1600 × 1000 | `&view=detail&pass=final` |
| Fastenings | 1440 × 850 | `&view=loops&pass=final` |
| Clay | 1920 × 1080 | `&view=full&pass=clay` |
| Wire | 1920 × 1080 | `&view=full&pass=wire` |

A finite `t` samples seconds in a 12-second cycle and holds that pose. Omit it for playback. For a 30 fps loop, sample `t = frame / 30` for frames 0 through 359. Use frame 360 only to check the seam. Change `house` to `compass`, `wings` or `bridge` to rotate the designs. The seed controls the placement of small lights in the gallery.

| Clay shows the gathers and raised edge | Wire shows the panel and its hardware |
| --- | --- |
| ![Three ivory flags in grazing light](../gallery/flags/clay.jpg) | ![Cyan cloth coordinates and brass attachment profiles](../gallery/flags/wire.jpg) |

## Build or adapt a standard

1. **Cut the panel.** [The loom](../examples/flags/loom.js) uses metres. A 1.21 m wide panel has a 2.50 m design height. Its sides drop 1.970 m before tapering to a point at 2.473 m. The centre flag uses six 63 mm tapes on 223.6 mm centres, a 48 mm diameter rod and 1.752 m between finial tips. The first tape centre sits 46 mm from the edge. Each tape turns over the shaft and extends 41 mm below the top of the cloth on both faces.
2. **Keep the attachment fixed.** [The vertex shader](../examples/flags/silk.js) evaluates each vertex from its position across the panel and its distance down the cloth. It allows up to 8 mm of sag between tapes. The gathered folds start 47 mm below the top, clear of the tape ends. Integer harmonics travel along the panel with a different phase on each rod. The same function places the 3.3 mm radius edge cord. Central differences give a local basis for lighting the displaced surface.
3. **Embroider in material coordinates.** [The crest paths](../examples/flags/crests.js) share a 512 × 1024 drawing grid with the V-cut. Scaling the vertical coordinate by the cut length keeps the circular motif round when the lower triangles taper. A 1024 × 2048 single-channel texture stores the damask in dark values and the embroidery in bright values. The fragment shader reads four neighbours for an edge bevel, then fades thread frequencies as the pixel footprint grows. [The swatches](../examples/flags/tokens.js) set yarn colours and the strength of metallic glints.
4. **Separate the room from the cloth.** [The arcade](../examples/flags/arcade.js) merges the columns, arches, glazing and lamps. A 29-sample lens filter softens this background in a separate target, so bright windows cannot bleed across the flag silhouette. [The display](../examples/flags/display.js) reuses that target during a gust and shares two indexed meshes across the three flags. [The controller](../examples/flags/main.js) owns time, framing and input.

The motion is an artistic approximation. Wind is a dimensionless control. The shader has no fabric solver, self-collision or guarantee of constant surface area. The embroidery uses shading for relief. The rod, loops, rivets and perimeter cord have geometry. Clay and Wire isolate the flags against neutral backgrounds and disable dye selection. Wire draws every fourth grid line on the 108 × 136 panel and selected hardware profiles. Use the underlying indices for triangle counts.

## Measured and observed

Each flag submits 37,184 triangles for cloth and piping plus 19,712 for the hardware. Two independent loads of each gallery view produced identical canvas PNGs on the same GPU. At 640 × 480 the first and last loop samples matched, and the calm pose matched at 0 and 4 seconds. All four decoded gallery JPEGs had zero pixels with all three channels at or above 250. By eye the small gold stitches remain separate in the close-up and the folds remain visible in Clay.

A local production build served under a nested path took a median **17.0 ms** per orbit step on Apple M4 with Metal and **177.5 ms** with SwiftShader, both in Chrome 159 at 1280 × 720. The runs used 64 and 12 warmed steps respectively, including the next animation frame and a pixel readback. Navigation through first readback took 0.28 s and 3.48 s in those runs. Performance and pixel values can vary across devices. Mobile checks used touch emulation.
