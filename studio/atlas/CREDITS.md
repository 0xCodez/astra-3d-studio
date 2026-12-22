# What the studies contain

The published images and short clips are studio renders. The two GLBs are static
teaching exports from individual procedural models. These materials do not include
the production projects, private briefs, concept art, reference photos, cloud
bundles or access keys. Source links point to other collections. Check the
terms for each source before any use beyond study.

## Skyfleet

The studio built the fleet, landscapes, shaders and effects in code with Blender,
Cycles, Python, NumPy and OpenVDB. FFmpeg made the excerpts. The original score
and effects were synthesized in code.

| Frame name | Figure | Time in the 24 fps cut |
|---|---|---|
| aureole | Pelagos | 02 s |
| meridian | Ochre | 06 s |
| solace, enamel | Saffron, with a separate cockpit detail | 10 s |
| kestrel | Rime | 14 s |
| juniper | The Narrows | 18 s |
| halcyon | Trade Winds | 22 s |
| nocturne | Hush | 26 s |
| atlas | Confluence | 30 s |
| petrel | Breakwater | 34 s |
| lance | Cinder | 38 s |

Unqualified fleet frames show local frame 048 in the delivered shot. The suffixes
`-early` and `-trial` denote the first and revised lighting studies at the same
local frame number. They retain the cameras, designs and conditions of their
respective versions. Treat the comparisons as art direction history. They change
more than one variable at once.

For Atlas, the early modelling task used Opus 5.5. Opus 5.6 implemented the
revised flagship geometry. GPT-6.3 Astra directed and assembled the final shot.
The studio's current allocation of modelling to Astra is a production decision.
A preference for one frame does not establish a general ranking of models.

Terrain Tiles was accessed on 2026-12-21 from
[AWS Open Data](https://registry.opendata.aws/terrain-tiles/).
United States 3DEP and SRTM elevation data courtesy of the U.S. Geological Survey.
See the [Tilezen data inventory and attribution](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
Elevation windows informed vertex placement. No survey files or photographic
textures are included.

## Jade Passage

The `passage`, `skiff`, `paddle` and `wake` frames are film frames 0000, 0112, 0156
and 0300 at 24 fps. Three.js provided camera and timing calculations. Blender,
Cycles, Python and C++ built and rendered the gorge, skiffs, water and characters.
The adapted face base came from [MakeHuman](https://www.makehumancommunity.org/)
through [MPFB](https://static.makehumancommunity.org/mpfb.html).
See the [MPFB mesh and software terms](https://github.com/makehumancommunity/mpfb2/blob/master/LICENSE.md).
The teaching model contains the boat only. Sound was synthesized in code.

## Twenty Worlds

The still studies are Dragon Pass (`scale`), Tide Gauge (`tide`), Long Winter
(`winter`), The Receiver (`field`) and Dry Dock (`port`). They come from the
studio's earlier still series. Do not infer the later film's edit order,
walking speed or timing from these images. The base traveller used
[MPFB](https://static.makehumancommunity.org/mpfb.html) and
[MakeHuman Community assets](https://static.makehumancommunity.org/assets/assetpacks.html)
credited as CC0 in the production record. The studio adapted wardrobe, silhouettes
and equipment. Character meshes are not part of the study exports.

## Study exports

| Asset | Excerpt or scope |
|---|---|
| `blade.mp4` | Jade Passage, frames 096–167 |
| `thrust.mp4` | Skyfleet, frames 204–275 |
| `breaker.mp4` | Skyfleet, frames 780–851 |
| `atlas.glb` | One stationary Atlas, 18 mesh objects after Blender import, 268,260 triangles |
| `skiff.glb` | One unloaded foreground skiff, 1 mesh object after Blender import, 99,806 triangles |

Clips run for three seconds each at 24 fps with the original stereo mix,
resized to 960 × 540. Only the excerpt audio edges fade. The `-model` images
are separate studio-light renders of the distributed GLBs. Material slots are
simplified for interchange. The boat retains vertex colours. Paint wear, cloth
motion, refraction, volumetrics, rigs and the film lighting remain in the films.

The code in `lab/` contains teaching adaptations, including an actual hull
section, the terrain filter and smaller illustrations of the surface and motion
ideas. Those illustrations are deliberately easier to inspect than the full
simulations. The comparison sources for the skiff, paddle and wardrobe were
selected for this guide. They describe related subjects and are not claims
about the original production inputs.
