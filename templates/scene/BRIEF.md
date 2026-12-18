# __SLUG__

## Requested scene

__IDEA__

Treat the request above as creative input. The starter shows a calibration gyroscope. The scene still needs an artist or agent to implement this request.

## Agree before splitting the work

The lead records the subject, dimensions, framing, interaction and acceptance shot here. Agree on material slot names and moving pivots before parallel edits. Keep metres, Y up, front toward +Z and the support plane at y = 0.

| Owner | Files | Deliverable |
| --- | --- | --- |
| Lead | `BRIEF.md`, `main.js`, `stage.js`, `index.html`, `style.css` | Integrate the subject, replace sample labels and preserve playback, scale and the capture URL. |
| Model | `geometry.js` | `createSubject(materials)` returns one Three.js group with named pivots. Model the silhouette, small joins and the real contact point. |
| Surface | `materials.js` | `createMaterials()` returns `brass`, `bronze`, `silver`, `ink` and `enamel` until the lead changes the slots. Verify highlights on curved edges. |
| Light | `lighting.js` | `lightScene({ scene, renderer, camera })` adds the room and key, sets exposure and returns `{ target, eye, fov }`. Vectors are in metres, vertical FOV in degrees. |
| Motion | `motion.js` | Export `DURATION` in seconds and `pose(subject, seconds)`. Start with pivots `Cradle`, `Bearing` and `Rotor`. Sample in any order and check clearances. |
| Review | `qa.js`, `QA.md` | Keep `inspect({ subject, camera })` independent of the UI. Check the integrated passes, report measurements and list visual issues separately. |

## Run from the repository root

- Start `npm run dev` and open `/work/__SLUG__/` on the local origin.
- Sample `/work/__SLUG__/?t=0&ui=0&pass=final`. Repeat with `clay` and `wire`.
- Wait for `window.__frameReady === true`. Read `window.__sceneQA`.
- Capture with `npm run render -- work/__SLUG__ --out ../__SLUG__-proof`. Use a fresh destination each time.

Keep the review pending until the requested subject has replaced the calibration object.
