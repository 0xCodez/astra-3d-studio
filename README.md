# [![Astra 3D Studio](.github/astra-3d-studio.jpg)](https://0xcodez.github.io/astra-3d-studio/)

An agent-ready 3D workshop. Brief a scene in one sentence, study light, materials and physics, then build and render it in **Three.js**, **Blender** or **Unreal Engine**. Everything in this repository is made from code: geometry, procedural materials, light, motion and sound. There are no generated images and no downloaded art.

![Meridian field lens with a brass aperture scale, dark leather grip and blue reflections in the glass](gallery/blender/meridian.jpg)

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

## Repository layout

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

## Checks

```sh
npm test              # unit tests for brief, capture and repository checks
npm run check         # required files, gallery images, GLBs, links, no local paths or secrets
npm run test:browser  # headless smoke test of the page and studies
npm run build         # static site in dist/
```
