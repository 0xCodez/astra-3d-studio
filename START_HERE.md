# Start here

This guide takes you from a fresh clone to your first scene. It works on macOS, Windows and Linux. You need Node.js. Blender and Unreal Engine are optional.

## 1. Install

```sh
git clone https://github.com/0xCodez/astra-3d-studio.git
cd astra-3d-studio
npm ci
npm run doctor
```

`npm run doctor` lists what it found: Node, the Three.js package, a browser for capture and, if installed, Blender and Unreal Engine. Only Node and the project dependencies are required. If capture needs a browser, run `npx playwright install chromium` or set `ASTRA_CHROME` to the path of an installed Chrome.

## 2. Look around

```sh
npm run dev
```

Open the printed local origin. The landing page shows five studies. Switch between **Final**, **Clay** and **Wireframe**, then use **Open in 3D** to inspect each one live. The build notes for each study are in [docs/](docs/).

## 3. Brief your first scene

Use **New brief** on the page, or the CLI:

```sh
npm run brief -- "A tide clock for a harbour café with a salt-worn rim and a working winding key" --slug tide-clock
```

This creates `work/tide-clock/` from the [scene template](templates/scene/). The scene opens with a calibration gyroscope so you can confirm controls, framing and capture before you build anything. Open `/work/tide-clock/` with `npm run dev` running.

## 4. Hand it to an agent

Give your coding agent (Codex, T3 Code, Claude Code or similar) repository access and an instruction like this:

> Read `work/tide-clock/BRIEF.md`. Replace the calibration gyroscope with the requested tide clock. Agree on dimensions, material slots and pivot names before splitting the work. Keep time-based capture and controls working. Check three passes and a narrow phone view. Record evidence in `work/tide-clock/QA.md`.

The page's **Copy brief** button writes a longer instruction for Three.js, Blender or Unreal Engine. The page sends nothing anywhere.

For parallel work, split by file as described in [docs/brief.md](docs/brief.md): one owner each for geometry, materials, light, motion and review, with the lead integrating.

## 5. Render and review

```sh
npm run render -- work/tide-clock --out ../tide-clock-proof
```

Each capture writes final, clay and wire passes at the same time code into a new folder. Open the frames and compare them with the brief, since a clean log proves nothing about the picture. Fill in `QA.md`, keeping what you measured apart from what you judged by eye. Options for size, time and view are in [docs/capture.md](docs/capture.md).

## Using Blender

Install a desktop build of Blender 4.5 LTS or newer with Cycles. Everything runs headless with Blender's bundled Python, and no add-ons are needed. Start with the quick proof in [docs/blender.md](docs/blender.md).

## Using Unreal Engine

You can plan an Unreal map without the editor:

```sh
python3 -B adapters/unreal/bridge.py plan --full
python3 -B adapters/unreal/bridge.py discover
```

Then follow [docs/unreal.md](docs/unreal.md) to create a fresh content-only project and build the brass gallery from an editor script.

## Rules the studio follows

- Build in code: geometry, procedural materials, light, motion and sound. Do not use generated images or downloaded art.
- Keep scenes deterministic: one time value always gives the same frame.
- Check three passes, a phone-size view and the hardest camera angle before calling a scene done.
- Run `npm test` and `npm run check` before you publish.
