"""Exercise the export contract with a small synthetic binary geometry buffer."""

import math
from pathlib import Path
import struct
import sys
import tempfile
import unittest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import interchange


class InterchangeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        (self.root / "Work").mkdir()
        self.source = self.root / "Work/editor.glb"
        self.plan = {
            "marker": {"label": "Bezel"}, "actors": [{"label": "Bezel", "finish": "Brass"}],
            "finishes": {"Brass": [[0.8, 0.6, 0.3], 0.9, 0.25]},
        }
        # A 1 m octahedron's six extrema in local coordinates. Bounds must be
        # computed from POSITION and transforms even if min/max are absent.
        self.binary = struct.pack("<18f", .5, 0, 0, -.5, 0, 0, 0, .5, 0, 0, -.5, 0,
                                  0, 0, .5, 0, 0, -.5)
        self.doc = {
            "scene": 0, "scenes": [{"nodes": [0]}], "cameras": [{}],
            "buffers": [{"byteLength": len(self.binary)}],
            "bufferViews": [{"buffer": 0, "byteLength": len(self.binary)}],
            "accessors": [{"type": "VEC3", "componentType": 5126, "bufferView": 0, "count": 6}],
            "meshes": [{"primitives": [{"attributes": {"POSITION": 0}}]}],
            "nodes": [{"name": "Bezel", "mesh": 0, "scale": [1, .08, 1],
                       "rotation": [0, 0, math.sqrt(.5), math.sqrt(.5)], "translation": [0, 1.5, 0]}],
        }

    def export(self):
        self.source.write_bytes(interchange.encode(self.doc, self.binary))
        return interchange.finish(self.root, self.plan)

    def test_rebinds_finish_preserves_geometry_and_measures_scene_space(self):
        report = self.export()
        self.assertLess(math.dist(report["marker"]["bounds_m"], [1, 1, .08]), 1e-5)
        self.assertEqual(report["marker"]["vertices_checked"], 6)
        doc, binary = interchange.decode(Path(report["path"]).read_bytes())
        self.assertEqual(binary, self.binary)
        self.assertEqual(doc["nodes"][-1]["children"], [0])
        self.assertEqual(doc["materials"][0]["pbrMetallicRoughness"]["metallicFactor"], .9)
        self.assertEqual(doc["meshes"][0]["primitives"][0]["material"], 0)

    def test_wrong_units_block_delivery(self):
        self.doc["nodes"][0]["scale"] = [100, 8, 100]
        with self.assertRaisesRegex(ValueError, "marker dimensions"):
            self.export()
        self.assertFalse((self.root / "Gallery.glb").exists())

    def test_rejects_external_references_and_incomplete_data(self):
        self.doc["buffers"][0]["uri"] = "other.bin"
        with self.assertRaisesRegex(ValueError, "embedded"):
            self.export()
        with self.assertRaises(ValueError):
            interchange.decode(b"glTF")

    def test_final_glb_is_exclusive(self):
        output = self.root / "Gallery.glb"
        output.write_bytes(b"keep")
        with self.assertRaises(FileExistsError):
            self.export()
        self.assertEqual(output.read_bytes(), b"keep")
