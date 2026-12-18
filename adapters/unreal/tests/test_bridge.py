"""Standard-library contract tests. The editor is never launched here."""

from contextlib import redirect_stderr, redirect_stdout
import io
import json
import os
from pathlib import Path
import runpy
import sys
import tempfile
from types import SimpleNamespace
import unittest
from unittest.mock import Mock, patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import bridge
import gallery


class BridgeTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.base = Path(temp.name).resolve()
        self.out = self.base / "scratch project"
        guard = patch.object(bridge.subprocess, "Popen", side_effect=AssertionError("Unexpected launch"))
        self.addCleanup(guard.stop)
        guard.start()

    def invoke(self, *args, ok=True):
        stdout, stderr = io.StringIO(), io.StringIO()
        with redirect_stdout(stdout), redirect_stderr(stderr):
            status = bridge.main([str(arg) for arg in args])
        self.assertEqual(status, 0 if ok else 1, stderr.getvalue())
        return json.loads((stdout if ok else stderr).getvalue())

    def test_default_is_a_read_only_deterministic_plan(self):
        with patch.object(bridge, "discover", side_effect=AssertionError("Discovery in plan")):
            self.assertEqual(self.invoke(), self.invoke("plan"))
            plan = self.invoke("plan", "--full")
        self.assertFalse(plan["launched"])
        self.assertEqual(plan["level"], "/Game/Astra/Gallery")
        self.assertEqual(sum(plan["groups"].values()), len(plan["actors"]))
        self.assertEqual(len({a["label"] for a in plan["actors"]}), len(plan["actors"]))
        self.assertEqual({a["finish"] for a in plan["actors"] if "finish" in a}, set(plan["finishes"]))
        self.assertEqual(sum(a["kind"] == "RectLight" for a in plan["actors"]), 3)
        self.assertEqual(sum(a["kind"] == "CineCameraActor" for a in plan["actors"]), 1)
        self.assertTrue(all(a["target_cm"] == plan["marker"]["center_cm"]
                            for a in plan["actors"] if "target_cm" in a))

    def test_basis_and_dial(self):
        self.assertEqual(gallery.to_unreal((1, 2, -3)), [300, 100, 200])
        plan = gallery.scene()
        dial = next(a for a in plan["actors"] if a["label"] == plan["marker"]["label"])
        self.assertEqual(dial["size_cm"], (100, 100, 8))
        self.assertEqual(dial["pitch"], 90)
        self.assertEqual(plan["marker"]["bounds_cm"], [8, 100, 100])

    def test_discovery_reads_version_and_requires_both_plugins(self):
        engine = self.base / "UE_5.9/Engine"
        executable = engine / "Binaries" / bridge.BINARIES[sys.platform][0]
        executable.parent.mkdir(parents=True)
        executable.touch(mode=0o755)
        (engine / "Build").mkdir()
        build = engine / "Build/Build.version"
        build.write_text('{"MajorVersion":5,"MinorVersion":9}')
        with patch.object(bridge, "installations", return_value=[engine.parent]):
            self.assertEqual(self.invoke("discover")["editors"], [])
            for folder, plugin in zip(("Experimental", "Editor"), bridge.PLUGINS):
                manifest = engine / "Plugins" / folder / plugin / (plugin + ".uplugin")
                manifest.parent.mkdir(parents=True)
                manifest.touch()
            self.assertEqual(self.invoke("discover")["editors"],
                             [{"path": str(executable), "version": "5.9", "glb_exporter": False}])
            error = self.invoke("build", "--out", self.out, "--run", "--glb", ok=False)
            self.assertIn("GLTFExporter", error["error"])
            self.assertFalse(self.out.exists())
            build.write_text('{"MajorVersion":4,"MinorVersion":27}')
            self.assertEqual(self.invoke("discover")["editors"], [])

    def test_scaffold_without_an_engine_or_launch(self):
        with patch.object(bridge, "discover", return_value=[]):
            result = self.invoke("build", "--out", self.out, "--glb")
        self.assertFalse(result["launched"])
        self.assertEqual(result["status"], "scaffolded")
        descriptor = json.loads((self.out / bridge.PROJECT).read_text())
        self.assertNotIn("Modules", descriptor)
        self.assertTrue(descriptor["DisableEnginePluginsByDefault"])
        plugins = {p["Name"] for p in descriptor["Plugins"] if p["Enabled"]}
        self.assertTrue(set(bridge.PLUGINS + ("GLTFExporter",)) <= plugins)
        self.assertTrue((self.out / "Scripts/materialize.py").is_file())
        self.assertEqual(list((self.out / "Content").iterdir()), [])
        self.assertFalse((self.out / "Work").exists())
        self.assertIn("bRunPipInstallOnStartup=False", (self.out / "Config/DefaultEngine.ini").read_text())

    def test_refuses_overwrites_nested_projects_repositories_and_flags(self):
        self.out.mkdir()
        marker = self.out / "Keep.UPROJECT"
        marker.write_text("untouched")
        repo = self.base / "repo"
        (repo / ".git").mkdir(parents=True)
        for bad in (self.out, self.out / "other", marker, repo / "child",
                    self.base / "Gallery.uproject", self.base / "name -run=bad", self.base / "../other"):
            with self.subTest(bad=bad):
                self.invoke("build", "--out", bad, ok=False)
        self.assertEqual(marker.read_text(), "untouched")
        self.assertEqual(list(self.out.iterdir()), [marker])

    @unittest.skipIf(os.name == "nt", "Creating symlinks can require privileges on Windows")
    def test_refuses_broken_symlinks_and_symlinked_project_parents(self):
        self.out.symlink_to(self.base / "missing")
        self.invoke("build", "--out", self.out, ok=False)
        self.assertFalse((self.base / "missing").exists())
        project = self.base / "project"
        project.mkdir()
        (project / "Old.uproject").touch()
        alias = self.base / "alias"
        alias.symlink_to(project)
        self.invoke("build", "--out", alias / "new", ok=False)
        self.assertFalse((project / "new").exists())

    def test_launch_requires_one_editor_and_strict_disk_reserve(self):
        for editors in ([], [{}, {}]):
            with patch.object(bridge, "discover", return_value=editors):
                self.invoke("build", "--run", "--out", self.out, ok=False)
        with patch.object(bridge, "discover", return_value=[{"version": "5.9"}]), \
                patch.object(bridge.shutil, "disk_usage", return_value=SimpleNamespace(free=bridge.RESERVE)):
            error = self.invoke("build", "--run", "--out", self.out, ok=False)
            self.assertIn("8 GiB", error["error"])
        self.assertFalse(self.out.exists())

    def test_rejects_abbreviated_launch_and_arbitrary_executables(self):
        with redirect_stderr(io.StringIO()), self.assertRaises(SystemExit):
            bridge.main(["build", "--out", str(self.out), "--ru"])
        self.invoke("build", "--out", self.out, "--editor", sys.executable, "--run", ok=False)
        self.assertFalse(self.out.exists())

    def test_watchdog_stops_only_the_started_process_group(self):
        self.out.mkdir()
        child = Mock(pid=12345)
        child.poll.return_value = None
        with patch.object(bridge.subprocess, "Popen", return_value=child), \
                patch.object(bridge.os, "killpg", create=True) as stop_group, \
                patch.object(bridge, "check_disk"), patch.object(bridge, "TIMEOUT", 0):
            with self.assertRaisesRegex(RuntimeError, "exceeded"):
                bridge.run_editor(self.out, {"path": "trusted editor"})
            if os.name == "posix":
                stop_group.assert_called_once_with(child.pid, bridge.signal.SIGKILL)
            else:
                child.kill.assert_called_once()
            child.wait.assert_called_once()

    def test_command_and_environment_are_scoped(self):
        self.out.mkdir()
        cmd = bridge.command(self.out, {"path": "trusted editor"})
        self.assertEqual(cmd[1], str(self.out / bridge.PROJECT))
        self.assertIn("-script=" + (self.out / "Scripts/materialize.py").as_posix(), cmd)
        for flag in ("-nullrhi", "-NoShaderCompile", "-DisablePipInstall", "-nop4",
                     "-run=pythonscript", "-NoZenAutoLaunch", "-DDC=AstraScratch"):
            self.assertIn(flag, cmd)
        with patch.dict(os.environ, {"UE_PYTHONPATH": "foreign", "SAMPLE_SECRET": "hidden"}):
            child = bridge.child_environment(self.out)
        self.assertNotIn("UE_PYTHONPATH", child)
        self.assertNotIn("SAMPLE_SECRET", child)
        self.assertEqual(Path(child["HOME"]), self.out / "Work")

    def test_embedded_guard_rejects_wrong_project_and_existing_content(self):
        bridge.scaffold(self.out, gallery.scene(), None)
        script = self.out / "Scripts/materialize.py"
        paths = SimpleNamespace(convert_relative_path_to_full=str,
                                get_project_file_path=lambda: self.base / "other.uproject")
        system = SimpleNamespace(get_command_line=lambda: "-run=pythonscript")
        with patch.dict(sys.modules, {"unreal": SimpleNamespace(Paths=paths, SystemLibrary=system)}):
            with self.assertRaisesRegex(RuntimeError, "Wrong project"):
                runpy.run_path(str(script))
            paths.get_project_file_path = lambda: self.out / bridge.PROJECT
            (self.out / "Content/Keep.umap").touch()
            with self.assertRaisesRegex(RuntimeError, "existing content"):
                runpy.run_path(str(script))
        self.assertFalse((self.out / "build.started").exists())

    def test_exit_code_alone_does_not_prove_a_valid_level(self):
        plan = gallery.scene()
        self.out.mkdir()
        with self.assertRaisesRegex(RuntimeError, "package"):
            bridge.verify(self.out, plan)
        assets = self.out / "Content/Astra"
        (assets / "Finishes").mkdir(parents=True)
        (assets / "Gallery.umap").write_bytes(b"fixture")
        for name in plan["finishes"]:
            (assets / f"Finishes/M_{name}.uasset").write_bytes(b"fixture")
        report = dict(level=plan["level"], reloaded=True, actors_checked=len(plan["actors"]),
                      finishes_checked=len(plan["finishes"]), marker=plan["marker"].copy())
        receipt = self.out / "measurements.json"
        receipt.write_text(json.dumps(report))
        self.assertEqual(bridge.verify(self.out, plan), report)
        for wrong in ([8, 100, 99], [8, 100, float("nan")], None):
            report["marker"]["bounds_cm"] = wrong
            receipt.write_text(json.dumps(report))
            with self.assertRaisesRegex(RuntimeError, "bounds_cm"):
                bridge.verify(self.out, plan)
