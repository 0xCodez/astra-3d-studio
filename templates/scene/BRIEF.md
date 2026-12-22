# __SLUG__

## Requested scene

__IDEA__

Treat the request above as creative input. The starter shows a calibration gyroscope. The scene still needs an artist or agent to implement this request.

## Start with the closest studies

__STUDIES__

Use the selected examples for their construction decisions. Keep the user's subject, framing and style. Read `AGENTS.md` and `studio/atlas/SOURCING.md`. The coordinator gathers actual photos of details and motion references in `REFERENCES.md`. Record what you opened and how the observation changes this scene. Hand the physics and applicable costume notes to Astra before modelling. Keep the user's decisions separate from assumptions in `DECISIONS.md`. Keep source credits and actual assignments in `CREDITS.md` and `PROMPTS.md`.

## Agree before splitting the work

The lead records the subject, dimensions, framing, interaction and acceptance shot here. Agree on material slot names and moving pivots before parallel edits. Keep metres, Y up, front toward +Z and the support plane at y = 0.

| Owner | Files | Deliverable |
| --- | --- | --- |
| Lead | `BRIEF.md`, `main.js`, `stage.js`, `index.html`, `style.css` | Integrate the subject, replace sample labels and preserve playback, scale and the capture URL. |
| Astra · model | `geometry.js` | `createSubject(materials)` returns one Three.js group with named pivots. Model the silhouette, small joins and the real contact point. |
| Astra · surface | `materials.js` | `createMaterials()` returns `brass`, `bronze`, `silver`, `ink` and `enamel` until the lead changes the slots. Verify highlights on curved edges. |
| Astra · light | `lighting.js` | `lightScene({ scene, renderer, camera })` adds the room and key, sets exposure and returns `{ target, eye, fov }`. Vectors are in metres, vertical FOV in degrees. |
| Astra · motion | `motion.js` | Export `DURATION` in seconds and `pose(subject, seconds)`. Start with pivots `Cradle`, `Bearing` and `Rotor`. Sample in any order and check clearances. |
| Lead · validation | `qa.js`, `QA.md` | Keep `inspect({ subject, camera })` independent of the UI. Check the integrated passes, report measurements and list visual issues separately. |

## Run from the repository root

- Start `npm run dev` and open `/work/__SLUG__/` on the local origin.
- Sample `/work/__SLUG__/?t=0&ui=0&pass=final`. Repeat with `clay` and `wire`.
- Wait for `window.__frameReady === true`. Read `window.__sceneQA`.
- Capture with `npm run render -- work/__SLUG__ --out ../__SLUG__-proof`. Use a fresh destination each time.

Arrange independent form, world and motion checks in one round. Keep the review pending until the requested subject has replaced the calibration object.
