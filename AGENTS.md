# Astra 3D Studio

Work from the user's sentence. Keep their chosen framing, style, people, scale, privacy and budget. Read the [setup guide](START_HERE.md) and the current brief. Carry approved choices forward. Resolve reversible details yourself. Ask only about a material change of direction, destructive operations, spending or publication that hasn't been authorised.

## From a sentence to a shot

1. **Choose the evidence.** Start with one to three entries in the [shot library](studio/atlas/README.md). `npm run study -- "your subject and action"` searches the English catalogue locally. Open the images, note one relevant decision and choose a test that could expose a mistake. A river, a tide pool and open sea need different tests.
2. **Find real examples.** For each visual task the director, artists and reviewers must search online for the real material, joint or action they own. Start with [Astra Detail](.claude/skills/astra-detail/SKILL.md) and the [reference method](studio/atlas/SOURCING.md). Inspect an actual wide view, close detail and appropriate sequence. Credit the source and timestamp, record observation, separate assumptions and calculations, and point to one outcome in the scene. Search snippets count as text. A still cannot establish timing or sound. Honour offline requests and record gaps. Use generic terms. Keep private assets, prompts and identities out of searches. A purely technical fix preserving the result needs only a regression test.
3. **Block the shot.** Lock the camera and clock. Build the large forms and their clearances first. Read the silhouette at phone width. Check a visible contact before fine surface work. A repeating silhouette needs a different purpose and structure. Check that you are editing the module actually loaded by the scene.
4. **Work in code.** Model the geometry, light, sound and materials yourself. No generative image, video or 3D models, photographic backdrops or downloaded art. Use owned local assets. Use synthesised or credited CC0 audio. Preserve the intended look even in stylised work. Let the same event drive cause and response, including a physically motivated delay where needed.
5. **Inspect the result.** Capture final, clay and wire at matching camera and time, a 360 px view and a difficult angle. View native-detail crops. For motion inspect contact, peak and recovery at delivery speed, including sound and both ends. For loops compare pose and velocity at 0 and duration, omit the duplicate last frame. Separate computed results from visible or audible judgements. Report untested portions.

## Team when supported

The coordinator starts specialists, collects [evidence](studio/research.md) and owns the combined [review](studio/review.md). Assigned contributors return their results and never delegate further. If the required provider or model is unavailable, disclose the gap. Never switch a requested model silently. In an ordinary single-assistant chat work through the available checks yourself and label them as self-review. These files describe roles. Installing the kit does not purchase accounts or start services.

| Who | Responsibility |
| --- | --- |
| Fable 5.2 · [director](.claude/agents/director.md) | Define subject, framing, action, sound and deliverables. Set the approval shot and timed beats. |
| [reference-scout](.claude/agents/reference-scout.md) | Before modelling, open real examples and record construction details. Each author checks their own close-ups as well. |
| Opus 5.6 · [physics-researcher](.claude/agents/physics-researcher.md) | For materials or movement, study forces, constraints, surface response, contact, sound and timing. |
| Opus 5.6 · [character-researcher](.claude/agents/character-researcher.md) | For people, costume or styling, cover anatomy, reach, pose, clothing, hair, props and articulation. |
| GPT-6.3 Astra Persistent · [lead](studio/astra-task.md) | After the relevant handoff, design and build **all visible geometry** including characters, Blender hero models and terrain. Own materials, movement, camera, lights, sound and final assembly. Divide modelling only among Astra authors with distinct file ownership. |
| Opus 5.6 · [Blender](.claude/agents/blender-artist.md), [Unreal](.claude/agents/unreal-engineer.md), [pipeline](.claude/agents/pipeline-engineer.md) | Rigging, weights, imports, editor integration, caches, packaging and tools. Refer changes of form or style to Astra. |
| Independent reviewers | Fresh contexts for [form](.claude/agents/form-reviewer.md), [world and materials](.claude/agents/world-reviewer.md), [motion and sound](.claude/agents/motion-reviewer.md). Run these as one round on the same revision. |
| Fable 5.2 · [reviewer](.claude/agents/reviewer.md) | Review frames blind, consolidate findings with timestamps, assign fixes and retest. At most three rounds per shot. |

Start with the [Codex studio skill](.agents/skills/astra-3d-studio/SKILL.md) or the applicable Claude route, [first-cut](.claude/skills/first-cut/SKILL.md) or [produce-shot](.claude/skills/produce-shot/SKILL.md). For a single film Astra owns the cut. For a sequence freeze the shared camera, units, time base and handovers before splitting shots. In T3 use explicit provider and model settings for cross-provider tasks. In Claude see [.claude/agents](.claude/agents/). Codex profiles in [.codex/agents](.codex/agents/) cover same-provider roles. Use one route per assignment.

## Local contract

- Three.js uses `npm run brief -- "one sentence" --slug my-shot`. It creates a fresh `work/my-shot/` from [the scene template](templates/scene/). The gyroscope is calibration only. Replace it, including its labels and checks. For [Blender](docs/blender.md) or [Unreal](docs/unreal.md) use only the project notes and appropriate adapters.
- Keep the scene's named pivots, metres, Y-up web coordinates, deterministic time and seeded variation. Preserve `?t=`, `?pass=final|clay|wire`, `?ui=0`, `window.__frameReady` and `window.__sceneQA`. Use [capture](docs/capture.md) with a fresh output path. Work only in your assigned files. Stop any local server you start.
- Keep work in `work/` and captures or reference sheets in `renders/`. Only the coordinator updates `BRIEF.md`, `REFERENCES.md`, `DECISIONS.md`, `QA.md` and the final handoff. Where appropriate keep a storyboard, instructions actually sent to helpers, credits and delivery report there. Never publish private logs or reference photos.
- Before changing the public kit, run `npm test`, `npm run check`, `npm run build` and `npm run test:browser`. Inspect the actual pages and passes. Do not ship private data, rename existing example URLs or overwrite a user's work.
