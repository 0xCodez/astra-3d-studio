"""Finish this gallery's UE export only. No user-supplied GLB is opened."""

import json
import math
import struct


def decode(data):
    """One JSON chunk and one embedded binary chunk from the editor."""
    if len(data) < 28:
        raise ValueError("Incomplete Unreal glTF export")
    magic, version, size, length, kind = struct.unpack_from("<4sIII4s", data)
    end = 20 + length
    if (magic, version, size, kind) != (b"glTF", 2, len(data), b"JSON") or end + 8 > size:
        raise ValueError("Unexpected Unreal glTF header")
    doc = json.loads(data[20:end])
    binary = data[end + 8:]
    if (struct.unpack_from("<I4s", data, end) != (len(binary), b"BIN\0")
            or len(doc["buffers"]) != 1 or "uri" in doc["buffers"][0] or doc.get("images")
            or not 0 <= len(binary) - doc["buffers"][0]["byteLength"] < 4):
        raise ValueError("Expected a single embedded geometry buffer")
    return doc, binary


def encode(doc, binary):
    header = json.dumps(doc, allow_nan=False, separators=(",", ":")).encode()
    header += b" " * (-len(header) % 4)
    size = 28 + len(header) + len(binary)
    return (struct.pack("<4sIII4s", b"glTF", 2, size, len(header), b"JSON") + header
            + struct.pack("<I4s", len(binary), b"BIN\0") + binary)


def rotate(point, quaternion):
    # q * v * conjugate(q), with glTF's XYZW component order.
    x, y, z, w = quaternion
    a, b, c = point
    i, j, k = y*c - z*b + w*a, z*a - x*c + w*b, x*b - y*a + w*c
    return (a + 2*(y*k - z*j), b + 2*(z*i - x*k), c + 2*(x*j - y*i))


def measure(doc, binary, node, orientation):
    """Read actual POSITION vertices through the marker and gallery transforms."""
    primitive = doc["meshes"][node["mesh"]]["primitives"][0]
    positions = doc["accessors"][primitive["attributes"]["POSITION"]]
    view = doc["bufferViews"][positions["bufferView"]]
    if positions["type"] != "VEC3" or positions["componentType"] != 5126 or "matrix" in node:
        raise ValueError("Expected float positions and separate glTF transforms")
    start = view.get("byteOffset", 0) + positions.get("byteOffset", 0)
    points = []
    for index in range(positions["count"]):
        local = struct.unpack_from("<3f", binary, start + index * view.get("byteStride", 12))
        if not all(math.isfinite(component) for component in local):
            raise ValueError("Non-finite GLB marker vertex")
        scaled = [a * b for a, b in zip(local, node.get("scale", [1, 1, 1]))]
        rotated = rotate(scaled, node.get("rotation", [0, 0, 0, 1]))
        point = [a + b for a, b in zip(rotated, node.get("translation", [0, 0, 0]))]
        points.append(rotate(point, orientation))
    bounds = [max(axis) - min(axis) for axis in zip(*points)]
    center = [(max(axis) + min(axis)) / 2 for axis in zip(*points)]
    if not (math.dist(bounds, [1, 1, 0.08]) < 1e-5 and math.dist(center, [0, 1.5, 0]) < 1e-5):
        raise ValueError(f"Unexpected glTF marker dimensions or position: {bounds} {center}")
    return {"bounds_m": bounds, "center_m": center, "vertices_checked": len(points)}


def finish(root, plan):
    try:
        return finish_gallery(root, plan)
    except (KeyError, IndexError, TypeError, struct.error) as exc:
        raise ValueError(f"Unrecognized gallery export from Unreal: {exc}") from exc


def finish_gallery(root, plan):
    doc, binary = decode((root / "Work/editor.glb").read_bytes())
    scene = doc["scenes"][doc["scene"]]
    nodes = doc["nodes"]
    roots = {nodes[i]["name"]: nodes[i] for i in scene["nodes"]}
    specs = [a for a in plan["actors"] if "finish" in a]
    if len(doc.get("cameras", [])) != 1:
        raise ValueError("Gallery camera missing from the GLB")

    # A NullRHI editor has no shader resources for baking. Recreate the six simple
    # constant PBR finishes and bind by actor label, independent of export order.
    doc["materials"] = [
        dict(name=name, pbrMetallicRoughness=dict(baseColorFactor=[*rgb, 1],
             metallicFactor=metallic, roughnessFactor=roughness))
        for name, (rgb, metallic, roughness) in plan["finishes"].items()
    ]
    slots = {m["name"]: i for i, m in enumerate(doc["materials"])}
    bindings = {}
    for spec in specs:
        mesh = roots[spec["label"]]["mesh"]
        slot = slots[spec["finish"]]
        if bindings.setdefault(mesh, slot) != slot:
            raise ValueError("Exporter combined meshes with distinct finishes")
        for primitive in doc["meshes"][mesh]["primitives"]:
            primitive["material"] = slot

    # Epic maps UE (X,Y,Z) to glTF (X,Z,Y). Rotate +90 degrees about Y so
    # the whole scene, including the camera, returns to the studio's (Y,Z,-X).
    orientation = [0, math.sqrt(0.5), 0, math.sqrt(0.5)]
    nodes.append(dict(name="Astra Gallery", rotation=orientation, children=scene["nodes"]))
    scene["nodes"] = [len(nodes) - 1]
    measured = measure(doc, binary, roots[plan["marker"]["label"]], orientation)
    with (root / "Gallery.glb").open("xb") as output:
        output.write(encode(doc, binary))
    return dict(path=str(root / "Gallery.glb"), marker=measured,
                mesh_nodes=len(specs), finishes=len(slots), cameras=1,
                materials_from_plan=True, lights_included=False)
