# Inspect a GLB in the browser

Start with the brass aperture scale on Meridian. Pick the satin plate, then the polished rim. Both parts catch the same light. The plate spreads it over the numbers while the rim concentrates it into a thin line.

Run `npm run dev` with the repository dependencies installed. Open `/examples/inspection/` on the local origin in a WebGL 2 browser. The page loads one local model at a time and reuses it when you switch back. It needs no network service, native editor or external texture library.

| Model | Source | Primitive instances | Materials | Triangles |
| --- | --- | ---: | ---: | ---: |
| [Meridian No. 7](../examples/inspection/meridian.glb) | [Blender](blender.md) | 73 | 16 | 219,444 |
| [Brass gallery](../examples/inspection/gallery.glb) | [Unreal Engine](unreal.md) | 124 | 6 | 16,608 |
| [Atlas](../studio/atlas/models/atlas.glb) | [Skyfleet](../studio/atlas/README.md#hull) | 91 | 28 | 268,260 |
| [River skiff](../studio/atlas/models/skiff.glb) | [Jade Passage](../studio/atlas/README.md#skiff) | 4 | 4 | 99,806 |

The counts include repeated parts. The gallery reuses eleven geometries. Each instance of a column, clock tick or step counts separately.

## Look around

- **Lens**, **Hall**, **Atlas** and **Skiff** switch models. Drag to orbit and pinch or scroll to zoom. The gallery camera stays inside the walls.
- **Detail** moves in on the aperture, clock or centre of the hull. The circular arrow restores the starting viewpoint. Focus the canvas to use the arrow keys, **+ / −**, **D** and **Home**.
- Tap a surface or open **Pick a material** to reach a hidden part. The swatch shows the exported base color. **Metal** and **Rough** give metalness and roughness on a scale from zero to one. The glass also reports its index of refraction. Press **Escape** to close the list or clear a selection.
- **Final** uses the GLB materials. **Clay** replaces them with matte plaster. **Wire** traces the visible triangles and picks out selected parts in copper. The diagnostic passes hide the crown glass so you can see all eleven iris leaves. The picker always reads the original material.

## Reproduce a view

Set the viewport and device scale before opening a link. Wait for `window.__frameReady === true`. The viewer renders on demand and rests when interaction settles.

| View | Local path |
| --- | --- |
| Atlas from the film side | `/examples/inspection/?model=atlas` |
| Inside the skiff | `/examples/inspection/?model=skiff&view=detail` |
| Lens with controls | `/examples/inspection/?model=lens` |
| Gallery with controls | `/examples/inspection/?model=hall` |
| Clean lens frame | `/examples/inspection/?model=lens&t=0&ui=0&pass=final` |
| Aperture blades | `/examples/inspection/?model=lens&t=0&ui=0&view=detail&pass=wire` |
| Gallery relief | `/examples/inspection/?model=hall&t=0&ui=0&pass=clay` |

`t` samples a 16-second camera path. The overview circles the lens once. The close-up and gallery views use shorter arcs to keep the dial visible. A 16:9 gallery frame at `t=0` with `ui=0` starts at the position and vertical field of view stored in the GLB.

Use the [capture command](capture.md) to save all three passes for a film model.

```sh
npm run render -- examples/inspection --model atlas --out ../atlas-proof
npm run render -- examples/inspection --model skiff --view detail --out ../skiff-detail
```

## What carries over

The [viewer](../examples/inspection/main.js) reads the bundled exports with Three.js. The [lighting rig](../examples/inspection/studio.js) builds reflections from colored panels and combines a shadow map with soft contact shading. The dark bench belongs to the viewer. The Blender study retains its full procedural finishes, and Unreal retains its own lighting. All three passes here are browser previews of the exported geometry.

For the two film exports the browser normalises the longest dimension for framing. Read native lengths from the [lab measurements](../studio/atlas/lab/README.md), or import the GLB into Blender. Both exports have simplified materials. Inspect the film images separately to evaluate the production lighting, crew and water.

To make a single portable HTML with all four exports run `npm run models` and open `renders/studies/models.html` in a WebGL 2 browser. For a second copy run `npm run models -- second`.

## Measured and observed for Lens and Hall

In a local production build under a nested URL, Chrome on Apple M4 took a median **16.4 ms** per lens orbit step and **16.9 ms** per gallery step. Chrome with software WebGL through SwiftShader took **810.4 ms** and **79.1 ms** respectively. The measurements used 1280 × 720 at device scale 1, with 30 warmed steps on Metal and 10 on SwiftShader. Each step included the next animation frame and one pixel readback. Use hardware acceleration for interactive inspection.

At the same resolution, repeated SwiftShader captures at 0 and 16 seconds matched byte for byte in all six model and pass combinations. On Metal the first lens render differed from a warm reload by one channel level at seven pixels under the glass. Repeated warm captures matched. By eye the dial stays legible in the close-up and the diagnostic views expose the blades. The mobile checks used touch emulation.
