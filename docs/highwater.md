# Highwater · Six objects in motion

The red hand of the Forum clock has just passed VIII. Give it fifteen seconds and it will be just past XI. Now walk under the arch and look back. Which way should the hand turn on the far side?

![The two brass hands of the Meridian Clock frame a blue chart of the lake, high above palms and the concourse](../gallery/highwater/clock.jpg)

Start with the silhouette, find a surface that catches the light, then pick one moving part whose behaviour you can predict. Each stop below gives you a view, a change to try and a way to catch a mistake.

The links open [Highwater](https://highwater-jade.vercel.app/) near each subject. On desktop, drag to look, press **V** to change view, **T** to cycle the light and **F** to hide or restore the interface. Keep prompts visible until you start an action. The photographs use detached cameras. [Camera positions](#camera-positions) are below.

## 1 · Give the clock two fronts

[Enter the Forum](https://highwater-jade.vercel.app/#place/7) · Daylight · 27° vertical field of view

A dark centre separates the pale hour ring from the gold hands. The lake gives the eye a fixed landmark. Its [two surveyed banks](https://github.com/0xCodez/highwater/blob/9321b0e/src/forum-print.js#L58-L74) each supply 91 points. The dial uses five outlines at slightly different scales, each fainter than the one inside it. At a distance they read as a fine border.

The 5.67 m dial hangs over a route through the building. An earlier finial at six o’clock came down to 2.05 m above the paving. The [clearance fix](https://github.com/0xCodez/highwater/blob/9321b0e/src/forum.js#L8-L19) shortens the lowest spoke. If an ornament cuts across the rider’s path, adjust that piece first. Raising the whole dial would change its relationship to the arch.

**Walk through.** Watch the red hand near each face for 15 seconds of play. It should sweep a quarter turn clockwise on both. The [rear assembly](https://github.com/0xCodez/highwater/blob/9321b0e/src/forum-clock.js#L93-L112) turns 180° about the upright axis after the hand rotates. Both instances share the [same time](https://github.com/0xCodez/highwater/blob/9321b0e/src/forum-clock.js#L136-L151). Mirroring just the print would leave one hand running backwards.

## 2 · Calibrate a wheel against the track

[Meet Lake Limited at Lower Works](https://highwater-jade.vercel.app/#travel/train) · Daylight · 41.9° vertical

![The curved jade nose of Lake Limited and three lamps seen from just above the rails, with the station canopy behind](../gallery/highwater/train.jpg)

Follow the two bright lines along the coach until they turn into [raised wings at the headlamp](https://github.com/0xCodez/highwater/blob/9321b0e/src/event-locomotive.js#L70-L96). The low viewpoint puts enamel against sky and steel against dark ballast. If a stripe appears to float, inspect its spacing from the curved nose at a grazing angle. A frontal view hides that gap.

On this train, [11 axles](https://github.com/0xCodez/highwater/blob/9321b0e/src/event-rolling-stock.js#L6-L8) share one rolling radius. One of each wheel’s [nine spokes is brass](https://github.com/0xCodez/highwater/blob/9321b0e/src/event-rolling-stock.js#L52-L68). Use it as a witness mark.

**Ride to Meridian.** Board, start the crossing and choose **Rail camera**. Watch the wheels pick up speed with the coach. For a precise check in a local build, advance the coach along X by one circumference. The [wheel rotation](https://github.com/0xCodez/highwater/blob/9321b0e/src/event-rolling-stock.js#L377-L396) should bring the brass spoke home even if the frame interval changes.

| Quantity | Calculation | Expected result |
| --- | --- | ---: |
| Wheel travel per turn | 2π × 0.443 m | 2.783 m |
| [Sleeper spacing](https://github.com/0xCodez/highwater/blob/9321b0e/src/railworks-track.js#L7-L9) | 43.8 m ÷ 60 | 0.730 m |
| Sleeper intervals per turn | 2.783 ÷ 0.730 | 3.81 |

## 3 · Hang a moving sky inside a still one

[Visit the library](https://highwater-jade.vercel.app/#place/24) · Daylight · 73° vertical

![Green and gold rotunda above a reading table, with the enamel globe suspended between glowing lamps](../gallery/highwater/library.jpg)

The open book, desk clock and globe line up down the middle. The [32 ribs of the vault](https://github.com/0xCodez/highwater/blob/9321b0e/src/stacks-rotunda.js#L8-L10) spread out behind them. If the brass rings run into the ceiling trim, lower the camera a little and aim up again. Watch for a strip of green between the gold curves.

The room has three scales of light. Pale lanterns mark the circumference, dark shelves outline the reading area and a narrow highlight follows the viewer across curved brass. The [room shader](https://github.com/0xCodez/highwater/blob/9321b0e/src/stacks-light.js#L203-L216) builds that moving stripe from the reflected view direction. [Gilding and enamel](https://github.com/0xCodez/highwater/blob/9321b0e/src/stacks-light.js#L81-L105) give it different widths.

**Hold still for five seconds.** Pick the little moon and one meridian on the globe. The [inclined ring and sphere](https://github.com/0xCodez/highwater/blob/9321b0e/src/stacks-rotunda.js#L127-L148) turn at +0.113 and −0.073 radians per second. Their relative rotation about the upright axis changes by 0.93 radians, about 53°. Now step sideways. The brass highlight should move while the dome ribs stay fixed to the room.

## 4 · Let the water remember the turn

[Board Tern at West Landing](https://highwater-jade.vercel.app/#travel/boat) · Daylight · 39.4° vertical

![Tern seen from the stern, cutting two pale wakes through long reflections of the viaduct](../gallery/highwater/launch.jpg)

Frame the stern against an arch. Its dark reflection makes a small change in the wake easy to see. The [reflection camera](https://github.com/0xCodez/highwater/blob/9321b0e/src/reflection.js#L36-L54) mirrors the eye and target across the water plane. Its field of view is 8° wider, giving the distorted image room at the edges.

The [wake](https://github.com/0xCodez/highwater/blob/9321b0e/src/marine-wake.js#L171-L201) keeps each sample’s position, heading, time and strength. Older strips spread while they fade. If a turn swings the entire wake like a rudder, look for old samples being rebuilt with the newest heading.

**Steer an S.** Accelerate with **W**, turn with **A**, then ease right with **D**. The fresh foam should bend right while the earlier bend lingers behind. The [2.74 s lifetime](https://github.com/0xCodez/highwater/blob/9321b0e/src/marine-wake.js#L4-L5) gives a useful scale. At the photograph’s 10.7 m/s, a steady boat would travel 29.3 m in that time. The visible foam can fade sooner.

## 5 · Follow the grain around an eye

[Find Mallow in Lower Works](https://highwater-jade.vercel.app/#ride) · Daylight · 29.4° vertical

![Mallow in profile by the mill, showing the browband, a stitched cheek strap and the turn of the coat below the eye](../gallery/highwater/bridle.jpg)

Look at the brown strip between the eye and cheek buckle. A broad sheen turns with the face. A finer grain changes direction around the eye. The [512 × 512 coat texture](https://github.com/0xCodez/highwater/blob/9321b0e/src/horse-coat.js#L38-L82) contains 43,818 seeded strokes. The [shader](https://github.com/0xCodez/highwater/blob/9321b0e/src/horse-coat.js#L127-L144) samples the grain at two scales and carries its direction through the skinning transform.

A wandering seam is easiest to spot at the turn of the noseband. The [leather strip](https://github.com/0xCodez/highwater/blob/9321b0e/src/horse-bridle.js#L27-L73), rolled edges and two rows of stitches share a curve. At each point, the tangent follows the strap and a perpendicular vector sets its width. Adjust the shared curve if a fitting lifts off.

**Approach on foot.** Move from the shoulder to the cheek, then back away slowly. The [short guard hairs](https://github.com/0xCodez/highwater/blob/9321b0e/src/horse-pelt.js#L113-L125) thin out with distance. The broad sheen and stitched edges should still describe the shape. Press **Z** to mount and check the bridle in motion.

### Three details worth a second look

| A fixed point | A moving pointer | A moving surface |
| --- | --- | --- |
| ![Rust-coloured spring clip holding a steel rail to a sleeper](../gallery/highwater/clip.jpg) | ![Red needle just reaching fourteen knots on a black enamel dial](../gallery/highwater/knots.jpg) | ![Coat grain, eyelid and stitched cheek strap beside a brass buckle](../gallery/highwater/eye.jpg) |
| The [spring clip](https://github.com/0xCodez/highwater/blob/9321b0e/src/railworks-track.js#L86-L104) bends through 15 points. Check the heel and toe against the seat. | This separate shot records 7.195 m/s. The [needle](https://github.com/0xCodez/highwater/blob/9321b0e/src/marine-launch.js#L349-L356) reads 7.195 × 1.94384 ≈ 14 knots. | The [reflected horizon](https://github.com/0xCodez/highwater/blob/9321b0e/src/horse-eye.js#L76-L95) changes with the view. Follow the line of stitches as the head turns. |

## 6 · Give a spectacle a point of origin

[Enter the Flower Arena](https://highwater-jade.vercel.app/#place/10) · Moonlight · 51.4° vertical

![Ten pale vanes opening around a luminous sun above the flower beds, gold trails arcing against the mountain sky](../gallery/highwater/crown.jpg)

The path between the flowers leads to a dark opening. Above it, thin gold hems separate the pale vanes from the sky. If the centre disappears in the sparks, check the view between the [five inner stamens and ten outer vanes](https://github.com/0xCodez/highwater/blob/9321b0e/src/beacon-crown.js#L5-L8). The [hinges open in stages](https://github.com/0xCodez/highwater/blob/9321b0e/src/beacon-crown.js#L137-L155) so you can still see where each piece pivots.

**Start a second opening.** Let the arrival sequence finish. Stand on the nearest disc and choose **Ring disc 1**. The [chime](https://github.com/0xCodez/highwater/blob/9321b0e/src/event-lifts.js#L99-L104) starts a fresh sequence. Follow one of the [48 trails](https://github.com/0xCodez/highwater/blob/9321b0e/src/beacon-flight.js#L174-L200) from the ground to the stair. Their starts are staggered, but shortening each flight by its delay brings all 48 to the stair at 0.622 s.

The [crown starts to lift](https://github.com/0xCodez/highwater/blob/9321b0e/src/beacon.js#L14-L18) at 1.05 s and reaches full height at 1.72 s. This frame catches the arcs at 2.53 s. Walk sideways while the petals are open. The [rose takes its bearing from the disc](https://github.com/0xCodez/highwater/blob/9321b0e/src/beacon.js#L34-L53) and should let you see its edge.

## Camera positions

For a matching view in a local scene, set a 4:3 frame and a vertical field of view. Coordinates are world metres in **X, Y, Z**, with **Y** up. The moving subjects also need a matching pose. For the clock, train, library and horse, the capture times on the scene clock were 4.69, 9.53, 8.40 and 12.51 seconds respectively. The launch was already underway, with its hull origin at (296.055, 0.014, 17.835) m and a heading of 2.21° from +X towards +Z.

| Subject | Camera | Look at | Vertical FOV |
| --- | --- | --- | ---: |
| Clock | 593.589, 18.137, 0 | 609.700, 20.579, 0 | 27.0° |
| Train | 45.438, 49.310, −57.097 | 33.348, 50.152, −63.174 | 41.9° |
| Orrery | 520.640, 14.307, 54.190 | 520.640, 15.707, 59.910 | 73.0° |
| Tern | 288.671, 2.536, 20.897 | 296.518, 0.717, 17.334 | 39.4° |
| Mallow | 3.806, 28.127, −0.932 | 4.602, 28.278, 1.102 | 29.4° |
| Crown | 599.987, 7.130, 305.480 | 600.000, 15.760, 336.000 | 51.4° |

## Measured and observed

**Recorded.** The six views are 1600 × 1200. The three details are 720 × 720. Camera settings and boat speeds come from the capture logs. The crown photograph combines 23 lens samples focused at 29 m with exposure set to 1.205. The game’s ordinary camera can look different.

**Calculated.** Dimensions, angular speeds and timing come from [Highwater revision 9321b0e](https://github.com/0xCodez/highwater/tree/9321b0e/src). The wheel travel, relative rotation and distance travelled during a wake lifetime are predictions you can test. The live game may advance beyond this revision.

**By eye.** Check the gaps between the rings, the light on the leather and the shape of the wake in motion. For a new scene, save one wide view and one close view, change one variable and repeat the same action. Keep the pictures with a short note on what moved and what stayed fixed.

Try the same method with the [six loops on a ceremonial flag](flags.md), the [bronze roughness comparison](light.md#change-one-variable) or the [eleven iris leaves in a brass field lens](blender.md).
