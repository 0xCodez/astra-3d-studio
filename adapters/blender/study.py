"""Build, export and photograph the Meridian study in a fresh directory.

Run from the repository root with Blender's Python interpreter:
    blender --background --factory-startup --python-exit-code 1 \
      --python adapters/blender/study.py -- --out ../meridian-run --qa
"""

import argparse
from array import array
from dataclasses import dataclass
import json
import math
import os
from pathlib import Path
import struct
import sys
from time import perf_counter

import bpy

# Blender does not put a --python script's directory on the module path.
sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))

import bench
from finishes import PALETTE, base_material, materials
from instrument import build_instrument


@dataclass(frozen=True)
class Budget:
    width: int
    samples: int
    seconds: int
    threshold: float


BEAUTY = {
    "qa": Budget(720, 8, 35, 0.08),
    "standard": Budget(1200, 28, 135, 0.036),
    "publish": Budget(1800, 80, 390, 0.017),
}
CLAY = Budget(1440, 20, 100, 0.035)
WIRE = Budget(1440, 32, 95, 0)
THREAD_CAP = 3


def arguments():
    parser = argparse.ArgumentParser(
        prog="study.py --", allow_abbrev=False,
        description="Build the Meridian lens, export a GLB and render on CPU.")
    parser.add_argument("--out", required=True, metavar="NEW_DIRECTORY",
                        help="Fresh output directory. Existing paths are refused.")
    modes = parser.add_mutually_exclusive_group()
    modes.add_argument("--qa", action="store_true", help="Fast 720 by 480 proof.")
    modes.add_argument("--publish", action="store_true",
                       help="1800 by 1200 beauty plus clay and wire images. Stays local.")
    parser.add_argument("--breakdown", action="store_true",
                        help="Also render clay and wire for a QA or standard run.")
    if "--" not in sys.argv:
        parser.error("Pass script options after Blender's -- separator.")
    boundary = sys.argv.index("--")
    options = parser.parse_args(sys.argv[boundary + 1:])
    if not bpy.app.background or "--factory-startup" not in sys.argv[:boundary] or bpy.data.filepath:
        parser.error("Use --background --factory-startup without an input .blend file.")
    if bpy.app.version < (4, 5, 0):
        parser.error("Use a Blender build from 4.5 LTS onward with Cycles and glTF support.")
    if not options.out.strip():
        parser.error("--out must name a new directory.")
    directory = Path(os.path.abspath(os.path.expanduser(options.out)))
    try:
        directory.mkdir(parents=True, mode=0o700, exist_ok=False)
    except FileExistsError:
        parser.error("--out already exists. Choose a fresh directory.")
    except OSError as error:
        parser.error(f"Cannot create --out ({error.strerror}).")
    mode = "qa" if options.qa else "publish" if options.publish else "standard"
    return directory, mode, options.publish or options.breakdown


def configure(scene, threads):
    scene.unit_settings.system = "METRIC"
    scene.unit_settings.scale_length = 1.0
    scene.unit_settings.length_unit = "MILLIMETERS"
    scene.render.engine = "CYCLES"
    scene.render.threads_mode = "FIXED"
    scene.render.threads = threads
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = "JPEG"
    scene.render.image_settings.color_mode = "RGB"
    scene.render.image_settings.quality = 96
    scene.render.use_stamp = False
    scene.render.filepath = "//meridian.jpg"
    cycles = scene.cycles
    cycles.device = "CPU"
    cycles.denoiser = "OPENIMAGEDENOISE"
    if hasattr(cycles, "denoising_use_gpu"):
        cycles.denoising_use_gpu = False
    cycles.seed = bench.SEED
    cycles.use_animated_seed = False
    cycles.max_bounces = 7
    cycles.diffuse_bounces = 2
    cycles.glossy_bounces = 4
    cycles.transmission_bounces = 6
    cycles.caustics_reflective = False
    cycles.caustics_refractive = False
    cycles.sample_clamp_indirect = 6


def quality(scene, budget):
    scene.render.resolution_x = budget.width
    scene.render.resolution_y = budget.width * 2 // 3
    scene.cycles.samples = budget.samples
    scene.cycles.time_limit = budget.seconds
    scene.cycles.use_denoising = budget.threshold > 0
    scene.cycles.use_adaptive_sampling = budget.threshold > 0
    if budget.threshold:
        scene.cycles.adaptive_threshold = budget.threshold
        scene.cycles.adaptive_min_samples = min(12, budget.samples // 2)


def checked(operation, label):
    if "FINISHED" not in operation:
        raise RuntimeError(f"Blender did not complete {label}.")


def inspect_glb(path, collection):
    """Check the binary container, primitive counts and declared metre bounds."""
    with path.open("rb") as stream:
        magic, version, size, length, kind = struct.unpack("<4s4I", stream.read(20))
        if (magic, version, size, kind) != (b"glTF", 2, path.stat().st_size, 0x4E4F534A):
            raise ValueError("Invalid GLB header or file length.")
        document = json.loads(stream.read(length))
        binary_size, binary_type = struct.unpack("<2I", stream.read(8))
        if binary_type != 0x004E4942 or stream.tell() + binary_size != size:
            raise ValueError("Missing or truncated GLB binary chunk.")
    if (len(document["buffers"]) != 1 or "uri" in document["buffers"][0]
            or document.get("images")
            or not 0 <= binary_size - document["buffers"][0]["byteLength"] <= 3):
        raise ValueError("The geometry-only GLB must have a single embedded buffer.")
    for view in document["bufferViews"]:
        if view["buffer"] != 0 or view.get("byteOffset", 0) + view["byteLength"] > binary_size:
            raise ValueError("A GLB view extends outside its buffer.")
    if document.get("cameras") or len(document["meshes"]) != len(collection.objects):
        raise ValueError("GLB export does not match the instrument selection.")
    if "KHR_materials_transmission" not in document.get("extensionsUsed", []):
        raise ValueError("Missing glass transmission in the GLB.")
    if any(key in node for node in document["nodes"]
           for key in ("translation", "rotation", "scale", "matrix")):
        raise ValueError("Bake transforms before comparing mesh bounds.")
    minimum = [math.inf] * 3
    maximum = [-math.inf] * 3
    triangles = 0
    for mesh in document["meshes"]:
        for primitive in mesh["primitives"]:
            if primitive.get("mode", 4) != 4 or "material" not in primitive:
                raise ValueError("Expected material-bearing triangles.")
            indices = document["accessors"][primitive["indices"]]
            points = document["accessors"][primitive["attributes"]["POSITION"]]
            if not indices["count"] or indices["count"] % 3 or not points["count"]:
                raise ValueError("An exported primitive is empty or incomplete.")
            triangles += indices["count"] // 3
            for axis in range(3):
                minimum[axis] = min(minimum[axis], points["min"][axis])
                maximum[axis] = max(maximum[axis], points["max"][axis])
    # The lathe bakes coordinates into each mesh. Blender XYZ becomes glTF
    # X, Z, -Y. Check the exported asset against the source to one micrometre.
    bounds = [(x, z, -y) for obj in collection.objects for x, y, z in obj.bound_box]
    for axis, values in enumerate(zip(*bounds)):
        if not (math.isclose(min(values), minimum[axis], abs_tol=1e-6)
                and math.isclose(max(values), maximum[axis], abs_tol=1e-6)):
            raise ValueError("The source and GLB bounding boxes disagree.")
    expected = sum(len(obj.data.loop_triangles) for obj in collection.objects)
    if triangles != expected or abs(minimum[1]) > 1e-6:
        raise ValueError("Unexpected asset units or floor pivot.")
    dimensions = [round((b - a) * 1000, 3) for a, b in zip(minimum, maximum)]
    return {
        "file": path.name, "bytes": size, "meshes": len(document["meshes"]),
        "triangles": triangles, "materials": len(document["materials"]),
        "extensions": document.get("extensionsUsed", []),
        "axes": "glTF XYZ, Y up", "dimensions_mm": dimensions,
        "min_m": minimum, "max_m": maximum,
    }


def export_glb(path, collection, surfaces):
    """Use plain Principled proxies so a procedural socket is never guessed."""
    simple = {surfaces[key]: base_material(finish, " / PBR")
              for key, finish in PALETTE.items() if surfaces[key].users}
    originals = {}
    try:
        for obj in bpy.context.scene.objects:
            obj.select_set(False)
        for obj in collection.objects:
            originals[obj] = obj.data.materials[0]
            obj.data.materials[0] = simple[originals[obj]]
            obj.select_set(True)
        checked(bpy.ops.export_scene.gltf(
            filepath=str(path), export_format="GLB", use_selection=True, export_yup=True,
            export_materials="EXPORT", export_normals=True, export_texcoords=False,
            export_animations=False, export_lights=False, export_cameras=False,
        ), "GLB export")
    finally:
        for obj, original in originals.items():
            obj.data.materials[0] = original
            obj.select_set(False)
        for proxy in simple.values():
            bpy.data.materials.remove(proxy)
    return inspect_glb(path, collection)


def inspect_jpeg(path, width, height):
    """Sample the actual display-referred JPEG, not the linear render buffer."""
    image = bpy.data.images.load(str(path), check_existing=False)
    try:
        if tuple(image.size) != (width, height):
            raise ValueError("Rendered size differs from the preset.")
        image.colorspace_settings.name = "Non-Color"
        pixels = array("f", [0.0]) * len(image.pixels)
        image.pixels.foreach_get(pixels)
        step = max(1, width // 160)
        luma = []
        white = 0
        for y in range(step // 2, height, step):
            for x in range(step // 2, width, step):
                i = (y * width + x) * image.channels
                red, green, blue = pixels[i:i+3]
                luma.append(0.2126 * red + 0.7152 * green + 0.0722 * blue)
                white += min(red, green, blue) >= 250 / 255
        luma.sort()
        if not luma or luma[-1] - luma[0] < 0.05:
            raise ValueError("The rendered frame is blank or nearly uniform.")
        return {
            "pixels_sampled": len(luma),
            "luma_8bit_p01_p50_p99": [
                round(255 * luma[int(p * (len(luma) - 1))], 1) for p in (0.01, 0.5, 0.99)
            ],
            "all_channels_ge_250_fraction": round(white / len(luma), 6),
        }
    finally:
        bpy.data.images.remove(image)


def render(scene, destination, budget):
    quality(scene, budget)
    start = perf_counter()
    checked(bpy.ops.render.render(), destination.name)
    bpy.data.images["Render Result"].save_render(str(destination), scene=scene)
    seconds = round(perf_counter() - start, 3)
    width, height = scene.render.resolution_x, scene.render.resolution_y
    result = {
        "file": destination.name, "bytes": destination.stat().st_size,
        "resolution_px": [width, height], "sample_cap": budget.samples,
        "sampling_limit_s": budget.seconds, "render_and_save_s": seconds,
        "exposure_ev": round(scene.view_settings.exposure, 3),
        "depth_of_field": scene.camera.data.dof.use_dof,
        "denoised": scene.cycles.use_denoising,
        **inspect_jpeg(destination, width, height),
    }
    print(f"Rendered {destination.name} in {seconds:g} seconds.", flush=True)
    return result


def main():
    started = perf_counter()
    directory, mode, breakdown = arguments()
    threads = min(THREAD_CAP, bpy.context.scene.render.threads, os.cpu_count() or 1)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    configure(scene, threads)
    quality(scene, BEAUTY[mode])
    model = bpy.data.collections.new("Meridian No. 7")
    studio = bpy.data.collections.new("Studio")
    scene.collection.children.link(model)
    scene.collection.children.link(studio)
    surfaces = materials()
    build_instrument(model, surfaces)
    bench.build_bench(scene, studio, surfaces)
    export = export_glb(directory / "meridian.glb", model, surfaces)
    blend = directory / "meridian.blend"
    checked(bpy.ops.wm.save_as_mainfile(filepath=str(blend), compress=True, copy=True,
                                       relative_remap=False), "scene save")
    if not blend.stat().st_size:
        raise ValueError("Empty Blender file.")
    data = scene.camera.data
    report = {
        "schema": 1, "mode": mode, "blender": bpy.app.version_string,
        "engine": "Cycles CPU", "threads": scene.render.threads, "seed": scene.cycles.seed,
        "blend": {"file": blend.name, "bytes": blend.stat().st_size},
        "glb": export,
        "camera": {
            "lens_mm": data.lens, "sensor_mm": data.sensor_width,
            "f_stop": data.dof.aperture_fstop, "focus_m": round(data.dof.focus_distance, 6),
            "position_m_z_up": list(scene.camera.location),
            "rotation_xyz_rad": list(scene.camera.rotation_euler),
            "view": scene.view_settings.view_transform, "look": scene.view_settings.look,
            "exposure_ev": round(scene.view_settings.exposure, 3),
        },
        "lights_w": {light.name: round(light.energy, 4) for light in bpy.data.lights},
        "images": [render(scene, directory / "meridian.jpg", BEAUTY[mode])],
    }
    if breakdown:
        for name, full_budget in (("clay", CLAY), ("wire", WIRE)):
            bench.breakdown(scene, wire=name == "wire")
            budget = Budget(min(full_budget.width, BEAUTY[mode].width),
                            min(full_budget.samples, BEAUTY[mode].samples),
                            min(full_budget.seconds, BEAUTY[mode].seconds), full_budget.threshold)
            report["images"].append(render(scene, directory / f"meridian-{name}.jpg", budget))
    report["total_s"] = round(perf_counter() - started, 3)
    # Write last. Consumers can distinguish complete runs from partial folders.
    with (directory / "measurements.json").open("x", encoding="utf-8") as handle:
        json.dump(report, handle, indent=2, allow_nan=False)
        handle.write("\n")
    print(f"Meridian complete. {export['triangles']:,} GLB triangles, {report['total_s']} s.")


if __name__ == "__main__":
    main()
