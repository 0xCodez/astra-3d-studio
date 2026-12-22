# From research to the scene

The coordinator collects evidence during the brief and animatic, then hands it to the artist before that part of the scene is built. The lead owns the geometry, shaders, motion, staging and final assembly. The [source log](../templates/scene/REFERENCES.md) records the reasoning behind each visible change.

## Who looks for what

1. Start with the user’s framing, style and restrictions. Choose up to three [studies](atlas/README.md) by physical problem. Pick a camera, screen size, contact and moment that can expose a mistake.
2. Assign the [reference scout](../.claude/agents/reference-scout.md) before modelling. Ask for real views at scene, mechanism and surface scale. The director, each artist and the reviewers also search online for their own specific details. Follow the [research rules](../.claude/skills/astra-detail/references/research.md). Open the photograph or recording. Label search snippets as text.
3. For motion or materials, ask the [physics researcher](../.claude/agents/physics-researcher.md) to cover the visible actions and surfaces, forces, contacts, response of the surroundings, light and sound. For people, clothing, props or styling add the [character researcher](../.claude/agents/character-researcher.md). Both can start together. Reconcile shared questions such as a coat’s fastenings, loose hem, weight and wind direction.
4. Check the evidence for relevance and conflicts. Record each source, timecode, observation, assumption, range, unknown and proposed test. Keep private material local. Pass the relevant records and approved choices to [Astra](astra-task.md). If one question is unresolved, continue independent work and label any provisional choice.
5. Astra opens the references, checks additional close views and builds the scene. Link each adopted observation to a revision, module and rendered result. Keep calculated predictions separate from playback. Give [reviewers](review.md) the original evidence without the author’s conclusions.

A technical repair that preserves picture, sound and motion can use a regression check. An image change needs fresh evidence for the affected detail. Respect every network restriction. Never send private designs, names, user images or the brief to a search engine.

## Assignments across clients

Check available providers, model identifiers and settings in the current session. For T3, put the relevant profile path, scope, input paths, query restrictions and return format in each task. A task title alone does not load instructions. Examples below use the studio’s provider IDs. Installations can use different IDs.

For both research roles use `role: "research"` with this target.

```json
{"providerInstanceId":"claudeAgent","model":"claude-opus-5-6"}
```

For the lead and all geometry authors including environments, use the following target.

```json
{"providerInstanceId":"codex","model":"gpt-6.3-astra","options":{"reasoningEffort":"persistent"}}
```

In Claude Code use the [role profiles](../.claude/agents/). In Codex use the [same-provider profiles](../.codex/agents/). Route cross-provider work through a supported host. Assign each task once and keep delegation with the coordinator. Report unavailable models and tools. Do not silently reassign the work. A single assistant can apply the questions as self-checks and must label those checks accurately.

Record the actual assignments in `PROMPTS.md`, with secrets and payment data excluded. Research never authorises spending, deletion, publication or external uploads.

## Example handoff for a shot on a pier

> Preserve the approved camera. Use CHR-pier-01 for the broad oilskin silhouette and PHY-pier-01 for the stopping sequence. Build the shoulders and fastenings as anchors. Let the lower panels move freely around the shins. Check the planted foot, the trailing hem and the lantern suspended from its handle at approach, contact and rest. Inspect the highlight on a wet fold. Report what you observed at playback speed and which timing choices are provisional.

A photo of drops on waxed canvas supports a material choice. It leaves the timing of a soaked coat in wind open. The [worked examples](atlas/SOURCING.md) show how to preserve that distinction.
