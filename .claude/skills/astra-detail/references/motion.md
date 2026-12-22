# Action, camera and sound

## Make the cause visible

- Watch the shot muted. Can you say who acted, where force was applied and what changed? Choose a view that keeps hand, tool and contact in view. Leave an independent size or speed cue in a tracking shot.
- Step through anticipation, contact, loading, release and recovery. Place the wake, cloth, spray or dust using the state of the body at the event. After release, let each effect evolve in its own frame of reference. A wake stays in the river while the boat moves on.
- Check moving mechanisms at the chosen frame rate and shutter. A fan can appear stopped or turn backwards. Inspect the housing, hub, blade streaks and steady structure together. Tie the visible exhaust to the actual nozzle, thrust and surrounding air.
- Track one fixed landmark across camera moves. Check that parallax, horizon and focus serve the action. Inspect the cut before and after, including the camera’s velocity at a loop seam.
- In interactive work test pause, reverse, seeking, re-entry and interruption. Detect crossings over the full time step so a missed frame cannot lose or duplicate an event.

## Build sound from the movement

1. Use one clock for the body, contact test, secondary effects and cue. When a gap changes sign, estimate the crossing within the time step. Give entry and exit separate IDs.
2. Start with one isolated event. Link attack strength to relative contact speed, then use the material, load and surroundings to shape duration, resonance and decay.
3. Check distance, direction, occlusion and intentional propagation delay against the camera. A distant hit can be softer and later than the image. Avoid stacking the same loud sample on every contact.
4. Compare physical contact, cue onset and the loudest perceived accent. Check the encoded file, including its first and last sounds. Use the [sync helper](checks.md) for measured offsets.
5. Listen to the isolated layer and the full mix at normal speed, at low level and in mono if available. Compare identical windows around the event. Report what you actually heard.

## Diagnose drift

Check a cue at the beginning, middle and end. A uniform offset suggests track start or latency. Growing error points to a clock or rate mismatch. A few early events suggest the wrong trigger. In Jade Passage, the paddle exit sounded before the blade cleared the surface. Computing exit from the blade crossing the water fixed the timing model. Verify each corrected contact instead of assuming an average stroke interval.
