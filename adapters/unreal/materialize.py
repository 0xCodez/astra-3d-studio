"""Unreal PythonScript commandlet entry point, copied into a NEW scratch project."""

import json
import math
from pathlib import Path

import unreal as ue


def require(ok, message):
    if not ok:
        raise RuntimeError(message)


def check_project():
    root = Path(__file__).resolve().parent.parent
    opened = ue.Paths.convert_relative_path_to_full(ue.Paths.get_project_file_path())
    require(Path(opened).resolve() == root / "AstraGallery.uproject",
            "Wrong project. Run bridge.py build with a fresh --out.")
    require("-run=pythonscript" in ue.SystemLibrary.get_command_line().lower(),
            "Only the PythonScript commandlet may build this map.")
    content = root / "Content"
    # Some engine plugins create empty Collections / Developers folders on startup.
    require(content.is_dir() and not content.is_symlink()
            and all(item.name in ("Collections", "Developers") for item in content.iterdir())
            and all(item.is_dir() and not item.is_symlink() for item in content.rglob("*")),
            "Refusing to change a project with existing content.")
    plan = json.loads((root / "Gallery.json").read_text(encoding="utf-8"))
    require(plan["schema"] == 1 and plan["level"] == "/Game/Astra/Gallery",
            "Unexpected gallery plan.")
    # Atomic, one-shot guard even if a previous run failed before the first save.
    (root / "build.started").touch(exist_ok=False)
    return root, plan


def make_material(name, values):
    require(name.isascii() and name.isalpha(), "Invalid finish name")
    rgb, metallic, roughness = values
    graph = ue.MaterialEditingLibrary
    props = ue.MaterialProperty
    tools = ue.AssetToolsHelpers.get_asset_tools()
    material = tools.create_asset("M_" + name, "/Game/Astra/Finishes",
                                  ue.Material, ue.MaterialFactoryNew())
    require(material, f"Could not create {name}")
    for index, (pin, value) in enumerate((
        (props.MP_BASE_COLOR, ue.LinearColor(*rgb)),
        (props.MP_METALLIC, metallic), (props.MP_ROUGHNESS, roughness),
    )):
        kind = ue.MaterialExpressionConstant3Vector if index == 0 else ue.MaterialExpressionConstant
        node = graph.create_material_expression(material, kind, -340, 180 * index)
        node.set_editor_property("constant" if index == 0 else "r", value)
        require(graph.connect_material_property(node, "", pin), f"{name} failed to connect {pin}")
    # Persist the graph. Shader compilation stays disabled during this commandlet.
    assets = ue.get_editor_subsystem(ue.EditorAssetSubsystem)
    require(assets.save_loaded_asset(material, False), f"Could not save {name}")
    return material


def place(actors, spec, meshes, finishes):
    kind = spec["kind"]
    location = ue.Vector(*spec["cm"])
    if "target_cm" in spec:
        rotation = ue.MathLibrary.find_look_at_rotation(location, ue.Vector(*spec["target_cm"]))
        actor_class = {"CineCameraActor": ue.CineCameraActor, "RectLight": ue.RectLight}[kind]
    else:
        rotation = ue.Rotator(roll=spec["roll"], pitch=spec["pitch"], yaw=0)
        actor_class = ue.StaticMeshActor
    actor = actors.spawn_actor_from_class(actor_class, location, rotation)
    require(actor, f"Could not place {spec['label']}")
    actor.set_actor_label(spec["label"])
    actor.set_folder_path("Astra/" + spec["group"])

    if kind == "CineCameraActor":
        camera = actor.get_cine_camera_component()
        film = camera.get_editor_property("filmback")
        film.sensor_width, film.sensor_height = spec["sensor_mm"]
        camera.set_editor_property("filmback", film)
        camera.set_editor_property("current_focal_length", spec["focal_mm"])
        camera.set_editor_property("current_aperture", spec["f_stop"])
        focus = camera.get_editor_property("focus_settings")
        focus.focus_method = ue.CameraFocusMethod.MANUAL
        focus.manual_focus_distance = math.dist(spec["cm"], spec["target_cm"])
        camera.set_editor_property("focus_settings", focus)
    elif kind == "RectLight":
        light = actor.get_component_by_class(ue.RectLightComponent)
        light.set_mobility(ue.ComponentMobility.MOVABLE)
        light.set_intensity_units(ue.LightUnits.LUMENS)
        light.set_intensity(spec["lumens"])
        light.set_light_color(ue.LinearColor(*spec["linear_rgb"]), False)
        light.set_source_width(spec["size_cm"][0])
        light.set_source_height(spec["size_cm"][1])
        light.set_attenuation_radius(1150)
    else:
        mesh = meshes[kind]
        component = actor.get_component_by_class(ue.StaticMeshComponent)
        component.set_static_mesh(mesh)
        component.set_material(0, finishes[spec["finish"]])
        extent = mesh.get_bounds().box_extent
        native_size = (2 * extent.x, 2 * extent.y, 2 * extent.z)
        actor.set_actor_scale3d(ue.Vector(*(d / n for d, n in zip(spec["size_cm"], native_size))))


def check_finish(material, values):
    rgb, metallic, roughness = values
    graph = ue.MaterialEditingLibrary
    pins = ue.MaterialProperty
    color = graph.get_material_property_input_node(material, pins.MP_BASE_COLOR)
    metal = graph.get_material_property_input_node(material, pins.MP_METALLIC)
    rough = graph.get_material_property_input_node(material, pins.MP_ROUGHNESS)
    tint = color.get_editor_property("constant")
    measured = [tint.r, tint.g, tint.b, metal.get_editor_property("r"), rough.get_editor_property("r")]
    require(math.dist(measured, [*rgb, metallic, roughness]) < 1e-5,
            f"Unexpected graph inputs in {material.get_name()}")


def inspect_saved_level(actors, plan):
    # Read back the actual actors after a map reload. Fail if a folder or material was lost.
    found = {a.get_actor_label(): a for a in actors.get_all_level_actors()}
    checked = set()
    for spec in plan["actors"]:
        actor = found[spec["label"]]
        position = actor.get_actor_location()
        require(math.dist([position.x, position.y, position.z], spec["cm"]) < 0.01,
                f"Unexpected position for {spec['label']}")
        require(str(actor.get_folder_path()) == "Astra/" + spec["group"],
                f"Unexpected folder for {spec['label']}")
        if "target_cm" in spec:
            forward = actor.get_actor_forward_vector()
            distance = math.dist(spec["cm"], spec["target_cm"])
            aim = [a + distance * b for a, b in zip(spec["cm"], (forward.x, forward.y, forward.z))]
            require(math.dist(aim, spec["target_cm"]) < 0.01, f"Incorrect aim for {spec['label']}")
        if "finish" in spec:
            component = actor.get_component_by_class(ue.StaticMeshComponent)
            material = component.get_material(0)
            require(material.get_name() == "M_" + spec["finish"],
                    f"Unexpected material on {spec['label']}")
            if spec["finish"] not in checked:
                check_finish(material, plan["finishes"][spec["finish"]])
                checked.add(spec["finish"])
        elif spec["kind"] == "RectLight":
            light = actor.get_component_by_class(ue.RectLightComponent)
            require(light.get_editor_property("intensity") == spec["lumens"]
                    and light.get_editor_property("intensity_units") == ue.LightUnits.LUMENS,
                    "Unexpected light")
        else:
            camera = actor.get_cine_camera_component()
            film = camera.get_editor_property("filmback")
            focus = camera.get_editor_property("focus_settings")
            require(camera.get_editor_property("current_focal_length") == spec["focal_mm"]
                    and [film.sensor_width, film.sensor_height] == spec["sensor_mm"]
                    and abs(focus.manual_focus_distance - distance) < 0.01,
                    "Unexpected camera optics")

    marker = plan["marker"]
    center, extent = found[marker["label"]].get_actor_bounds(False)
    actual = {"center_cm": [center.x, center.y, center.z],
              "bounds_cm": [2 * extent.x, 2 * extent.y, 2 * extent.z]}
    for key, measured in actual.items():
        require(math.dist(measured, marker[key]) < 0.01, f"Marker {key} mismatch {measured}")
    return dict(engine=ue.SystemLibrary.get_engine_version(), level=plan["level"],
                actors_checked=len(plan["actors"]), finishes_checked=len(checked),
                marker=actual, reloaded=True)


def export_gallery(root, actors):
    output = root / "Work/editor.glb"
    require(not output.exists() and not output.is_symlink(), "GLB destination already exists")
    world = ue.get_editor_subsystem(ue.UnrealEditorSubsystem).get_editor_world()
    options = ue.GLTFExportOptions()
    options.set_editor_property("export_uniform_scale", 0.01)
    options.set_editor_property("bake_material_inputs", ue.GLTFMaterialBakeMode.DISABLED)
    options.set_editor_property("texture_image_format", ue.GLTFTextureImageFormat.NONE)
    options.set_editor_property("export_lights", False)  # glTF has no standard rectangular lights.
    options.set_editor_property("export_cameras", True)
    selected = {a for a in actors.get_all_level_actors()
                if isinstance(a, (ue.StaticMeshActor, ue.CineCameraActor))}
    messages = ue.GLTFExporter.export_to_gltf(world, output.as_posix(), options, selected)
    require(messages is not None and output.is_file(), "The engine could not export Gallery.glb")
    require(not messages.errors, f"GLB export errors: {list(messages.errors)}")


def main():
    root, plan = check_project()
    levels = ue.get_editor_subsystem(ue.LevelEditorSubsystem)
    actors = ue.get_editor_subsystem(ue.EditorActorSubsystem)
    require(levels.new_level(plan["level"]), "Could not create the scratch level")
    meshes = {name: ue.load_asset("/Engine/BasicShapes/" + name)
              for name in ("Cube", "Cylinder", "Sphere")}
    finishes = {name: make_material(name, values) for name, values in plan["finishes"].items()}
    for spec in plan["actors"]:
        place(actors, spec, meshes, finishes)
    require(levels.save_current_level(), "Could not save the gallery")
    require(levels.load_level(plan["level"]), "Could not reload the gallery")
    report = inspect_saved_level(actors, plan)
    if plan.get("export_glb"):
        export_gallery(root, actors)
    with (root / "measurements.json").open("x", encoding="utf-8") as output:
        json.dump(report, output, indent=2)
    ue.log("Astra gallery saved and checked")


main()
