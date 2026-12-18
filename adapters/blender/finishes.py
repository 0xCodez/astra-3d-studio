"""Procedural Cycles finishes and their portable metallic/roughness values.

All RGB triples in this module are scene-linear. The GLB keeps the PBR
constants and the mesh detail. Blender adds the submillimetre surface work.
"""

from dataclasses import dataclass

import bpy

from turning import AXIS_HEIGHT, MM


@dataclass(frozen=True)
class Finish:
    name: str
    color: tuple
    metallic: float
    roughness: float
    transmission: float = 0.0


PALETTE = {
    "brass": Finish("Brass - spun", (0.81, 0.48, 0.171), 0.96, 0.32),
    "bright": Finish("Brass - polished", (0.94, 0.68, 0.314), 1.0, 0.155),
    "old": Finish("Brass - oxidised", (0.41, 0.195, 0.056), 0.89, 0.37),
    "bronze": Finish("Bronze - tooth flanks", (0.68, 0.35, 0.09), 0.98, 0.235),
    "nickel": Finish("Nickel - slotted pins", (0.57, 0.55, 0.48), 0.98, 0.255),
    "black": Finish("Blackened steel", (0.023, 0.027, 0.029), 0.84, 0.29),
    "enamel": Finish("Midnight enamel", (0.006, 0.012, 0.016), 0.18, 0.255),
    "ink": Finish("Lampblack infill", (0.005, 0.0028, 0.0018), 0.09, 0.55),
    "gilt": Finish("Pale gold infill", (0.92, 0.695, 0.335), 0.58, 0.315),
    "red": Finish("Vermilion index", (0.59, 0.025, 0.009), 0.16, 0.245),
    "blade": Finish("Blued iris", (0.028, 0.062, 0.076), 0.72, 0.38),
    "well": Finish("Optical flocking", (0.0012, 0.0022, 0.0031), 0.0, 0.91),
    "glass": Finish("Crown glass", (0.72, 0.96, 0.987), 0.0, 0.054, 1.0),
    "rear": Finish("Deep optical coating", (0.004, 0.037, 0.049), 0.46, 0.105),
    "hide": Finish("Grained calfskin", (0.043, 0.0155, 0.0086), 0.0, 0.51),
    "thread": Finish("Waxed flax", (0.40, 0.215, 0.097), 0.0, 0.65),
    "walnut": Finish("Oiled walnut", (0.085, 0.032, 0.013), 0.0, 0.365),
}


def base_material(finish, suffix=""):
    material = bpy.data.materials.new(finish.name + suffix)
    if not material.node_tree:  # Blender 4.x starts with an empty node tree.
        material.use_nodes = True
    material.diffuse_color = (*finish.color, 1)
    material.metallic = finish.metallic
    material.roughness = finish.roughness
    shader = material.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = material.diffuse_color
    shader.inputs["Metallic"].default_value = finish.metallic
    shader.inputs["Roughness"].default_value = finish.roughness
    shader.inputs["Transmission Weight"].default_value = finish.transmission
    if finish.transmission:
        shader.inputs["IOR"].default_value = 1.52
    return material


class Surface:
    """Small graph vocabulary shared by the bench, wrap and turned metal."""

    def __init__(self, material):
        self.tree = material.node_tree
        self.shader = self.tree.nodes.get("Principled BSDF")
        self.shader.location = (650, 280)
        self.tree.nodes.get("Material Output").location = (980, 280)
        # Object space is common across the instrument, in metres about its foot.
        coords = self.node("TexCoord", "Part coordinates", -1480, 120)
        self.xyz = self.vector("MULTIPLY_ADD", coords.outputs["Object"],
                               (1000, 1000, 1000), -1260, 120, (0, 0, -AXIS_HEIGHT))

    def node(self, kind, label, x, y):
        node = self.tree.nodes.new("ShaderNode" + kind)
        node.label = label
        node.location = (x, y)
        return node

    def connect(self, source, target):
        self.tree.links.new(source, target)

    def vector(self, operation, source, factor, x, y, offset=None):
        node = self.node("VectorMath", operation.replace("_", " ").title(), x, y)
        node.operation = operation
        self.connect(source, node.inputs[0])
        node.inputs[1].default_value = factor
        if offset is not None:
            node.inputs[2].default_value = offset
        return node.outputs[0]

    def noise(self, coords, frequency, detail, x, y, distortion=0.0):
        node = self.node("TexNoise", f"{frequency:g} per mm", x, y)
        self.connect(coords, node.inputs["Vector"])
        node.inputs["Scale"].default_value = frequency
        node.inputs["Detail"].default_value = detail
        node.inputs["Distortion"].default_value = distortion
        return node.outputs["Fac"]

    def ramp(self, source, stops, x, y, label):
        node = self.node("ValToRGB", label, x, y)
        elements = node.color_ramp.elements
        for i, (position, value) in enumerate(stops):
            stop = elements[i] if i < 2 else elements.new(position)
            stop.position = position
            rgb = (value,) * 3 if isinstance(value, float) else value
            stop.color = (*rgb, 1)
        self.connect(source, node.inputs["Fac"])
        return node.outputs["Color"]

    def mix(self, first, second, weight, x, y, label):
        node = self.node("MixRGB", label, x, y)
        node.inputs[0].default_value = weight
        self.connect(first, node.inputs[1])
        self.connect(second, node.inputs[2])
        return node.outputs[0]

    def bump(self, height, distance_mm, strength):
        node = self.node("Bump", "Relief in metres", 390, -310)
        node.inputs["Strength"].default_value = strength
        node.inputs["Distance"].default_value = distance_mm * MM
        self.connect(height, node.inputs["Height"])
        self.connect(node.outputs["Normal"], self.shader.inputs["Normal"])

    def brass(self, finish):
        oxidation = self.noise(self.xyz, 0.176, 4.0, -960, 550, 0.45)
        scuffs = self.vector("MULTIPLY", self.xyz, (0.54, 5.8, 0.54), -980, 60)
        grain = self.noise(scuffs, 1.22, 2.5, -755, 50)
        mottling = self.mix(oxidation, grain, 0.35, -500, 520, "Weathering")
        tint = finish.color
        bright = tuple(min(1, c * 1.15) for c in tint)
        brown = tuple(c * k for c, k in zip(tint, (0.33, 0.265, 0.24)))
        color = self.ramp(mottling, [(0.28, brown), (0.48, tint), (0.68, bright)],
                          -235, 550, "Worn alloy")
        self.connect(color, self.shader.inputs["Base Color"])
        rough = finish.roughness
        wear = self.ramp(mottling, [(0.29, rough + 0.18), (0.67, rough - 0.075)],
                         -220, 260, "Satin to burnished")
        self.connect(wear, self.shader.inputs["Roughness"])
        rings = self.node("TexWave", "Chuck concentricity", -710, -390)
        rings.wave_type = "RINGS"
        rings.rings_direction = "Y"
        rings.inputs["Scale"].default_value = 2.5
        self.connect(self.xyz, rings.inputs["Vector"])
        turn = self.mix(grain, rings.outputs["Fac"], 0.18, -180, -290, "Tool marks")
        self.bump(turn, 0.014, 0.35)

    def leather(self, finish):
        pores = self.noise(self.xyz, 6.7, 2.0, -920, 650)
        variation = self.noise(self.xyz, 0.105, 4.0, -920, 260)
        cells = self.node("TexVoronoi", "Hide creases", -940, -170)
        cells.feature = "DISTANCE_TO_EDGE"
        cells.inputs["Scale"].default_value = 0.91
        self.connect(self.xyz, cells.inputs["Vector"])
        fibre = self.mix(cells.outputs["Distance"], pores, 0.21, -660, -100, "Pebble")
        height = self.ramp(fibre, [(0.08, 0.015), (0.20, 0.69), (0.46, 0.93)],
                           -440, -60, "Rounded edges")
        tint = self.mix(variation, height, 0.37, -385, 420, "Uneven tanning")
        stops = [(v, tuple(k * c for c in finish.color))
                 for v, k in ((0.29, 0.165), (0.57, 0.87), (0.83, 1.8))]
        self.connect(self.ramp(tint, stops, 5, 510, "Dye"), self.shader.inputs["Base Color"])
        gloss = self.ramp(tint, [(0.31, 0.655), (0.75, 0.405)], 5, 200, "Waxed peaks")
        self.connect(gloss, self.shader.inputs["Roughness"])
        grain = self.mix(height, pores, 0.20, 10, -220, "Fine grain")
        self.bump(grain, 0.154, 0.73)

    def walnut(self):
        rotate = self.node("VectorRotate", "Board angle", -1030, 110)
        rotate.rotation_type = "Z_AXIS"
        rotate.inputs["Angle"].default_value = 0.33
        self.connect(self.xyz, rotate.inputs["Vector"])
        along = self.vector("MULTIPLY", rotate.outputs[0], (0.072, 1.0, 0.32), -810, 160)
        knots = self.noise(along, 0.149, 4.3, -565, 450, 0.85)
        pores = self.noise(along, 2.25, 1.7, -560, -25, 0.16)
        cut = self.mix(knots, pores, 0.30, -280, 300, "Figure and grain")
        color = self.ramp(cut, [
            (0.23, (0.013, 0.0036, 0.0014)), (0.425, (0.045, 0.012, 0.005)),
            (0.515, (0.094, 0.029, 0.009)), (0.69, (0.226, 0.096, 0.03))],
            15, 520, "Heartwood")
        self.connect(color, self.shader.inputs["Base Color"])
        sheen = self.ramp(pores, [(0.27, 0.49), (0.68, 0.335)], 20, 190, "Oil")
        self.connect(sheen, self.shader.inputs["Roughness"])
        self.bump(pores, 0.048, 0.42)


def materials():
    result = {}
    for key, finish in PALETTE.items():
        material = base_material(finish)
        if key in {"brass", "bright", "old", "bronze"}:
            Surface(material).brass(finish)
        elif key == "hide":
            Surface(material).leather(finish)
        elif key == "walnut":
            Surface(material).walnut()
        elif key == "glass":
            shader = material.node_tree.nodes.get("Principled BSDF")
            if "Thin Film Thickness" in shader.inputs:
                shader.inputs["Thin Film Thickness"].default_value = 395.0
                shader.inputs["Thin Film IOR"].default_value = 1.37
        result[key] = material
    return result
