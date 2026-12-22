# [![Astra 3D Studio](.github/astra-3d-studio.jpg)](https://0xcodez.github.io/astra-3d-studio/)

[**Open the studio**](https://0xcodez.github.io/astra-3d-studio/) · [Shot library](https://0xcodez.github.io/astra-3d-studio/atlas/) · [Interactive team map](https://0xcodez.github.io/astra-3d-studio/map/) · [Quick start](START_HERE.md) · [Download ZIP](https://codeload.github.com/0xCodez/astra-3d-studio/zip/refs/heads/main)

**Describe one scene.** Astra 3D Studio helps a coding agent choose useful examples, study the real materials, build the geometry and check the result. Work in **Three.js**, **Blender** or **Unreal Engine**. The library contains 15 visual studies from three films, 34 images, three short clips with sound and two models you can turn in your browser.

> A loaded wooden skiff passes a wet basalt wall at dawn. Show one paddle stroke in six seconds. Check the grip, the loaded waterline and where the wake begins.

| Your setup | Start here |
| --- | --- |
| Chat that can see images | Attach the [20-page illustrated field guide](https://0xcodez.github.io/astra-3d-studio/studio/atlas/Astra-Field-Guide.pdf) with your sentence. |
| Text-only chat | Attach [llms.txt](llms.txt). All 15 studies include a construction decision, a real-world reference and a test. |
| Coding agent | Open the [repository](START_HERE.md), read [AGENTS.md](AGENTS.md), then send the sentence. **New brief** on the [home page](https://0xcodez.github.io/astra-3d-studio/) prepares instructions for the selected engine. **Print / PDF** includes the matching frames. |
| Hands-on | [Start locally](#quick-start) · [Five interactive demos](#five-studies) · [Architecture](#architecture) · [The 50-Tool Stack](#the-50-tool-stack) |

## From first take to film

| SLOP · early Atlas | WOW · selected Atlas |
| --- | --- |
| [![A bubble canopy above a smooth tube, surrounded by near copies](studio/atlas/frames/atlas-early.jpg)](https://0xcodez.github.io/astra-3d-studio/studio/atlas/compare.html) | [![A recessed bridge, angular bow and open spans between the hull and tool pods](studio/atlas/frames/atlas.jpg)](https://0xcodez.github.io/astra-3d-studio/examples/inspection/?model=atlas) |
| The dome could sit anywhere on the tube. Remove the paint and it is difficult to tell what the craft does. | The windshield follows the deck. Daylight shows between the tool pods and the shoulders. Each escort has a different job. |

Try it in [3D](https://0xcodez.github.io/astra-3d-studio/examples/inspection/?model=atlas). Switch to **Clay**, turn the hull and shrink the silhouette to 180 pixels. Can you still identify the bow, waist and outboard pods? [Compare seven versions side by side](https://0xcodez.github.io/astra-3d-studio/studio/atlas/compare.html).

Opus 5.5 built the early Atlas. Opus 5.6 implemented the revised geometry under GPT-6.3 Astra’s direction. Astra assembled the final shot. The camera, terrain and lighting changed too. The labels record a choice of design for this film. [Production notes and credits](studio/atlas/CREDITS.md) explain the scope of each export.

## What to study

| [Water and spray](https://0xcodez.github.io/astra-3d-studio/atlas/?study=surf) | [A field in the wind](https://0xcodez.github.io/astra-3d-studio/atlas/?study=field) | [Snow and rock](https://0xcodez.github.io/astra-3d-studio/atlas/?study=ice) |
| --- | --- | --- |
| ![A wave reaches the basalt](studio/atlas/frames/petrel.jpg) | ![Solace hovering over a field](studio/atlas/frames/solace.jpg) | ![Kestrel over a glacier](studio/atlas/frames/kestrel.jpg) |
| Track one rock through the impact. Foam stays behind. | Watch one root and a moving patch of light. | Check where a slope catches snow and where bare rock breaks through. |
| [A skiff under load](https://0xcodez.github.io/astra-3d-studio/examples/inspection/?model=skiff) | [Canyon relief](https://0xcodez.github.io/astra-3d-studio/atlas/?study=canyon) | [Costume and terrain](https://0xcodez.github.io/astra-3d-studio/atlas/?study=wardrobe) |
| ![Planks and ropes on the river skiff](studio/atlas/frames/skiff.jpg) | ![Meridian above the canyon floor](studio/atlas/frames/meridian.jpg) | ![Winter clothing on the traveller](studio/atlas/frames/winter.jpg) |
| Read the sheer, seats and load path. | Find the gully that cuts across the beds. | Locate the shoulder under the pack. |

Explore [all studies](studio/atlas/README.md) from Skyfleet, Jade Passage and Twenty Worlds. Follow [a real reference into the material](studio/atlas/SOURCING.md), try the [Python experiments](studio/atlas/lab/README.md) or read the [structured catalogue](studio/atlas/index.json). The GLBs are static teaching exports with simplified shaders. Private reference images and full film projects stay outside the kit.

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

Use Node 22.12 or later in the 22 series, or Node 24+. For a fresh copy run the following commands.

```sh
git clone https://github.com/0xCodez/astra-3d-studio.git
cd astra-3d-studio
npm ci
npm run doctor        # which tools are available locally
npm run dev           # open the printed local origin
```

The studio opens at the printed local address. Visit `/atlas/` and `/map/`. The search runs in your browser and matches English keywords. The shell tools work from the project root.

```sh
npm run study -- "water, fields, mountains"
npm run study -- --id skiff,stroke --out crossing --media --pdf
npm run models
```

The second command prepares a focused attachment, `renders/studies/crossing/Studio.pdf`, plus selected material, images and code. Use `npm run models` to package **all four GLBs** and the viewer for offline use at `renders/studies/models.html`. Choose fresh names for subsequent exports. [Browser setup](START_HERE.md) covers Chromium and local capture.

### Turn an idea into a scene

```sh
npm run brief -- "A brass tide dial with a blue enamel face and a turning moon" --slug tide-dial
# With the local site running, open /work/tide-dial/ and implement the brief.
npm run render -- work/tide-dial --out ../tide-dial-proof
```

`npm run brief` copies the [scene template](templates/scene/) into `work/<slug>/` with a calibration gyroscope, your request, matching studies, evidence templates and a review checklist. It runs no language model. Give the generated `BRIEF.md` to a coding agent (Codex, T3 Code, Claude Code or similar) or build the subject yourself. See [docs/brief.md](docs/brief.md) for how to split the work between agents and [START_HERE.md](START_HERE.md) for a full setup guide.

## Engines

- **Three.js:** every scene is deterministic. `?t=<seconds>` gives the same frame every time, `?pass=final|clay|wire` switches the pass, and `window.__frameReady` signals capture. See [docs/capture.md](docs/capture.md).
- **Blender:** headless `bpy` scripts in [adapters/blender](adapters/blender/) build the studies, procedural finishes and turntables, then export GLB. See [docs/blender.md](docs/blender.md).
- **Unreal Engine 5:** a Python bridge in [adapters/unreal](adapters/unreal/) plans the map without the editor, then builds it in a fresh content-only project through an editor commandlet. See [docs/unreal.md](docs/unreal.md).

## Field notes: Highwater

[docs/highwater.md](docs/highwater.md) walks through six moving objects in [Highwater](https://highwater-jade.vercel.app/), a browser game built with the same methods. Each stop has a view, a change to try and a way to catch a mistake.

## Architecture

[Open the interactive architecture map](https://0xcodez.github.io/astra-3d-studio/map/) · [Open the studio diagram](.github/studio-workflow.svg) · [Walk through a brief](docs/brief.md)

[![Studio workflow with Astra modelling, Opus researching and Fable directing and reviewing](.github/studio-workflow.svg)](https://0xcodez.github.io/astra-3d-studio/map/)

The [agent instructions](AGENTS.md) define who owns each decision. The local tools prepare files and examples. A host with access to the named models handles delegation. A solo assistant should disclose unavailable roles and label self-review.

| When | Owner | Evidence handed on |
| --- | --- | --- |
| Brief and research | Fable 5.2, [reference scout](.claude/agents/reference-scout.md), artists and reviewers | Inspect real photos and motion online. Record the URL, exact detail, time, limits and a concrete test. Honour network and privacy constraints. |
| Before motion or material work | Opus 5.6 · [physics](.claude/agents/physics-researcher.md) | Forces, contacts, delays, environmental response, highlight behaviour and sound. |
| Before character work | Opus 5.6 · [character and costume](.claude/agents/character-researcher.md) | Pose, reach, clothing construction, style, prop grip and silhouette in the intended camera. |
| Construction | **GPT-6.3 Astra Persistent** · [lead modeller](studio/astra-task.md) | Designs and builds **all visible models** including complex Blender geometry. Owns materials, animation, lighting, sound, assembly and export. |
| Technical support | Opus 5.6 | Rigs, weights, caches, conversions, editor integration and tools. |
| One revision | Independent [form](.claude/agents/form-reviewer.md), [world](.claude/agents/world-reviewer.md) and [motion](.claude/agents/motion-reviewer.md) reviewers | Specific observations by shot, frame and location, plus a repeatable test. |
| Final review | Fable 5.2 | Look at the frames blind, then consolidate evidence and return a verdict. Retest the major fixes. |

[Research handoff](studio/research.md) · [Review workflow](studio/review.md) · [Claude roles](.claude/agents/) · [Codex roles](.codex/agents/) · [Portable scene rules](AGENTS.md)

<details>
<summary>Repository layout</summary>

```
AGENTS.md, CLAUDE.md  workflow and research handoff
index.html, studio/   studio and local brief builder
atlas/                interactive film library
studio/atlas/         frames, clips, GLBs, study notes and Python experiments
public/map/           architecture and role prompts
examples/             four interactive studies (inspection, light, physics, flags)
templates/scene/      starting point for `npm run brief`
adapters/blender/     Blender scripts: studies, finishes, turntables, GLB export
adapters/unreal/      Unreal Engine bridge, interchange and gallery scripts
gallery/              rendered stills used by the page and the docs (final, clay, wire)
docs/                 build notes for every study
tools/                doctor, brief, study, observe, models, render and checks
tests/                Node test suite
```

</details>

## The 50-Tool Stack

This is a reference directory. The studio builds its visual work in code and follows [AGENTS.md](AGENTS.md). These external projects are optional and separate from the installation.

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
npm run build         # static site in dist/
npm run test:browser  # headless smoke test of the production site
```
