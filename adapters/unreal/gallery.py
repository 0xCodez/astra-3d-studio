"""The gallery in centimetres. The host and the editor share this exact plan."""

import math
from collections import Counter


LEVEL = "/Game/Astra/Gallery"
MARKER = "Meridian - 100 cm bezel"
HEIGHT = 150
DIAMETER = 100

# Linear RGB, metallic, roughness. Only built-in meshes and new local materials.
FINISHES = {
    "Brass": ((0.83, 0.48, 0.14), 0.92, 0.26),
    "Gilt": ((0.98, 0.69, 0.28), 0.84, 0.19),
    "Enamel": ((0.009, 0.037, 0.047), 0.22, 0.25),
    "Basalt": ((0.023, 0.029, 0.041), 0.13, 0.41),
    "Plaster": ((0.33, 0.29, 0.24), 0.0, 0.73),
    "Marble": ((0.56, 0.50, 0.40), 0.04, 0.32),
}


def to_unreal(point_m):
    """Three.js right-handed, +Y up, camera toward -Z -> UE +X forward, +Z up."""
    x, y, z = point_m
    return [-100 * z, 100 * x, 100 * y]


def scene():
    actors = []

    def solid(group, label, shape, position, size, finish, roll=0, pitch=0):
        actors.append(dict(group=group, label=label, kind=shape, cm=position,
                           size_cm=size, finish=finish, roll=roll, pitch=pitch))

    hall = "01 Gallery"
    solid(hall, "Basalt pavement", "Cube", (-190, 0, -10), (940, 640, 20), "Basalt")
    solid(hall, "Far wall", "Cube", (270, 0, 250), (20, 640, 500), "Plaster")
    solid(hall, "Recess", "Cube", (257.8, 0, 113), (4.4, 328, 226), "Enamel")
    solid(hall, "Recess crown", "Cylinder", (258, 0, 226), (328, 328, 4), "Enamel", pitch=90)
    for side, sign in (("Left", -1), ("Right", 1)):
        solid(hall, side + " wall", "Cube", (-190, sign * 310, 250), (940, 20, 500), "Enamel")
        solid(hall, side + " inlay", "Cube", (-275, sign * 116, 0.1), (750, 2, 0.2), "Brass")
        for bay, (x, y) in enumerate(((170, 156), (198, 246)), start=1):
            for name, shape, z, width, high, finish in (
                ("plinth", "Cube", 13, 57, 26, "Marble"),
                ("base", "Cylinder", 30, 52, 8, "Brass"),
                ("shaft", "Cylinder", 116, 37, 164, "Marble"),
                ("neck", "Cylinder", 201, 45, 6, "Brass"),
                ("capital", "Cube", 211, 56, 14, "Marble"),
            ):
                solid(hall, f"{side} {bay} {name}", shape, (x, sign * y, z),
                      (width, width, high), finish)

    # The voussoirs are tangent to a semicircle and face the lens along -X.
    radius, count = 156, 21
    for index in range(count):
        angle = math.pi * ((index + 0.5) / count - 0.5)
        key = index == count // 2
        solid(hall, f"Arch {index + 1:02}", "Cube",
              (170 + 0.4 * (index % 2), radius * math.sin(angle), 218 + radius * math.cos(angle)),
              (56 if key else 42, 2 * (radius + 10) * math.tan(math.pi / (2 * count)), 50 if key else 32),
              "Brass" if key else "Marble", roll=math.degrees(angle))
    for side, sign in (("Left", -1), ("Right", 1)):
        solid(hall, side + " dado", "Cube", (-190, sign * 296, 46), (940, 8, 92), "Basalt")
        solid(hall, side + " rail", "Cube", (-190, sign * 295, 94), (940, 10, 4), "Brass")

    plinth = "02 Pedestal"
    for name, z, width, high, finish in (
        ("First step", 4, 192, 8, "Marble"), ("Second step", 12, 154, 8, "Basalt"),
        ("Foot", 19, 84, 6, "Brass"), ("Drum", 55, 62, 66, "Enamel"),
        ("Abacus", 91, 76, 6, "Brass"), ("Saddle", 98, 30, 8, "Basalt"),
    ):
        solid(plinth, name, "Cylinder", (0, 0, z), (width, width, high), finish)

    dial = "03 Meridian"
    center = to_unreal((0, HEIGHT / 100, 0))
    solid(dial, MARKER, "Cylinder", center, (DIAMETER, DIAMETER, 8), "Brass", pitch=90)
    solid(dial, "Dial", "Cylinder", (-4, 0, HEIGHT), (92, 92, 2), "Enamel", pitch=90)
    for index in range(60):
        angle = math.tau * index / 60
        major = index % 5 == 0
        radius = 39 if major else 42
        solid(dial, f"Division {index:02}", "Cube",
              (-5.5, radius * math.sin(angle), HEIGHT + radius * math.cos(angle)),
              (1, 1.8 if major else 0.7, 10 if major else 4), "Gilt", roll=6 * index)
    for label, degrees, length, width in (("Hour", -55, 27, 3.5), ("Minute", 60, 37, 1.8)):
        angle = math.radians(degrees)
        solid(dial, label, "Cube",
              (-7, length / 2 * math.sin(angle), HEIGHT + length / 2 * math.cos(angle)),
              (2, width, length), "Gilt", roll=degrees)
    solid(dial, "Pivot", "Sphere", (-8, 0, HEIGHT), (7, 8, 8), "Brass")

    rig = "04 Lighting"
    for label, location, size, lumens, tint in (
        ("Warm key", (-218, -210, 325), (165, 110), 13600, (1.0, 0.78, 0.54)),
        ("Cool fill", (-155, 225, 211), (115, 165), 6100, (0.54, 0.72, 1.0)),
        ("High rim", (105, 34, 309), (110, 55), 9800, (1.0, 0.58, 0.24)),
    ):
        actors.append(dict(group=rig, label=label, kind="RectLight", cm=location,
                           target_cm=center, size_cm=size, lumens=lumens, linear_rgb=tint))
    actors.append(dict(group="05 Camera", label="Gallery - 30 mm", kind="CineCameraActor",
                       cm=to_unreal((-0.18, 1.5, 6.48)), target_cm=center,
                       sensor_mm=(36, 20.25), focal_mm=30, f_stop=5.6))

    return {
        "schema": 1, "level": LEVEL, "units": "cm",
        "from_y_up_m": "UE(x,y,z) = 100 * (-z,x,y)",
        "marker": {"label": MARKER, "center_cm": center, "bounds_cm": [8, DIAMETER, DIAMETER]},
        "groups": dict(Counter(a["group"] for a in actors)),
        "finishes": FINISHES, "actors": actors,
    }
