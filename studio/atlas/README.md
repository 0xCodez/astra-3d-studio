# The shot library

Fifteen short studies from **Skyfleet**, **Jade Passage** and **Twenty Worlds**. Start with a question about your shot. Choose one row, open the images, then try its test on your own geometry.

[Field guide · PDF](Astra-Field-Guide.pdf?raw=true) · [Offline comparisons](compare.html?raw=true) · [Reference workflow](SOURCING.md) · [Experiments](lab/README.md) · [Credits](CREDITS.md)

For a chat with file access, try `node tools/study.mjs "wooden boat and ripples" --out river --media` from the repository root. Open `renders/studies/river/READ.md` with the adjacent files. Omit `--media` for stills and code only. Use `--id skiff,stroke` for an exact choice. With Playwright Chromium installed, add `--pdf` for an illustrated document containing the supplied brief. Each pack needs a new name. For a text-only chat attach [llms.txt](../../llms.txt). Read the [setup guide](../../START_HERE.md).

## Index

| Study | Look for |
|---|---|
| [01 · lagoon](#lagoon) | Read depth through colour |
| [02 · hull](#hull) | Cut a silhouette that carries weight |
| [03 · carrier](#carrier) | Show the size of a carrier |
| [04 · canyon](#canyon) | Break the staircase |
| [05 · ice](#ice) | Expose the ribs of a mountain |
| [06 · surf](#surf) | Let a wave arrive before it breaks |
| [07 · skiff](#skiff) | Start with the loaded waterline |
| [08 · stroke](#stroke) | Keep the wake in the river |
| [09 · paint](#paint) | Put the wear where the work happens |
| [10 · field](#field) | Move a gust through anchored grass |
| [11 · thrust](#thrust) | Make the engine work at a glance |
| [12 · sail](#sail) | Keep the anchor still |
| [13 · lava](#lava) | Keep the heat inside the flow |
| [14 · wardrobe](#wardrobe) | Dress the same body for different ground |
| [15 · scale](#scale) | Make distance measurable |

Three short clips include the original sound. The two GLBs are simplified static exports. The images labelled “film” and “study” come from different iterations. The cameras, lighting and geometry can change together. These comparisons teach visual decisions. See [the scope of each asset](CREDITS.md) and the [machine-readable index](index.json).

## lagoon

**Read depth through colour** · Skyfleet / Aureole  /  02.0 s

| Aureole · film | Aureole · first study | Aureole · revised study |
|---|---|---|
| [![Aureole · film](frames/aureole.jpg)](frames/aureole.jpg) | [![Aureole · first study](frames/aureole-early.jpg)](frames/aureole-early.jpg) | [![Aureole · revised study](frames/aureole-trial.jpg)](frames/aureole-trial.jpg) |

The early white hull and the far cliffs nearly share a value. In the final shot a dark notch under the trees separates both from the water.

**Observe** — Follow the pale spit out to the drop. Clouds, the ringed planet and the hull all sit above that one coastline.

**Build** — Block the shoal, shelf and channel as different depths. Keep the sand edge narrow. Let the reef break the swell into short arcs and the canopy interrupt the cliff edge.

**Test** — Rework the shot if, at phone size, the surf is a solid white outline or the islets merge into the paint.

**Look up** — Palau Rock Islands aerial reef edge / breaking swell over a sandbar

[Rock Islands, Luka Peternel](https://commons.wikimedia.org/wiki/File%3ARock-Islands-Palau-1-2016-aerial-view-Luka-Peternel.jpg) · [Vieques from the air](https://commons.wikimedia.org/wiki/File%3APuerto_Rico_-_Drone_Vieques_-_Caribbean_Island_Off_the_Shore_of_Puerto_Rico.webm)

[sea()](lab/surfaces.py) · [↑ Index](#index)

## hull

**Cut a silhouette that carries weight** · Skyfleet / Atlas  /  30.0 s

| Atlas · film | Atlas · first study | GLB, studio light |
|---|---|---|
| [![Atlas · film](frames/atlas.jpg)](frames/atlas.jpg) | [![Atlas · first study](frames/atlas-early.jpg)](frames/atlas-early.jpg) | [![GLB, studio light](frames/atlas-model.jpg)](frames/atlas-model.jpg) |

The early dome sits on a single soft tube. Removing the livery leaves few clues about the job of the vehicle. A recessed bridge and tool pods now break the outline.

**Observe** — Find the chisel bow, the stepped waist and the daylight between pod and shoulder. The windscreen follows the deck angle. A frame and a seal give the glass thickness.

**Build** — Draw three different sections before cutting panels. Fit the crew and sightline first. Join the outboard masses with visible load paths and leave room for a hard shadow underneath.

**Test** — Mask the hull to black at 180 px wide. If the bow, waist and pods collapse into one oval, reopen the geometry before weathering.

**Look up** — faceted aircraft canopy gasket / nacelle inlet lip and support pylon

[Fighting Falcon windscreen](https://commons.wikimedia.org/wiki/File%3ACanopy_of_F-16_Fighting_Falcon.jpg) · [Fan and nacelle](https://unsplash.com/photos/close-up-of-a-large-aircraft-jet-engine-XCmFdJ8KJc0)

**SLOP / WOW** is our shorthand for this rejected shape and its replacement. Opus 5.5 made the first Atlas. Opus 5.6 built the revised geometry under GPT-6.3 Astra’s direction. Astra assembled the film. Judge the difference in construction before comparing the surface treatment.

[Download atlas.glb](models/atlas.glb?raw=true) · [build()](lab/inspect_models.py) · [↑ Index](#index)

## carrier

**Show the size of a carrier** · Skyfleet / Meridian  /  06.0 s

| Meridian · film | Meridian · first study | Juniper · film |
|---|---|---|
| [![Meridian · film](frames/meridian.jpg)](frames/meridian.jpg) | [![Meridian · first study](frames/meridian-early.jpg)](frames/meridian-early.jpg) | [![Juniper · film](frames/juniper.jpg)](frames/juniper.jpg) |

A large red plate needs something whose size we know. On Meridian the rail, pipe flange and deck module let the viewer estimate a storey. Juniper adds a second reference at the hangar.

**Observe** — Read the bridge, working deck and undercarriage as three distinct volumes. The four escorts have different tasks and silhouettes. In the forest the lower two can disappear.

**Build** — Group large returns into a few bundles. Leave a strip of quiet paint. Suspend a bright narrow handrail above a dark machinery trench, then check its cast shadow.

**Test** — At 360 px, count the escorts against both sky and terrain. If any disappear, change value or station. Keep a clear gap at the largest joint.

**Look up** — icebreaker bridge rail human scale / chemical tanker manifold pipe return

[Polar Star in pack ice](https://www.dvidshub.net/image/7029538/polar-star-transits-toward-antarctica) · [the deep freeze passage](https://www.dvidshub.net/image/7574150/coast-guard-cutter-polar-star-transits-through-ice-during-operation-deep-freeze-2023) · [Chassiron](https://commons.wikimedia.org/wiki/File%3AChassiron_pipes.jpg) · [Bro Elizabeth](https://commons.wikimedia.org/wiki/File%3ADeck_of_Bro_Elizabeth.jpg)

[↑ Index](#index)

## canyon

**Break the staircase** · Skyfleet / Ochre  /  06.0 s

| Meridian · film | Meridian · revised study |
|---|---|
| [![Meridian · film](frames/meridian.jpg)](frames/meridian.jpg) | [![Meridian · revised study](frames/meridian-trial.jpg)](frames/meridian-trial.jpg) |

The same heavy freighter crosses two different cliffs. In the trial, horizontal ledges run straight through every bend. The final wall breaks into buttresses, gullies and sloping fans.

**Observe** — Trace a path from a high cut toward the valley floor. Look for a narrow cap, a hard face, a softer apron and a road that stays small beside both.

**Build** — Shape the wall and the debris foot separately. Subtract a broad local slope from a height window. Use the residual to cut connected channels. Break bedding at faults and run varnish down from ledges.

**Test** — Hide colour. If the wall becomes stacked boxes or every channel stops at a band, move vertices. Keep the ground beneath the camera continuous.

**Look up** — Canyonlands aerial talus aprons / desert varnish below sandstone joints

[Canyonlands from the air](https://www.moabadventurecenter.com/tours/arches-and-canyonlands-air-tours) · [Terrain Tiles and credits](https://registry.opendata.aws/terrain-tiles/)

[drainage()](lab/relief.py) · [sample()](lab/relief.py) · [↑ Index](#index)

## ice

**Expose the ribs of a mountain** · Skyfleet / Kestrel  /  14.0 s

| Kestrel · film | Kestrel · revised study | Kestrel · first study |
|---|---|---|
| [![Kestrel · film](frames/kestrel.jpg)](frames/kestrel.jpg) | [![Kestrel · revised study](frames/kestrel-trial.jpg)](frames/kestrel-trial.jpg) | [![Kestrel · first study](frames/kestrel-early.jpg)](frames/kestrel-early.jpg) |

The trial shows regular stripes on the slopes and a grid on the glacier. Between the bright snowfields of the later image, exposed ribs change direction and width.

**Observe** — Compare snow caught on a shelf with rock left bare on a steep face. Blue crevasse walls carry depth. Short airborne streaks are still too similar in the final shot.

**Build** — Build a drainage network before adding snow. Combine slope and shelter, taper fissures and branch only some of them. Render separate depths of windblown crystals in front of a dark object.

**Test** — Sweep the camera. Reject contour stripes, repeated pillow blocks and flakes that cross the whole scene at the same apparent speed.

**Look up** — glacier flow between mountain peaks aerial / spindrift across a ridge in backlight

[Malaspina Glacier, NPS](https://www.nps.gov/articles/000/malaspina-ice-flow.htm) · [Glacier flows between mountain peaks](https://commons.wikimedia.org/wiki/File%3AGlacier_Flows_Between_Mountain_Peaks.JPG) · [Snowfall](https://commons.wikimedia.org/wiki/File%3ASnowfall.webm)

[crop()](lab/relief.py) · [drainage()](lab/relief.py) · [↑ Index](#index)

## surf

**Let a wave arrive before it breaks** · Skyfleet / Petrel  /  34.0 s

| Petrel · film | Petrel · first study | Petrel · revised study |
|---|---|---|
| [![Petrel · film](frames/petrel.jpg)](frames/petrel.jpg) | [![Petrel · first study](frames/petrel-early.jpg)](frames/petrel-early.jpg) | [![Petrel · revised study](frames/petrel-trial.jpg)](frames/petrel-trial.jpg) |

The trial isolates the new tow craft. Compare the leading edges of the swells, the dark wet waterline and the small isolated impacts in the foreground.

**Observe** — In the clip, watch a single low rock at screen right. Thin foam hangs back after a splash. The far sea keeps a direction while the near surface carries smaller glints.

**Build** — Use travelling swell, short wind waves and finer surface normals. Drive spray from the incoming crest at each rock. Add a second local disturbance under the vehicle and let foam drain into filaments.

**Test** — Pause before, at and after impact. Reject spray that fires in unison, a white outline stuck to every stone or a wake floating ahead of its source.

**Look up** — Kalaloch Beach surf sequence / aerated water on a dark rock ledge / helicopter wash at sea

[Kalaloch Beach surf](https://commons.wikimedia.org/wiki/File%3AWaves_crashing_on_rocks_off_Beach_4%2C_Kalaloch_Beach%2C_Washington_01.webm) · [Army rescue exercise over open water](https://commons.wikimedia.org/wiki/File%3ARotor_wash_150824-A-PD204-625.jpg)

[Play breaker.mp4](clips/breaker.mp4?raw=true) · [sea()](lab/surfaces.py) · [ripple()](lab/surfaces.py) · [↑ Index](#index)

## skiff

**Start with the loaded waterline** · Jade Passage / River skiff  /  f112

| Loaded skiff, f112 | GLB, studio light | Gorge, f000 |
|---|---|---|
| [![Loaded skiff, f112](frames/skiff.jpg)](frames/skiff.jpg) | [![GLB, studio light](frames/skiff-model.jpg)](frames/skiff-model.jpg) | [![Gorge, f000](frames/passage.jpg)](frames/passage.jpg) |

Compare the open teaching model with the loaded boat in the gorge. The rising stem and fuller stern have different sections. A rope crosses several planks without following their seams.

**Observe** — Follow a board from the stern to its return. The grain bends with the plank. Fasteners darken a small area and leave short runs below the heads.

**Build** — Share one section function between shell and frames. Use six overlapping strakes, interior ribs and transverse seats. Store timber coordinates before bending. Tint a short stain below each nail and reset it at the next board.

**Test** — Check the sheer in profile and the inside from above. Reject a rounded bathtub section, grain that crosses joints or ropes without contact.

**Look up** — lapstrake skiff hull frames / weathered timber boat fasteners / painter rope belay

[Old rowing boat, timber framing](https://commons.wikimedia.org/wiki/File:Old_rowing_boat.jpg)

[Download skiff.glb](models/skiff.glb?raw=true) · [skiff()](lab/surfaces.py) · [fastener()](lab/surfaces.py) · [↑ Index](#index)

## stroke

**Keep the wake in the river** · Jade Passage / Paddle  /  f096–167

| Loaded skiff, f112 | Paddle, f156 | Wake, f300 |
|---|---|---|
| [![Loaded skiff, f112](frames/skiff.jpg)](frames/skiff.jpg) | [![Paddle, f156](frames/paddle.jpg)](frames/paddle.jpg) | [![Wake, f300](frames/wake.jpg)](frames/wake.jpg) |

At f112 the paddle crosses the water. At f156 the blade clears it. In the later wide, the stern wake still tells us where the boat has been.

**Observe** — Trace the hands, the shaft, its intersection with the surface and the short bright break at entry. The shoulder and the hull respond on different clocks.

**Build** — Transform each blade contact to world space and store position, time and strength. Add impulses through the pull and at release. Sample the old impulses after the boat has moved. Time the water sound from the same events.

**Test** — Scrub backwards through the stroke. Reject a ring glued to the hull, a detached hand or a splash that precedes contact. Check the clip at speed with and without audio.

**Look up** — single blade paddle side view entry recovery / rowboat wake underwater oar exit

[ICF coaching manual, figure 41, p. 37](https://www.canoeracing.org.nz/wp-content/uploads/2019/11/ICF-Canoe-Sprint-Coaching-Manual.pdf#page=50)

[Play blade.mp4](clips/blade.mp4?raw=true) · [ripple()](lab/surfaces.py) · [skiff()](lab/surfaces.py) · [↑ Index](#index)

## paint

**Put the wear where the work happens** · Skyfleet / Solace  /  10.0 s

| Cabin detail | Solace · first study | Solace · film |
|---|---|---|
| [![Cabin detail](frames/enamel.jpg)](frames/enamel.jpg) | [![Solace · first study](frames/solace-early.jpg)](frames/solace-early.jpg) | [![Solace · film](frames/solace.jpg)](frames/solace.jpg) |

Compare the early rounded cockpit with the visor and repaired shoulder. One pale patch, a stitched split and a few fresh panels tell different parts of the repair history.

**Observe** — The lip of the visor is worn. The middle of the roof stays quiet. Dark rubber surrounds the glass. A few seams collect dirt on the lower side.

**Build** — Bake distance to exposed panel edges. Vary abrasion by exposure and use a separate field for broad wear. Reveal primer, then dull metal. Couple the colour change to roughness and a shallow height step.

**Test** — Move a grazing highlight across the repair. Reject evenly outlined panels, identical dirt on every craft or scratches that swim in screen space.

**Look up** — aircraft repainting rivets and primer / flaking paint macro / exhaust discolouration

[aircraft during museum refinishing](https://commons.wikimedia.org/wiki/File%3AAerospace_Museum_aircraft_repainting_150430-F-EI321-030.jpg) · [yellow deck around an exhaust](https://commons.wikimedia.org/wiki/File%3AExhaust_-_Flickr_-_Dirk_Duckhorn.jpg) · [macro photograph of failing paint on steel](https://commons.wikimedia.org/wiki/File%3AFlaking_paint_on_rusting_metal.jpg)

[paint()](lab/surfaces.py) · [↑ Index](#index)

## field

**Move a gust through anchored grass** · Skyfleet / Solace  /  10.0 s

| Solace · film | Solace · revised study | The Receiver |
|---|---|---|
| [![Solace · film](frames/solace.jpg)](frames/solace.jpg) | [![Solace · revised study](frames/solace-trial.jpg)](frames/solace-trial.jpg) | [![The Receiver](frames/field.jpg)](frames/field.jpg) |

The aerial pass needs moving areas of light. The ground-level field in Twenty Worlds needs visible stems and dark centres. Blade width depends on the camera distance.

**Observe** — Trace the shadow across the field. Separate it from the pale sweep of wind. Bare soil and dark clumps break the flowers into colonies. Thin plants merge into a distant sward.

**Build** — Plant roots once in world space. Bend the stem in two constant-length links. Send a fast gust front through groups and let it relax slowly. Project each duct onto the ground and blend its local push with the same wind.

**Test** — Track one root and the horizon. Reject a sliding carpet, simultaneous swaying or a hard line where the foreground blades stop. Inspect a moving crop for flicker.

**Look up** — windblown grass waves close side view / poppies hillside scrub / downwash meadow dust

[Windblown grasses](https://commons.wikimedia.org/wiki/File%3AWindblown_grasses.webm) · [Antelope Valley poppies](https://commons.wikimedia.org/wiki/File%3AAntelopeValleyPoppyReserve_2008_05_04_a.jpg) · [Hills in bloom](https://commons.wikimedia.org/wiki/File%3ASuperbloom_%2840469617883%29.jpg)

[Play thrust.mp4](clips/thrust.mp4?raw=true) · [grass()](lab/surfaces.py) · [↑ Index](#index)

## thrust

**Make the engine work at a glance** · Skyfleet / Solace  /  08.5–11.5 s

| Solace · film | Solace · revised study | Juniper · film |
|---|---|---|
| [![Solace · film](frames/solace.jpg)](frames/solace.jpg) | [![Solace · revised study](frames/solace-trial.jpg)](frames/solace-trial.jpg) | [![Juniper · film](frames/juniper.jpg)](frames/juniper.jpg) |

Compare the dark trial ducts with the moving shot. Watch the near rotor, the fixed rim and the small rear jets as separate parts. Juniper is a caution here. Its orange exhaust still reads as a solid shape.

**Observe** — In the clip the rim stays comparatively sharp while the inner fan softens and the tail brightens. The nearby grass and the sound give the engine something to push against.

**Build** — Use one power curve. Integrate it for shaft rotation. Offset fan inertia, jet length, a hot centre fading towards the edges, the ground response and the pitch of the engine. Keep the intake dark behind the lip.

**Test** — Compare low and high power at normal speed. Reject a backwards fan, a solid luminous cone or a change of pitch that precedes the action without a reason.

**Look up** — GE90 rotor blades rim reflections / takeoff jet airflow / hover downwash pavement

[GE90 fan](https://commons.wikimedia.org/wiki/File:GE90_blades_dsc04669.jpg) · [turbofan intake](https://commons.wikimedia.org/wiki/File%3ATurbofan_jet_engine.jpg) · [Airflow during takeoff](https://commons.wikimedia.org/wiki/File%3A20140308-Jet_engine_airflow_during_take-off.jpg) · [Hover over the apron](https://commons.wikimedia.org/wiki/File%3AF-35B_Lightning_of_VMFAT-501_hovers_over_Eglin_AFB_2013.jpg)

[Play thrust.mp4](clips/thrust.mp4?raw=true) · [engine()](lab/surfaces.py) · [grass()](lab/surfaces.py) · [↑ Index](#index)

## sail

**Keep the anchor still** · Skyfleet / Halcyon  /  22.0 s

| Halcyon · film | Nocturne · film |
|---|---|
| [![Halcyon · film](frames/halcyon.jpg)](frames/halcyon.jpg) | [![Nocturne · film](frames/nocturne.jpg)](frames/nocturne.jpg) |

Halcyon has a bright cloth edge held between hard ribs. Nocturne has a rigid edge above drifting spray. The two shots separate tension, stiffness and air.

**Observe** — Follow a rib to the root rosette. The cloth arches between ribs and thins toward the scalloped hem. In the distance a few horizontal mist bands remain too straight.

**Build** — Define the attachments once. Drive both cloth skins, the free hem, stays and lights from the same changing surface. Give the free edge a smaller, faster oscillation. Layer the sky by distance and optical depth.

**Test** — Hold the root in a crop and flip between loaded and slack poses. Reject moving fasteners, detached trim and identical motion in the near and distant air.

**Look up** — spinnaker underside tension lines / reinforced sail fibre / cloud deck from aircraft

[Blue spinnaker in Brittany](https://commons.wikimedia.org/wiki/File%3ASail_in_the_wind_-_Flickr_-_Gael_Varoquaux.jpg) · [Under the spinnaker](https://commons.wikimedia.org/wiki/File%3AUnder_the_Spinnaker._%2816507751182%29.jpg) · [Over the clouds](https://commons.wikimedia.org/wiki/File%3AOver_the_clouds_%2800002%29.webm)

[↑ Index](#index)

## lava

**Keep the heat inside the flow** · Skyfleet / Lance  /  38.0 s

| Lance · film | Lance · first study |
|---|---|
| [![Lance · film](frames/lance.jpg)](frames/lance.jpg) | [![Lance · first study](frames/lance-early.jpg)](frames/lance-early.jpg) |

The trial reads as a pink streak against a pale slope. In the final scene, broken crust splits the hot channel and the aircraft keeps a pale leading edge against dark rock.

**Observe** — Follow the brightest seam around a cooling raft. The source is small. Sparks climb out of it, then separate from the column. The smoke and the crust have different values.

**Build** — Build banks and carry the dark plates downstream. Stretch cracks with local speed. Couple emissive material, local bounce and cooling particles to the same vent timing. Preserve detail through the display transform.

**Test** — Check the brightest vent and the darkest face together. Reject a clipped pink centre, identical floating discs and sparks with no arc or cooling.

**Look up** — Kilauea fissure lava crust flow slow close view / cooling spatter

[Kīlauea fissure 20, USGS](https://commons.wikimedia.org/wiki/File%3ASpattering_and_lava_flow_at_fissure_20_in_K%C4%ABlauea_Volcano%27s_Lower_East_Rift_Z....webm) · [Lava channel from the air](https://unsplash.com/photos/an-aerial-view-of-a-lava-flow-in-the-ocean-sOZ4AEwmq6E)

[↑ Index](#index)

## wardrobe

**Dress the same body for different ground** · Twenty Worlds / Tide Gauge  /  Long Winter

| Tide Gauge | Long Winter | Dry Dock |
|---|---|---|
| [![Tide Gauge](frames/tide.jpg)](frames/tide.jpg) | [![Long Winter](frames/winter.jpg)](frames/winter.jpg) | [![Dry Dock](frames/port.jpg)](frames/port.jpg) |

Follow the traveller between wet sand, snow and the quay. The red scarf ties the silhouettes together. The hood, quilted hem and pack change the mass at each location.

**Observe** — Look at the ankle, shoulder and waist. The wet reflection touches the boot. The coat takes up room around the legs. A shoulder strap pulls across the outer layer.

**Build** — Fit the body and support foot before dressing it. Mark closures, belt, shoulder seams and loose ends. Pose the elbow and knee first. Resolve hem clearance and share one wind direction across scarf, coat and environment.

**Test** — At 360 px identify the job and load without a face. Then test heel strike, weight transfer and release in motion. A still alone cannot clear sliding feet or cloth intersections.

**Look up** — walking in heavy oilskins profile / wet boot planted heel / winter pack tension over jacket

[Captain Teschner, 1901](https://commons.wikimedia.org/wiki/File:Capt_Alex_Teschner_beside_the_wheel_of_the_three-masted_German_bark_PERA,_Port_Blakely,_Washington,_1901_%28HESTER_182%29.jpeg) · [Water beads on waxed canvas](https://commons.wikimedia.org/wiki/File:Martexin_Waxed_Canvas_Water_Resistance.jpg)

[↑ Index](#index)

## scale

**Make distance measurable** · Twenty Worlds / Dragon Pass  /  Dry Dock

| Dragon Pass | Dry Dock | The Receiver |
|---|---|---|
| [![Dragon Pass](frames/scale.jpg)](frames/scale.jpg) | [![Dry Dock](frames/port.jpg)](frames/port.jpg) | [![The Receiver](frames/field.jpg)](frames/field.jpg) |

The walker, flower heads and path establish the scale of the skeleton. In the dock the same role passes to a handrail, a group of people and the distant hangar.

**Observe** — Choose three objects whose sizes are familiar. Follow a near overlap, a gap in the middle distance and a far silhouette. Check that foreground detail gives way to broader masses.

**Build** — Build the near occluder, ground contact and far landmark in metres. Compare their motion across the entire camera move. Vary atmosphere with distance and preserve a clean patch behind the outline.

**Test** — Shrink the frame. If the target merges into the crowd, change the overlap. If all three layers travel together, check distance and camera translation.

**Look up** — human scale against shipyard cranes / ground-level mountain trail foreground occlusion

[Polar Star and its railings](https://www.dvidshub.net/image/3102491/uscgc-polar-star-icebreaking-operations-off-antarctica)

[↑ Index](#index)
