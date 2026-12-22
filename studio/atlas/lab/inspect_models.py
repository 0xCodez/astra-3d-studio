"""Inspect one static teaching asset in a new Blender scene.

blender --factory-startup -b --python-exit-code 1 -P studio/atlas/lab/inspect_models.py -- atlas --render
Omit --render for a fast import, topology and dimension check. Blender 5.3.
"""
import argparse
import json
import sys
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

HERE = Path(__file__).resolve().parents[1]
VIEWS = {
    "atlas": ((45, -67, 24), (0, -0.01, 1)),
    "skiff": ((-0.43, -1, 0.55), (0, -0.01, 1)),
}


# Object count, triangles and XYZ bounds after Y-up to Z-up conversion.
EXPECTED = {
    "atlas": (18, 268260, (33.2824, 44.234, 11.0982)),
    "skiff": (1, 99806, (5.8965, 1.1384, 1.1744)),
}


def build(name):
    scene = bpy.data.scenes.new(name.title() + " | shape study")
    bpy.context.window.scene = scene
    path = HERE / "models" / (name + ".glb")
    if bpy.ops.import_scene.gltf(filepath=str(path)) != {"FINISHED"}:
        raise ValueError("Could not import " + str(path))
    bpy.context.view_layer.update()
    parts = [obj for obj in scene.objects if obj.type == "MESH"]
    if not parts or scene.camera:
        raise ValueError("Expected a model without a camera")
    positions, triangles = [], 0
    for obj in parts:
        mesh = obj.data
        coords = np.empty(3 * len(mesh.vertices), np.float32)
        mesh.vertices.foreach_get("co", coords)
        matrix = np.asarray(obj.matrix_world)
        world = coords.reshape(-1, 3) @ matrix[:3, :3].T + matrix[:3, 3]
        if not world.size or not np.isfinite(world).all():
            raise ValueError(obj.name + " has missing or invalid vertices")
        positions.append(world)
        mesh.calc_loop_triangles()
        triangles += len(mesh.loop_triangles)
    points = np.concatenate(positions)
    low, high = points.min(axis=0), points.max(axis=0)
    objects, faces, span = EXPECTED[name]
    if (len(parts), triangles) != (objects, faces) or not np.allclose(high - low, span, atol=0.003, rtol=0):
        raise ValueError(f"Unexpected anatomy for {name}: {len(parts)} meshes, {triangles} triangles, {high-low}")
    if name == "skiff" and not parts[0].data.color_attributes:
        raise ValueError("Skiff vertex colour is missing")
    print("STUDY", json.dumps(dict(model=name, meshes=len(parts), triangles=triangles,
                                    xyz_metres=(high - low).astype(float).round(4).tolist())))
    return scene, points, Vector((low + high) * 0.5)


def shoot(scene, points, target, filename, view):
    if filename.exists():
        raise FileExistsError(str(filename))
    # Reframe every angle from the actual projected vertex bounds.
    camera = bpy.data.cameras.new("Inspection camera")
    camera.type = "ORTHO"
    obj = bpy.data.objects.new(camera.name, camera)
    scene.collection.objects.link(obj)
    scene.camera = obj
    diameter = float(np.ptp(points, axis=0).max())
    axis = Vector(view).normalized()
    obj.rotation_euler = (-axis).to_track_quat("-Z", "Y").to_euler()
    local = (points - np.asarray(target)) @ np.asarray(obj.rotation_euler.to_matrix())
    mid = (local.max(0) + local.min(0)) / 2
    obj.location = target + axis * diameter * 2.5 + obj.rotation_euler.to_matrix() @ Vector(mid)
    width, height = np.ptp(local[:, :2], axis=0)
    camera.ortho_scale = max(width, height * 16 / 9) * 1.12
    camera.clip_end = 5 * diameter
    # Inverse-square compensation gives the skiff and aircraft comparable illumination.
    for i, (offset, strength, tint) in enumerate([
        ((-0.4, -0.8, 1.1), 25, (1.0, 0.89, 0.78)),
        ((0.95, 0.8, 0.7), 36, (0.70, 0.86, 1.0)),
        ((0.8, -0.3, 0.24), 6, (0.85, 0.92, 1.0)),
    ]):
        light = bpy.data.lights.new(f"Softbox {i}", "AREA")
        light.size = diameter * (0.65 if i == 0 else 0.42)
        light.energy = strength * diameter * diameter
        light.color = tint
        lamp = bpy.data.objects.new(light.name, light)
        scene.collection.objects.link(lamp)
        lamp.location = target + Vector(offset) * diameter
        lamp.rotation_euler = (target - lamp.location).to_track_quat("-Z", "Y").to_euler()
    scene.world = bpy.data.worlds.new("Slate")
    scene.world.color = (0.018, 0.027, 0.045)
    scene.render.engine = "CYCLES"
    scene.cycles.samples = 10
    scene.cycles.max_bounces = 3
    scene.cycles.use_denoising = True
    scene.render.resolution_percentage = 100
    scene.render.resolution_x, scene.render.resolution_y = 1536, 864
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.quality = 95
    scene.render.filepath = str(filename)
    bpy.ops.render.render(write_still=True, scene=scene.name)


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("name", choices=VIEWS)
    parser.add_argument("--render", action="store_true")
    parser.add_argument("--top", action="store_true")
    parser.add_argument("--out", type=Path, default=Path("renders/atlas-study"))
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else [])
    data = build(args.name)
    if args.render:
        args.out.mkdir(parents=True, exist_ok=True)
        filename = args.name + ("-top" if args.top else "-three-quarter") + ".jpg"
        shoot(*data, (args.out / filename).resolve(), VIEWS[args.name][int(args.top)])
