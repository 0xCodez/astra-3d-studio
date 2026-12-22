---
name: astra-3d-studio
description: Build, improve or review an original coded 3D shot, game environment, vehicle, landscape, character or motion study in Astra 3D Studio. Use for Three.js, Blender and Unreal scene briefs, real material research, silhouette checks and delivery.
---

# Astra 3D Studio

Use this skill from the repository root. Read [AGENTS.md](../../../AGENTS.md) and the existing brief. Work from the current approved revision. For a new request, keep the user's original sentence, infer reversible choices and identify the visual test that would prove the shot works.

1. **Study.** Run `npm run study -- "<subject and action>"` or consult the [catalogue](../../../studio/atlas/README.md). Open the relevant images. Follow [Astra Detail](../../../.claude/skills/astra-detail/SKILL.md) and [the source method](../../../studio/atlas/SOURCING.md). For visual work, each contributor searches for and inspects real materials and joints online where permitted. Record observed evidence, gaps and proposed tests separately.
2. **Assign.** A coordinator requests the [research handoff](../../../studio/research.md). Scout first. Request Opus 5.6 physics notes for materials or movement and separate Opus 5.6 costume and anatomy notes for characters. Give observations to the Astra lead. Assigned contributors do not delegate. If a required model is unavailable, disclose that and do not silently change providers.
3. **Build.** Use the [engine route](../../../START_HERE.md) and [Astra task](../../../studio/astra-task.md). GPT-6.3 Astra Persistent owns all geometry including Blender, the image, timing and the final assembly. For a new Three.js scene prepare `work/<slug>/` using `npm run brief`. Replace all calibration pieces. For additional shots, freeze proportions, clock and the approved camera before splitting files.
4. **Test.** Inspect the outline at phone width, a hard joint at full size and the moving effect where it contacts the world. Capture three passes at one time. For motion, check playback with sound and both ends. Arrange [independent checks](../../../studio/review.md) on the same revision, then consolidate evidence. Disclose coverage gaps. Keep spend, publication and private references under the user's control.

For a local tooling regression, preserve the existing look and test the affected contract. Do not redo unrelated research.
