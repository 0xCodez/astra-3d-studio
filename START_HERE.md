# Start here

[Studio](https://0xcodez.github.io/astra-3d-studio/) · [Team map](https://0xcodez.github.io/astra-3d-studio/map/)

**With an ordinary chat**, attach the [illustrated guide](studio/atlas/Astra-Field-Guide.pdf?raw=true) or the [text handbook](llms.txt) and send one sentence. For example, “A loaded skiff brushes a basalt wall at dawn. Show one stroke in six seconds. Test the water contact.” The attachment supplies visual decisions and tests. A text-only assistant can write a plan and code. Rendering requires an execution environment.

**With a coding agent**, open this repository, give it the same sentence and ask it to follow [AGENTS.md](AGENTS.md). The studio runs locally on macOS, Windows or Linux with Node 22.12+ on the 22 line, or Node 24+. Blender and Unreal Engine are optional.

## 1. Install

```sh
git clone https://github.com/0xCodez/astra-3d-studio.git
cd astra-3d-studio
npm ci
npm run doctor
```

`npm run doctor` reports the Node version, the Three.js package, a browser for capture and, if installed, Blender and Unreal Engine. The web examples need Node and the project dependencies. The reference sheet tool also requires FFmpeg. If capture needs a browser, run `npx playwright install chromium` or set `ASTRA_CHROME` to the path of an installed Chrome.

## 2. Look around

```sh
npm run dev
```

Open the printed local origin. Start in the [shot library](studio/atlas/README.md) or explore the five original interactive studies. Switch between **Final**, **Clay** and **Wireframe**, then use **Open in 3D** to inspect each one live. The build notes for each study are in [docs/](docs/).

You can also choose examples by subject or export a self-contained viewer.

```sh
npm run study -- "boat, water contact and a wake"
npm run study -- --id skiff,stroke --out crossing --media --pdf
npm run models
```

Open `renders/studies/crossing/Studio.pdf` for the selected lessons or `renders/studies/models.html` for the offline GLBs. The PDF command needs a browser. The free-text search runs locally. Each output needs a fresh name.

## 3. Brief your first scene

Use **New brief** on the page or run this command.

```sh
npm run brief -- "A tide clock for a harbour café with a salt-worn rim and a working winding key" --slug tide-clock
```

This creates `work/tide-clock/` from the [scene template](templates/scene/). The brief contains up to three related studies. Record observed details, hypotheses and the intended test in `REFERENCES.md`. The scene opens with a calibration gyroscope so you can confirm controls, framing and capture before you build anything. Open `/work/tide-clock/` with `npm run dev` running.

## 4. Hand it to an agent

Give your coding agent (Codex, T3 Code, Claude Code or similar) repository access and the following instruction.

> Read `AGENTS.md` and `work/tide-clock/BRIEF.md`. Open the matching studies, find real examples of the fitting and wear, and record the physics and contact checks. Replace the calibration gyroscope with the requested tide clock. Agree on dimensions, material slots and pivot names before splitting the work. Keep time-based capture and controls working. Check three passes and a narrow phone view. Record evidence in `work/tide-clock/QA.md`.

The page's **Copy brief** button writes a longer instruction for Three.js, Blender or Unreal Engine. Use **Save TXT** for the brief, selected tests, public references and example links. Choose **Print / PDF** and save as PDF in your browser to attach the actual frames. The brief stays local.

For team work, use [research handoffs](studio/research.md) before the build. Astra owns all visible models. Split by file as described in [docs/brief.md](docs/brief.md), then use [independent checks](studio/review.md). The tools prepare files and instructions. Model access and delegation depend on your host.

## 5. Render and review

```sh
npm run render -- work/tide-clock --out ../tide-clock-proof
```

Each capture writes final, clay and wire passes at the same time code into a new folder. Open the frames and compare them with the brief, since a clean log proves nothing about the picture. Fill in `QA.md`, keeping what you measured apart from what you judged by eye. Options for size, time and view are in [docs/capture.md](docs/capture.md).

## Using Blender

Install a desktop build of Blender 4.5 LTS or newer with Cycles. Everything runs headless with Blender's bundled Python, and no add-ons are needed. Start with the quick proof in [docs/blender.md](docs/blender.md).

## Using Unreal Engine

These commands plan an Unreal map without opening the editor.

```sh
python3 -B adapters/unreal/bridge.py plan --full
python3 -B adapters/unreal/bridge.py discover
```

Then follow [docs/unreal.md](docs/unreal.md) to create a fresh content-only project and build the brass gallery from an editor script.

## Rules the studio follows

- Build geometry, procedural materials, light, motion and sound in code. Do not use generated images or downloaded art.
- Keep scenes deterministic so one time value always gives the same frame.
- Check three passes, a phone-size view and the hardest camera angle before calling a scene done.
- Run `npm test` and `npm run check` before you publish.
