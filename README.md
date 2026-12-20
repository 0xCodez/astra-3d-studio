# [![Astra 3D Studio](.github/astra-3d-studio.jpg)](https://0xcodez.github.io/astra-3d-studio/)

An agent-ready 3D workshop. Brief a scene in one sentence, study light, materials and physics, then build and render it in **Three.js**, **Blender** or **Unreal Engine**. All five studies build geometry, materials, light, motion and sound in code. They use no generated images or downloaded art.

[![Astra 3D Studio workflow. Fable 5.2 directs and reviews, GPT-6.3 Astra leads production, and Opus 5.5 supports specialist tasks across Three.js, Blender and Unreal Engine.](.github/studio-workflow.svg)](#architecture)

[Quick start](#quick-start) · [Five studies](#five-studies) · [Architecture](#architecture) · [The 50-Tool Stack](#the-50-tool-stack)

## Five studies

Each study runs locally and documents how it was built, what to change and how to check it.

| Study | Discipline | Engine | Open | Notes |
| --- | --- | --- | --- | --- |
| Meridian No. 7 · field lens | Optics and materials | Blender Cycles → GLB | [examples/inspection](examples/inspection/) | [docs/blender.md](docs/blender.md) · [docs/inspection.md](docs/inspection.md) |
| Vesper · opal lamp | Light | Three.js | [examples/light](examples/light/) | [docs/light.md](docs/light.md) |
| Valley Station bell | Physics and sound | Three.js + Web Audio | [examples/physics](examples/physics/) | [docs/physics.md](docs/physics.md) |
| Meridian · silk standards | Cloth and motion | Three.js | [examples/flags](examples/flags/) | [docs/flags.md](docs/flags.md) |
| Brass gallery | Scene assembly | Unreal Engine 5 → GLB | [examples/inspection](examples/inspection/) (`?model=hall`) | [docs/unreal.md](docs/unreal.md) |

Every study ships with three passes (final, clay and wireframe) so you can judge the shape separately from the surface.

| Final | Clay | Wireframe |
| --- | --- | --- |
| ![Vesper at dusk on honed charcoal stone](gallery/light/hero.jpg) | ![Untextured lamp with clearly modelled ribs and foot](gallery/light/clay.jpg) | ![Hidden-line view with visible profiles and a 50 mm ground grid](gallery/light/wire.jpg) |

## Quick start

Requires Node.js 22.12+ or 24+.

```sh
npm ci
npm run doctor        # which tools are available locally
npm run dev           # open the printed local origin
```

The landing page is `index.html`. The studies are under `/examples/<name>/`.

### Turn an idea into a scene

```sh
npm run brief -- "A brass tide dial with a blue enamel face and a turning moon" --slug tide-dial
npm run dev           # open /work/tide-dial/
npm run render -- work/tide-dial --out ../tide-dial-proof
```

`npm run brief` copies the [scene template](templates/scene/) into `work/<slug>/` with a calibration gyroscope, the original request and a review checklist. It runs no language model. Give the generated `BRIEF.md` to a coding agent (Codex, T3 Code, Claude Code or similar) or build the subject yourself. See [docs/brief.md](docs/brief.md) for how to split the work between agents and [START_HERE.md](START_HERE.md) for a full setup guide.

## Engines

- **Three.js:** every scene is deterministic. `?t=<seconds>` gives the same frame every time, `?pass=final|clay|wire` switches the pass, and `window.__frameReady` signals capture. See [docs/capture.md](docs/capture.md).
- **Blender:** headless `bpy` scripts in [adapters/blender](adapters/blender/) build the studies, procedural finishes and turntables, then export GLB. See [docs/blender.md](docs/blender.md).
- **Unreal Engine 5:** a Python bridge in [adapters/unreal](adapters/unreal/) plans the map without the editor, then builds it in a fresh content-only project through an editor commandlet. See [docs/unreal.md](docs/unreal.md).

## Field notes: Highwater

[docs/highwater.md](docs/highwater.md) walks through six moving objects in [Highwater](https://highwater-jade.vercel.app/), a browser game built with the same methods. Each stop has a view, a change to try and a way to catch a mistake.

## Architecture

[Open the interactive architecture map](https://0xcodez.github.io/astra-3d-studio/map/) · [Open the studio diagram](.github/studio-workflow.svg) · [Walk through a brief](docs/brief.md)

You set the goal and approve the result. The local CLI creates the scene files and review checklist. Choose which agents to involve and share the brief with them.

| Model | Role | Handoff |
| --- | --- | --- |
| **Astra 6.3** | Production lead | Builds the scene, directs the camera, lights and animates the shot, then mixes sound and exports the result. |
| **Fable 5.2** | Direction and review | Turns the brief into a timed shot list. Reviews frames and sends timecoded notes back to Astra. |
| **Opus 5.5** | Specialist support | Takes on a Blender rig, Unreal sequence or pipeline task and returns the asset or code for integration. |

<details>
<summary>Repository layout</summary>

```
index.html, studio/   landing page
examples/             four interactive studies (inspection, light, physics, flags)
templates/scene/      starting point for `npm run brief`
adapters/blender/     Blender scripts: studies, finishes, turntables, GLB export
adapters/unreal/      Unreal Engine bridge, interchange and gallery scripts
gallery/              rendered stills used by the page and the docs (final, clay, wire)
docs/                 build notes for every study
tools/                CLI: doctor, brief, render, checks
tests/                Node test suite
```

</details>

## The 50-Tool Stack

These 50 repositories cover the tools used in Astra 3D Studio, optional extensions and research references. The interactive studies run on Three.js, with Playwright for frame checks. [Blender](docs/blender.md) and [Unreal Engine](docs/unreal.md) run separately.

To try the workflow, open the [Meridian lens](https://0xcodez.github.io/astra-3d-studio/examples/inspection/?model=lens), pick the aperture ring and compare the final, clay and wireframe passes. The [inspection guide](docs/inspection.md) explains what to look for.

### Motion Graphics & Code Video (5)

1. [HyperFrames](https://github.com/heygen-com/hyperframes) — Render HTML title cards and animated overlays to MP4 *([Apache-2.0](https://github.com/heygen-com/hyperframes/blob/main/LICENSE))*
2. [Remotion](https://github.com/remotion-dev/remotion) — Time React titles and transitions to exact video frames *([Remotion License](https://github.com/remotion-dev/remotion/blob/main/LICENSE.md))*
3. [Manim](https://github.com/ManimCommunity/manim) — Animate diagrams of camera paths and physical forces *([MIT](https://github.com/ManimCommunity/manim/blob/main/LICENSE))*
4. [Motion Canvas](https://github.com/motion-canvas/motion-canvas) — Synchronize TypeScript animation with narration *([MIT](https://github.com/motion-canvas/motion-canvas/blob/main/LICENSE))*
5. [MoviePy](https://github.com/Zulko/moviepy) — Assemble image sequences, cuts and audio in Python *([MIT](https://github.com/Zulko/moviepy/blob/master/LICENCE.txt))*

### 3D Modeling, CAD & Shaders (8)

6. [Three.js](https://github.com/mrdoob/three.js) — Build interactive scenes with reproducible camera and lighting passes *([MIT](https://github.com/mrdoob/three.js/blob/dev/LICENSE))*
7. [Blender](https://github.com/blender/blender) — Model, rig and render assets with Python and Cycles *([GNU GPL](https://github.com/blender/blender/blob/main/COPYING))*
8. [MCP for Blender](https://github.com/ahujasid/mcp-for-blender) — Connect an agent to a running Blender session *([GPL-3.0+ from v2.4](https://github.com/ahujasid/mcp-for-blender/blob/main/LICENSE))*
9. [FreeCAD](https://github.com/FreeCAD/FreeCAD) — Design dimensioned parts for mechanical props *([LGPL-2.1](https://github.com/FreeCAD/FreeCAD/blob/main/LICENSE))*
10. [OpenSCAD](https://github.com/openscad/openscad) — Construct solid geometry from scripts *([GPL-2.0 with CGAL exception](https://github.com/openscad/openscad/blob/master/COPYING))*
11. [CadQuery](https://github.com/CadQuery/cadquery) — Generate families of precision parts in Python *([Apache-2.0](https://github.com/CadQuery/cadquery/blob/master/LICENSE))*
12. [Manifold](https://github.com/elalish/manifold) — Cut and join solid meshes with Boolean operations *([Apache-2.0](https://github.com/elalish/manifold/blob/master/LICENSE))*
13. [LYGIA](https://github.com/patriciogonzalezvivo/lygia) — Reuse shader functions for noise, color and lighting *([Prosperity 3.0](https://github.com/patriciogonzalezvivo/lygia/blob/main/LICENSE.md), commercial limits)*

### Meshes, glTF & Textures (9)

14. [Open3D](https://github.com/isl-org/Open3D) — Process point clouds and reconstruct surfaces *([MIT](https://github.com/isl-org/Open3D/blob/main/LICENSE))*
15. [MeshLab](https://github.com/cnr-isti-vclab/meshlab) — Inspect scan artifacts and repair triangle meshes *([GPL-3.0](https://github.com/cnr-isti-vclab/meshlab/blob/main/LICENSE.txt))*
16. [trimesh](https://github.com/mikedh/trimesh) — Check mesh bounds, volume and watertightness in Python *([MIT](https://github.com/mikedh/trimesh/blob/main/LICENSE.md))*
17. [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) — Catch invalid buffers, accessors and animation data before delivery *([Apache-2.0](https://github.com/KhronosGroup/glTF-Validator/blob/main/LICENSE))*
18. [glTF Transform](https://github.com/donmccurdy/glTF-Transform) — Prune unused data and optimize GLB exports *([MIT](https://github.com/donmccurdy/glTF-Transform/blob/main/LICENSE.md))*
19. [meshoptimizer](https://github.com/zeux/meshoptimizer) — Simplify meshes and improve vertex cache reuse *([MIT](https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md))*
20. [Draco](https://github.com/google/draco) — Compress geometry for delivery over the web *([Apache-2.0](https://github.com/google/draco/blob/main/LICENSE))*
21. [KTX-Software](https://github.com/KhronosGroup/KTX-Software) — Encode texture mipmaps as KTX2 for GPU delivery *([Apache-2.0 core](https://github.com/KhronosGroup/KTX-Software/blob/main/LICENSE.md))*
22. [model-viewer](https://github.com/google/model-viewer) — Review a glTF asset in a browser or in AR *([Apache-2.0](https://github.com/google/model-viewer/blob/master/LICENSE))*

### Rendering, Color & Frame Checks (5)

23. [MaterialX](https://github.com/AcademySoftwareFoundation/MaterialX) — Describe materials as portable shader graphs *([Apache-2.0](https://github.com/AcademySoftwareFoundation/MaterialX/blob/main/LICENSE))*
24. [OpenColorIO](https://github.com/AcademySoftwareFoundation/OpenColorIO) — Keep color transforms consistent between render and edit *([BSD-3-Clause](https://github.com/AcademySoftwareFoundation/OpenColorIO/blob/main/LICENSE))*
25. [OpenImageIO](https://github.com/AcademySoftwareFoundation/OpenImageIO) — Inspect EXR channels and convert image sequences *([Apache-2.0](https://github.com/AcademySoftwareFoundation/OpenImageIO/blob/main/LICENSE.md))*
26. [Open Image Denoise](https://github.com/RenderKit/oidn) — Reduce noise in path-traced frames *([Apache-2.0](https://github.com/RenderKit/oidn/blob/master/LICENSE.txt))*
27. [Playwright](https://github.com/microsoft/playwright) — Capture fixed-time browser frames and test interactive scenes *([Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE))*

### AI Video, Reconstruction & Gaussian Splatting (12)

These projects are listed for research. Astra’s studies build their geometry and textures in code.

28. [ComfyUI](https://github.com/Comfy-Org/ComfyUI) — Inspect node-based image and video workflows *([GPL-3.0](https://github.com/Comfy-Org/ComfyUI/blob/master/LICENSE))*
29. [Wan2.2](https://github.com/Wan-Video/Wan2.2) — Study text- and image-conditioned video generation *([Apache-2.0](https://github.com/Wan-Video/Wan2.2/blob/main/LICENSE.txt))*
30. [rembg](https://github.com/danielgatis/rembg) — Extract foreground masks from images *([MIT](https://github.com/danielgatis/rembg/blob/main/LICENSE.txt))*
31. [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2) — Study shape generation and texture synthesis *([Tencent Community License](https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/LICENSE), territory limits)*
32. [TRELLIS](https://github.com/microsoft/TRELLIS) — Explore 3D assets represented as meshes or splats *([MIT core](https://github.com/microsoft/TRELLIS/blob/main/LICENSE))*
33. [TripoSR](https://github.com/VAST-AI-Research/TripoSR) — Reconstruct a mesh from a single image *([MIT](https://github.com/VAST-AI-Research/TripoSR/blob/main/LICENSE))*
34. [InstantMesh](https://github.com/TencentARC/InstantMesh) — Estimate a mesh from synthesized views of an object *([Apache-2.0](https://github.com/TencentARC/InstantMesh/blob/main/LICENSE))*
35. [LivePortrait](https://github.com/KlingAIResearch/LivePortrait) — Transfer facial motion to a portrait *([MIT code](https://github.com/KlingAIResearch/LivePortrait/blob/main/LICENSE), separate model terms)*
36. [Nerfstudio](https://github.com/nerfstudio-project/nerfstudio) — Train and compare neural scene representations *([Apache-2.0](https://github.com/nerfstudio-project/nerfstudio/blob/main/LICENSE))*
37. [Gaussian Splatting](https://github.com/graphdeco-inria/gaussian-splatting) — Study the original 3D Gaussian splatting implementation *([Inria/MPII](https://github.com/graphdeco-inria/gaussian-splatting/blob/main/LICENSE.md), research only)*
38. [gsplat](https://github.com/nerfstudio-project/gsplat) — Rasterize Gaussian splats with CUDA *([Apache-2.0](https://github.com/nerfstudio-project/gsplat/blob/main/LICENSE))*
39. [SuperSplat](https://github.com/playcanvas/supersplat) — Crop, align and inspect splats in the browser *([MIT](https://github.com/playcanvas/supersplat/blob/main/LICENSE))*

### Editing, Export & Captions (6)

40. [yt-dlp](https://github.com/yt-dlp/yt-dlp) — Retrieve authorized source footage and subtitles *([Unlicense](https://github.com/yt-dlp/yt-dlp/blob/master/LICENSE))*
41. [OpenCut](https://github.com/OpenCut-app/OpenCut) — Arrange clips and titles on a browser timeline *([MIT](https://github.com/OpenCut-app/OpenCut/blob/main/LICENSE))*
42. [FFmpeg](https://github.com/FFmpeg/FFmpeg) — Encode a master, mix audio and inspect streams with ffprobe *([LGPL-2.1+ or GPL](https://github.com/FFmpeg/FFmpeg/blob/master/LICENSE.md), build-dependent)*
43. [LosslessCut](https://github.com/mifi/lossless-cut) — Trim takes at keyframes without re-encoding *([GPL-2.0](https://github.com/mifi/lossless-cut/blob/master/LICENSE))*
44. [whisper.cpp](https://github.com/ggml-org/whisper.cpp) — Transcribe local speech into timed captions *([MIT](https://github.com/ggml-org/whisper.cpp/blob/master/LICENSE))*
45. [libass](https://github.com/libass/libass) — Render styled ASS and SSA subtitles *([ISC](https://github.com/libass/libass/blob/master/COPYING))*

### Voice, Music & Sound Design (5)

46. [Tone.js](https://github.com/Tonejs/Tone.js) — Schedule browser synthesizers and sound cues on a beat grid *([MIT](https://github.com/Tonejs/Tone.js/blob/dev/LICENSE.md))*
47. [Fish Speech](https://github.com/fishaudio/fish-speech) — Synthesize speech from text and reference audio *([Fish Audio Community License](https://github.com/fishaudio/fish-speech/blob/main/LICENSE), commercial limits)*
48. [Chatterbox](https://github.com/resemble-ai/chatterbox) — Prototype expressive voice tracks from scripts *([MIT](https://github.com/resemble-ai/chatterbox/blob/master/LICENSE))*
49. [AudioCraft](https://github.com/facebookresearch/audiocraft) — Explore music and sound generation *([MIT code](https://github.com/facebookresearch/audiocraft/blob/main/LICENSE), [CC BY-NC 4.0 weights](https://github.com/facebookresearch/audiocraft/blob/main/LICENSE_weights))*
50. [Demucs](https://github.com/facebookresearch/demucs) — Separate a mix into vocals, drums, bass and other stems *([MIT](https://github.com/facebookresearch/demucs/blob/main/LICENSE), archived)*

### License & Commercial Use

Each license link points to the upstream project. Before shipping a build, check the exact version, enabled codecs and model weights. In particular, [LYGIA](https://github.com/patriciogonzalezvivo/lygia/blob/main/LICENSE.md) limits its commercial trial to 30 days, [Hunyuan3D-2](https://github.com/Tencent-Hunyuan/Hunyuan3D-2/blob/main/LICENSE) excludes the EU, UK and South Korea, and [LivePortrait](https://github.com/KlingAIResearch/LivePortrait/blob/main/LICENSE) flags the separate research terms for InsightFace models.

## Checks

```sh
npm test              # unit tests for brief, capture and repository checks
npm run check         # required files, gallery images, GLBs, links, no local paths or secrets
npm run test:browser  # headless smoke test of the page and studies
npm run build         # static site in dist/
```
