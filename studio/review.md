# One independent review round

## Coordinator

Freeze one revision. Record the shot ID, source version, frame rate, delivery size and intended device. Use a new context for each reviewer. Do not give reviewers the author’s identity, prior grades, proposed fixes, production log or the outcome you hope to see.

Prepare the brief, storyboard, approved constraints, clean reference evidence, the wide frame, first frame, contact, peak, recovery, last frame and neighbouring moments at cuts. Include a 360 px view, matching clay and wire, 1:1 crops and a clip at delivery speed with sound where applicable. Check that the files actually open. Keep private inputs within their authorised scope.

Assign these three roles independently on the same revision. Together they count as one round.

| Reviewer | Evidence to prioritise |
|---|---|
| [Form](../.claude/agents/form-reviewer.md) | Outline, supports, mechanical joins, costume fit, scale and repeated shapes from the delivery camera |
| [World](../.claude/agents/world-reviewer.md) | Closest surface, material boundaries, distant terrain, both edges, shadows, reflections and environmental response |
| [Motion](../.claude/agents/motion-reviewer.md) | Playback, contact phases, camera, intended delays, cuts, sound and the loop seam |

Check the technical contract separately using export metadata, deterministic seeking, frame count, duration, audio sync and loop tests. If a reviewer cannot inspect a required item, arrange a permitted check and credit who performed it or leave it explicitly unverified. Label all self-review.

Give the [final reviewer](../.claude/agents/reviewer.md) a fresh context and the same clean evidence first. In the studio’s T3 configuration the target is `claudeAgent` with `claude-fable-5-2`. After the blind pass supply the anonymised findings and technical results. The coordinator alone saves `work/<slug>/REVIEW-<shot>-r<N>.md` using the [template](review-template.md). Record exact assignments in `PROMPTS.md`. Preserve original priorities and give the author one consistent correction brief with the user’s constraints, tests and strengths to protect.

## Reviewers

1. Inspect the result before reading production commentary. Judge it against the brief and the chosen style. Look at the output size first, then investigate a crop or slow sequence.
2. Search online for the real example relevant to your role. Open the original photo or recording. Respect [privacy and access limits](../.claude/skills/astra-detail/references/research.md). Give a timecode, specific region and expected cue. Distinguish an observed flaw from a guess about code.
3. State which frames, passes, sizes and sounds you actually checked. A sheet can show poses. Timing requires playback and a sound judgement requires listening. Mark missing coverage.
4. Return findings by message without changing files or delegating. Name the impact, priority, responsible role and a reproducible retest. Include up to three features to preserve.

## Verdict

Resolve disagreement by examining the disputed evidence in context. Keep the reason for any priority change. A vote count cannot settle an observable mismatch.

- **P1** breaks the brief or playback. **P2** is conspicuous at delivery size. **P3** is a local refinement.
- **REVISE** if any P1 or P2 remains open. **UNVERIFIED** if required coverage is missing and no known issue already requires revision. **ACCEPT** when the required checks pass and remaining notes are P3 only.
- Retest the affected range and adjacent shots. Limit review to three rounds per shot. After round three report the actual verdict and remaining risks. Record a user decision separately.
