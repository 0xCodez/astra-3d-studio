"""Camera, walnut tabletop and studio cards for the Meridian close-up."""

from math import cos, radians, sin

import bpy
from mathutils import Quaternion, Vector

from finishes import Finish, base_material
from turning import AXIS_HEIGHT, MM, Part

LENS_MM = 75.0
SENSOR_MM = 36.0
F_STOP = 24.0
EXPOSURE_EV = -2.92
SEED = 701
FOCUS_MM = (0, 1, AXIS_HEIGHT)
DISTANCE_MM = 350.0
AZIMUTH = radians(34.0)
ELEVATION = radians(13.5)
ROLL = radians(1.5)
OFF_AXIS_MM = (30.6, 5.0, 0)
# Positions and dimensions in mm. Each light size uses local X and Y.
# The desk reflects the low card into the flat face of the scale.
LIGHTS = (
    ("Window", (-162, -44, 158), (0, 16, 47), (155, 65), 5.3, (1.0, 0.735, 0.47), -25),
    ("Low card", (-177, -118, 45), (0, 0, 46), (116, 20), 0.52, (1.0, 0.795, 0.49), -29),
    ("Rim", (-31, 176, 141), (0, 56, 56), (199, 34), 4.0, (0.27, 0.585, 1.0), 12),
    ("Kicker", (121, 69, 185), (25, 62, 42), (124, 23), 1.52, (1.0, 0.66, 0.345), 68),
    ("Fill", (129, -137, 129), (0, 33, 47), (155, 112), 0.51, (0.66, 0.819, 1.0), 40),
    ("Grip return", (227, -19, 52), (26, 59, 43), (108, 115), 0.95, (1.0, 0.734, 0.477), 4),
    ("Skylight", (-190, -110, 114), (0, 0, 46), (144, 81), 1.88, (0.28, 0.67, 1.0), -35),
    ("Coating", (-73, -158, 90), (0, 0, 46), (56, 6), 0.26, (0.41, 0.84, 1.0), -42),
)


def link(collection, data):
    obj = bpy.data.objects.new(data.name, data)
    collection.objects.link(obj)
    return obj


def camera(scene, collection):
    data = bpy.data.cameras.new("Macro")
    data.lens = LENS_MM
    data.sensor_fit = "HORIZONTAL"
    data.sensor_width = SENSOR_MM
    data.clip_start = 0.01
    data.clip_end = 10
    data.dof.use_dof = True
    data.dof.aperture_fstop = F_STOP
    data.dof.aperture_blades = 9
    data.dof.focus_distance = DISTANCE_MM * MM
    obj = link(collection, data)
    backward = Vector((sin(AZIMUTH) * cos(ELEVATION), -cos(AZIMUTH) * cos(ELEVATION),
                       sin(ELEVATION)))
    rotation = (-backward).to_track_quat("-Z", "Y") @ Quaternion((0, 0, 1), ROLL)
    framing = rotation @ Vector(OFF_AXIS_MM)
    obj.location = (Vector(FOCUS_MM) + framing + backward * DISTANCE_MM) * MM
    obj.rotation_euler = rotation.to_euler()
    scene.camera = obj
    # A 15 cm subject disappears at the default grid scale. Store a usable
    # opening view in the .blend even when the file is built in background.
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != "VIEW_3D":
                continue
            space = area.spaces.active
            space.clip_start = MM
            space.region_3d.view_location = Vector((0, 60, AXIS_HEIGHT)) * MM
            space.region_3d.view_distance = DISTANCE_MM * MM
            space.region_3d.view_rotation = rotation
            if screen.name == "Layout":
                space.camera = obj
                space.region_3d.view_perspective = "CAMERA"
                space.shading.color_type = "MATERIAL"
                space.overlay.show_overlays = False


def build_bench(scene, collection, materials):
    desk = Part(collection, materials["walnut"], "Set / Oiled walnut")
    desk.add([(x, y, -AXIS_HEIGHT) for x, y in (
        (-2000, -2000), (2000, -2000), (2000, 2000), (-2000, 2000)
    )], [(0, 1, 2, 3)])
    desk.finish()
    camera(scene, collection)
    world = bpy.data.worlds.new("Studio ambient")
    scene.world = world
    if not world.node_tree:
        world.use_nodes = True
    background = world.node_tree.nodes.get("Background")
    background.inputs["Color"].default_value = (0.115, 0.149, 0.19, 1)
    background.inputs["Strength"].default_value = 0.25
    for name, location, target, size, power, color, roll in LIGHTS:
        data = bpy.data.lights.new(name, "AREA")
        data.shape = "ELLIPSE" if name == "Skylight" else "RECTANGLE"
        data.size = size[0] * MM
        data.size_y = size[1] * MM
        data.energy = power
        data.color = color
        obj = link(collection, data)
        obj.location = Vector(location) * MM
        facing = (Vector(target) - Vector(location)).to_track_quat("-Z", "Y")
        obj.rotation_euler = (facing @ Quaternion((0, 0, 1), radians(roll))).to_euler()
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - Medium High Contrast"
    scene.view_settings.exposure = EXPOSURE_EV
    bpy.context.view_layer.update()


def breakdown(scene, wire=False):
    """Override after saving the editable scene. Keep the camera fixed."""
    scene.camera.data.dof.use_dof = False
    if not wire:
        plaster = base_material(Finish("Plaster", (0.36, 0.333, 0.30), 0.0, 0.71))
        bpy.context.view_layer.material_override = plaster
        return
    # In this diagnostic only, lift out the glass so the iris is legible.
    # Cycles shows its triangulated render mesh, including the quad splits.
    scene.view_settings.exposure = 0
    for obj in scene.objects:
        if obj.type != "MESH":
            continue
        if obj.name in {"Set / Oiled walnut", "01 / Crown element"}:
            obj.hide_render = True
        accent = obj.name.startswith(("01 / Eleven", "02 / Maker", "03 / Lampblack",
                                      "03 / Vermilion", "05 / Distance and"))
        obj.color = (1.0, 0.52, 0.185, 1) if accent else (0.31, 0.62, 0.81, 1)
    ambient = scene.world.node_tree.nodes.get("Background")
    ambient.inputs["Color"].default_value = (0.012, 0.027, 0.049, 1)
    material = base_material(Finish("Blueprint", (0.0, 0.0, 0.0), 0.0, 1.0))
    tree = material.node_tree
    edges = tree.nodes.new("ShaderNodeWireframe")
    edges.use_pixel_size = True
    edges.inputs["Size"].default_value = 0.67
    ink = tree.nodes.new("ShaderNodeObjectInfo")
    mix = tree.nodes.new("ShaderNodeMixRGB")
    mix.inputs[1].default_value = (0.008, 0.019, 0.032, 1)
    tree.links.new(ink.outputs["Color"], mix.inputs[2])
    tree.links.new(edges.outputs[0], mix.inputs[0])
    emission = tree.nodes.new("ShaderNodeEmission")
    tree.links.new(mix.outputs["Color"], emission.inputs["Color"])
    tree.links.new(emission.outputs[0], tree.nodes.get("Material Output").inputs["Surface"])
    bpy.context.view_layer.material_override = material
