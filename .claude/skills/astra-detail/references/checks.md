# Targeted checks

Run these commands from the Astra Detail skill directory. The helper uses the Python 3 standard library. Cropping an existing frame also needs FFmpeg. It works locally, preserves originals and does not render a scene.

## A defect at the edge of the frame

Record the frame number and region in original pixels. If the preview was scaled, account for crop and letterboxing first. Compare the wide view with the same region from both versions.

```sh
python3 scripts/detail_check.py crop 0000.png edge.jpg --rect 3260 270 580 1000
```

Coordinates are X, Y, width and height from the top left. Use a new output name. Inspect neighbouring phases, the mask edge, reflected image, colour and shadow at entry and exit.

## Which object needs more geometry?

If the engine exports projected bounds, write one row per subject and frame. Use pixel coordinates before clipping.

```csv
frame,subject,x0,y0,x1,y1
0,birch,3810,50,3910,125
1,birch,3550,0,3900,260
```

```sh
python3 scripts/detail_check.py extent bounds.csv --size 3840 2160
```

Inspect frames with the largest visible width, height and area, including the frame edges. Bounds select a region for inspection. They cannot determine occlusion, reflections or shadows. Check those separately and follow a moving camera between key poses.

## A sound seems early or too loud

Give each event a unique name. Record contact and audible accent in seconds and any intended delay in milliseconds. Separate entry and exit events. This example includes a deliberately early cue.

```csv
id,contact_s,cue_s,expected_delay_ms
entry-02,4.507034,4.4751,0
lift-02,5.976266,5.8850,0
```

```sh
python3 scripts/detail_check.py sync contacts.csv --fps 24 --tolerance-frames 1
```

Negative error means early. Exit 1 indicates a tolerance violation and exit 2 indicates invalid input or a tool failure. Fractional rates such as `--fps 24000/1001` are supported. Use real timestamps for variable-rate playback. Frame equivalents are approximate there.

Listen to the delivered mix. Compare the event against its background over identical short windows before and after the revision. A lower peak in the complete mix alone cannot establish that one attack became softer.
