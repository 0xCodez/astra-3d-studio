# From a reference to a testable shot

A strong visual reference answers a question. Start with the user's choice of
shape, camera and mood. For every important material find a real example in
similar light, look at the part that joins it to something else, then inspect
its response in motion. Use public, descriptive search terms. Keep private art,
project names and anatomy scans out of searches. Respect access restrictions.

## A practical sequence

1. **Look across scales.** A distant view gives proportion, a working view shows
   supports, and a close view identifies the finish. Open the actual images.
   A search result or page title alone counts as text.
2. **Check time.** Locate contact, peak response and recovery in a moving reference.
   A slow contact sheet can show a swell crossing a rock. It cannot establish
   rotor rpm, the weight of a wet coat or the sound of a footfall.
3. **Record uncertainty.** An oilskin bag can show droplets on waxed canvas.
   It cannot demonstrate how a hem swings. Record that as a hypothesis and
   compare two plausible settings. Explain differences in mass, speed and scale.
4. **Build the cause.** Decide whether to move geometry, change the material,
   alter lighting or move the camera. Give the author the evidence ID, units,
   approved constraints, exposed edge or phase and a test that can fail.
5. **Check the output.** Compare the same camera and exposure when isolating
   a fix. Inspect the phone silhouette, a native-pixel crop and playback.
   Keep the rejected frame and write down what still looks wrong.

## Four examples from Skyfleet

| Reference | Observable cue | Implementation and test |
|---|---|---|
| [Flaking paint on steel](https://commons.wikimedia.org/wiki/File:Flaking_paint_on_rusting_metal.jpg) | The lifting edge casts a narrow shadow. Exposed layers reflect differently. | Carry the shape of the edge over to the aircraft. Replace the steel's orange corrosion with a silver-grey alloy response. Compare the [visor with its roof](frames/enamel.jpg). |
| [Kalaloch surf sequence](https://commons.wikimedia.org/wiki/File:Waves_crashing_on_rocks_off_Beach_4,_Kalaloch_Beach,_Washington_01.webm) | One crest reaches separate rocks at different times. | Evaluate local arrival and release. Watch the rocks on the right of the [breaker excerpt](clips/breaker.mp4). |
| [Windblown grasses](https://commons.wikimedia.org/wiki/File:Windblown_grasses.webm) | The bright region moves across the slope while some clumps stay upright. | Keep roots fixed. Bend stems by position and time, then add local pressure. Compare the [ground view from Twenty Worlds](frames/field.jpg) with the [aerial view from Skyfleet](frames/solace.jpg). |
| [Canyonlands](https://www.moabadventurecenter.com/tours/arches-and-canyonlands-air-tours) | Channels run from steep scarps into inclined debris fans. | Test the [trial](frames/meridian-trial.jpg) against the [revised cliff](frames/meridian.jpg). Hide the rock colour and check for connected landforms. |

## Local photo and motion sheets

The project archive contained 78 photo previews and 16 motion sheets paired
with source pages. This is an inventory of candidates. One inspected example
that changes the model is more useful than a long list of unvisited pages.

Use a permitted local copy. The helper reads the specified file and saves
a JPEG, the page URL and an unreviewed evidence record. It makes no web requests.
Use `local` for private inputs. For a public source, replace `local` with its
HTTPS source page, without tokens or credentials.

```sh
npm run observe -- demo wake REF-lip-01 studio/atlas/frames/enamel.jpg local
npm run observe -- demo wake PHY-wash-01 studio/atlas/clips/breaker.mp4 local 0 4
```

The video example requests 12 samples at 4 per second starting at zero.
Choose a denser window for a fast action. Open the sheet under
`renders/demo/ref/wake/` in reading order and check the full clip.
Report only what is visible. Repeating an ID leaves the earlier evidence intact.
For a new project use the [evidence template](../../templates/scene/REFERENCES.md)
and [team handoff](../research.md). Keep outside imagery out of the scene,
training examples, public repository and remote render package.

## Terrain as numbers

Skyfleet also used elevations from [Terrain Tiles](https://registry.opendata.aws/terrain-tiles/).
The [source inventory](https://github.com/tilezen/joerd/blob/master/docs/attribution.md)
lists data providers and credit requirements. The team extracted five elevation
windows from four HGT grids and sampled the resulting shapes on seven worlds.
Colour, rock layers, water, snow and vegetation were authored separately.

The [relief lab](lab/relief.py) runs with NumPy. In a new location, verify the data
source, units, extent, missing values and usage terms first. Grid spacing in degrees
is not a horizontal distance in metres. Project the area before claiming a true
scale. The example uses an art-directed mapping in grid coordinates.

```sh
python3 studio/atlas/lab/relief.py
# Optional local N36W113 tile with 3601 samples per side
python3 studio/atlas/lab/relief.py N36W113.hgt.gz --crop 2112 457 768 1152 --out ledge.npz
```

At radius 29 the teaching filter reproduced the five production height windows
and their signed relief fields exactly in a local numerical comparison. Those
fields preserve the shape of the channels after removing regional tilt. They
do not predict rainfall or prove that a new landscape looks natural.

## Further comparisons for this edition

In [an old rowing boat](https://commons.wikimedia.org/wiki/File:Old_rowing_boat.jpg)
the transverse ribs return up both sides and the longitudinal boards keep going
past them. It is on land. Study the framing here and use a loaded boat for draft.
In [the ICF coaching manual, figure 41](https://www.canoeracing.org.nz/wp-content/uploads/2019/11/ICF-Canoe-Sprint-Coaching-Manual.pdf#page=50)
a kneeling paddler reaches forward and brings the shaft toward vertical through
the pull. This is a phase reference. The seated rower in the film has a different
reach and support. No source image or manual page is redistributed.

## Two researchers, one motion decision

Consider a three-second study of a keeper stopping on a wet pier and raising a lantern.
Give the artists the same camera, wind direction and initial pose. Ask for the
assumptions behind each timing suggestion. Here is a worked example of the handoff.

| Evidence | Direct observation | How to use it |
|---|---|---|
| [Stopping, 4.2–5.5 s](https://www.youtube.com/watch?v=GBkJY86tZRE&t=4s) | A barefoot subject on a dry floor brings the trailing foot in. The arm settles later. | Start with weight transfer. Test the timing again in boots. |
| [A long coat](https://commons.wikimedia.org/wiki/File:Capt_Alex_Teschner_beside_the_wheel_of_the_three-masted_German_bark_PERA,_Port_Blakely,_Washington,_1901_(HESTER_182).jpeg) | Two rows of fasteners and a broad hem. | Pin the front through the waist. Check clearance as the shin swings past. |
| [Waxed canvas](https://commons.wikimedia.org/wiki/File:Martexin_Waxed_Canvas_Water_Resistance.jpg) | Small highlights sit on beads of water above a duller weave. | Separate the wet beads from the cloth. The photo is of a bag and gives no timing for a coat. |
| [Lantern](https://commons.wikimedia.org/wiki/File:Tranby_house_49_gnangarra.jpg) | A wire handle pivots on the sides. | Keep the hand on the handle. Let the body and the light swing together. |

The motion study suggests the closing step near frame 21. The pose study suggests
frame 34 based on a continuing walk. Try frame 21 first because the first reference
includes a stop. At 24 fps, block foot contact on frame 8 and lift on 26–50. Test the
planted heel, the hem clearing the shin, then the lantern settling through frame 71.
The proposed timing remains a hypothesis. A real-speed preview is still required.

For a new brief, replace all four sources with ones that answer its own questions.
[Handoff](../research.md) · [Blank reference record](../../templates/scene/REFERENCES.md)
