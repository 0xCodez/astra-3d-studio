# Valley Station bell

![Brass bell returning from a pull, with its cord, enamel yoke and walnut plinth](../gallery/physics/hero.jpg)

Run `npm run dev` and open `/examples/physics/`. **Drag the red cord down** with a finger or mouse. A gentle pull can move the bell silently. Tap the bell or press **Space** for a full stroke. Switch on **Cutaway** to see which wall the clapper hits. **R** resets the motion and silences the resonators. Reduced motion increases damping after release.

## From hand to impact

The [mechanics module](../examples/physics/mechanics.mjs) uses SI units. The [model](../examples/physics/instrument.js) uses millimetres. The bell is 220 mm across the lip. A 164 mm crank accepts 105 mm of pull. In the scripted stroke, the hand reaches full travel at 0.18 s and lets go at 0.31 s. The cord can exert tension only, capped at 48 N.

The shell and clapper have independent angles θ and φ, measured rightward from vertical. The clapper hinge moves with the shell. For shell inertia I, clapper inertia J about its hinge, clapper mass m, hinge offset d and clapper centre distance ℓ, the coupled mass matrix is

```text
M = [ I + m d²           m d ℓ cos(θ−φ) ]
    [ m d ℓ cos(θ−φ)     J              ]
```

Gravity, motion of the hinge, bearing drag and the pull drive an implicit midpoint step at 480 Hz. A 15 mm radius sphere swings 144 mm from a hinge 62 mm below the axle. It touches the flared inner wall at |φ−θ| = 31.915°. The solver splits the step at contact and applies the impulse to both bodies. Relative angular speed reverses with restitution 0.38.

For wall slope k = 2/3, normal speed is `0.144 × cos(31.915° − atan(k)) × |φ̇ − θ̇|` m/s. Above 0.06 m/s, the contact excites ten decaying [Web Audio partials](../examples/physics/sound.js). The 481 and 482.7 Hz pair beats audibly. No sound starts before a gesture.

![Three cutaway frames with contact times, sides, normal speeds and angles](../gallery/physics/motion.jpg)

The first two hits land on the **same wall**. At 0.185 s the shell swings left under the clapper. At 0.800 s the clapper overtakes the returning shell. The third hit lands on the opposite wall at 1.142 s.

## Capture and verification

Use `?t=0.595&pass=final&ui=0` for the [hero](../gallery/physics/hero.jpg). Change `pass` to [clay](../gallery/physics/clay.jpg) or [wire](../gallery/physics/wire.jpg) for the same pose. Try `?view=detail&t=0` for the [casting](../gallery/physics/detail.jpg) or `?view=cutaway&t=0.8` for the second contact. Frozen captures replay silently to the nearest tick within 0–60 s. Wait for `window.__frameReady`. Inspect `window.__bell.getState()` for angles, strike count, last contact and handle position in CSS pixels.

**Measured.** All nine tests passed with `node --test examples/physics/physics.test.mjs`. The 30, 60 and 144 Hz runs produced identical poses and contacts. The two measured small-angle periods were 0.85228 s and 0.73311 s, within 0.004% of the linearized solution. In 60 s with damping disabled and elastic contacts, peak relative energy drift was 0.013%.

At 1280 × 720, Chrome on Apple M4 Metal averaged 60 fps over 150 frame intervals. Headless SwiftShader averaged 4 fps over 10 intervals. Two captures matched byte-for-byte on each renderer. Playwright also exercised a nested production path, touch, mouse, Space, mute, reset and reduced motion.

**Visual check and limits.** The clapper, moving shadow and braided cord are visible in the rendered studies. The scene uses local Three.js geometry, procedural materials and a defocused 3D mountain range. Masses and sound modes are design estimates. The grip follows a lightweight pendulum, with no rope stretch or feedback into the yoke. Live integration caps elapsed time at 100 ms per frame, so very slow renderers run in slow motion.
