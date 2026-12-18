"""Plan a gallery or build it once in an isolated, content-only UE5 project."""

import argparse
import json
import math
import os
from pathlib import Path
import re
import shutil
import signal
import subprocess
import sys
import time

sys.dont_write_bytecode = True
from gallery import LEVEL, scene


HERE = Path(__file__).resolve().parent
PROJECT = "AstraGallery.uproject"
PLUGINS = ("PythonScriptPlugin", "EditorScriptingUtilities")
# Engine defaults needed by the browser, MovieScene Python bindings, FX and animation settings.
# Some UE releases implement these in core and have no separate descriptor.
OPTIONAL_PLUGINS = ("ContentBrowserAssetDataSource", "SequencerScripting", "Cascade", "ACLPlugin")
RESERVE = 8 * 1024**3
TIMEOUT = 180
BINARIES = {
    "darwin": ("Mac/UnrealEditor-Cmd", "Mac/UnrealEditor.app/Contents/MacOS/UnrealEditor"),
    "win32": ("Win64/UnrealEditor-Cmd.exe",),
    "linux": ("Linux/UnrealEditor-Cmd", "Linux/UnrealEditor"),
}


def installations():
    """Look in standard locations only. Never run a binary to query its version."""
    if sys.platform == "darwin":
        bases = [Path("/Users/Shared/Epic Games")]
    elif sys.platform == "win32":
        bases = [Path(os.environ.get("ProgramFiles", "C:/Program Files")) / "Epic Games"]
    else:
        bases = [Path("/opt"), Path.home()]
    for base in bases:
        yield from sorted(base.glob("UE_5.*"))
        yield base / "UnrealEngine"


def check_editor(executable):
    if not executable.is_absolute() or not executable.is_file() or not os.access(executable, os.X_OK):
        raise ValueError("--editor must be an absolute path to an executable Unreal Editor")
    executable = executable.resolve()
    engine = next((p for p in executable.parents if p.name == "Engine"), None)
    if not engine or executable not in [engine / "Binaries" / b for b in BINARIES.get(sys.platform, ())]:
        raise ValueError("Expected the editor under Engine/Binaries for this platform")
    build = json.loads((engine / "Build/Build.version").read_text(encoding="utf-8-sig"))
    if (not isinstance(build, dict) or build.get("MajorVersion") != 5
            or type(build.get("MinorVersion")) is not int):
        raise ValueError("A local Unreal Engine 5 editor is required")
    for folder, plugin in zip(("Experimental", "Editor"), PLUGINS):
        if not (engine / "Plugins" / folder / plugin / (plugin + ".uplugin")).is_file():
            raise ValueError(f"Missing engine plugin {plugin}")
    exporter = engine / "Plugins/Enterprise/GLTFExporter/GLTFExporter.uplugin"
    return {"path": str(executable), "version": f"5.{build['MinorVersion']}",
            "glb_exporter": exporter.is_file()}


def discover():
    editors = []
    for root in installations():
        for binary in BINARIES.get(sys.platform, ()):
            try:
                candidate = check_editor(root / "Engine/Binaries" / binary)
            except (ValueError, OSError):
                continue
            if candidate not in editors:
                editors.append(candidate)
            break
    return editors


def destination(requested):
    # Resolve the parent only. Resolving the last component could follow a broken link.
    if not requested.name or ".." in requested.parts or requested.suffix.lower() == ".uproject":
        raise ValueError("Choose a new scratch directory, never a .uproject path")
    root = requested.parent.resolve(strict=True) / requested.name
    if os.path.lexists(root):
        raise ValueError(f"Destination already exists: {root}. Choose a fresh --out.")
    if re.search(r'[\x00-\x1f"=;]|\s-', str(root)):
        raise ValueError("Use a simple scratch path without quotes, flags or control characters")
    for parent in root.parents:
        if (parent == HERE.parents[1] or (parent / ".git").exists()
                or (parent / "Engine/Build/Build.version").exists()
                or any(p.suffix.lower() == ".uproject" for p in parent.iterdir())):
            raise ValueError("Choose --out outside repositories, UE projects and engine installations")
    return root


def write_new(file, content):
    with file.open("x", encoding="utf-8", newline="\n") as stream:
        stream.write(content)


def scaffold(root, plan, editor):
    root.mkdir(mode=0o700)  # Exclusive creation also protects against competing builds.
    for folder in ("Content", "Config", "Scripts"):
        (root / folder).mkdir()
    descriptor = {
        "FileVersion": 3, "EngineAssociation": editor["version"] if editor else "",
        "Description": "Astra brass gallery", "DisableEnginePluginsByDefault": True,
        "Plugins": ([{"Name": name, "Enabled": True} for name in PLUGINS] +
                    [{"Name": name, "Enabled": True, "Optional": True} for name in OPTIONAL_PLUGINS]),
    }
    if plan.get("export_glb"):
        descriptor["Plugins"].append({"Name": "GLTFExporter", "Enabled": True})
    write_new(root / PROJECT, json.dumps(descriptor, indent=2) + "\n")
    write_new(root / "Gallery.json", json.dumps(plan, indent=2, allow_nan=False) + "\n")
    write_new(root / "Scripts/materialize.py", (HERE / "materialize.py").read_text(encoding="utf-8"))
    # UE 5.8 introduced named cache graphs. Keep the legacy definition for earlier 5.x.
    store = "(Type=Memory,MaxCacheSize=64)"
    minor = int(editor["version"].split(".")[1]) if editor else 8
    graph = ("[DerivedDataCacheGraphs]\nAstraScratch=(AstraLocal)\n"
             f"[DerivedDataCacheStores]\nAstraLocal={store}\n" if minor >= 8
             else f"[AstraScratch]\nRoot={store}\n")
    write_new(root / "Config/DefaultEngine.ini", """[/Script/PythonScriptPlugin.PythonScriptPluginSettings]
bIsolateInterpreterEnvironment=True
bRunPipInstallOnStartup=False
bOfflineOnly=True
bRemoteExecution=False

""" + graph)


def command(root, editor):
    return [editor["path"], str(root / PROJECT), "-run=pythonscript",
            "-script=" + (root / "Scripts/materialize.py").as_posix(),
            "-unattended", "-nullrhi", "-NoShaderCompile", "-nosound", "-nop4",
            "-NoLiveCoding", "-NoCompile", "-DisablePipInstall", "-NoTraceServer",
            "-NoAnalytics", "-NoZenAutoLaunch", "-DDC=AstraScratch", "-DDC-NoDefaultGraph",
            "-UserDir=" + (root / "Work").as_posix(),
            "-PythonPycachePrefix=" + (root / "Work/PyCache").as_posix(),
            "-stdout", "-FullStdOutLogOutput", "-NoCrashDialog", "-NoSplash"]


def child_environment(root):
    # No inherited UE_PYTHONPATH, Python startup scripts, cloud credentials or pip indexes.
    keep = {"PATH", "LANG", "LC_ALL", "LC_CTYPE", "SYSTEMROOT", "WINDIR", "SYSTEMDRIVE",
            "PATHEXT", "COMSPEC", "NUMBER_OF_PROCESSORS", "PROCESSOR_ARCHITECTURE"}
    env = {k: v for k, v in os.environ.items() if k.upper() in keep}
    work = root / "Work"
    work.mkdir()
    for name in ("HOME", "USERPROFILE", "CFFIXED_USER_HOME", "APPDATA", "LOCALAPPDATA",
                 "XDG_CACHE_HOME", "XDG_CONFIG_HOME", "XDG_DATA_HOME", "TMP", "TEMP", "TMPDIR"):
        env[name] = str(work)
    env.update({"PIP_NO_INDEX": "1", "PYTHONDONTWRITEBYTECODE": "1",
                "UE-LocalDataCachePath": str(root / "Saved/AstraDDC"),
                "UE-SharedDataCachePath": "None"})
    return env


def check_disk(directory):
    if shutil.disk_usage(directory).free <= RESERVE:
        raise RuntimeError("Unreal launch requires more than 8 GiB of free space")


def run_editor(root, editor):
    check_disk(root)
    log = root / "commandlet.log"
    with log.open("xb") as stream:
        process = subprocess.Popen(command(root, editor), cwd=root, env=child_environment(root),
                                   stdin=subprocess.DEVNULL, stdout=stream, stderr=subprocess.STDOUT,
                                   start_new_session=(os.name == "posix"))
        try:
            deadline = time.monotonic() + TIMEOUT
            while process.poll() is None:
                check_disk(root)
                if time.monotonic() >= deadline:
                    raise RuntimeError(f"Editor exceeded {TIMEOUT}s. See {log}")
                try:
                    process.wait(timeout=1)
                except subprocess.TimeoutExpired:
                    pass
        finally:
            if process.poll() is None:
                if os.name == "posix":
                    os.killpg(process.pid, signal.SIGKILL)
                else:
                    process.kill()
                process.wait()
    if process.returncode:
        raise RuntimeError(f"Editor exited {process.returncode}. See {log}")


def verify(root, plan):
    packages = [root / "Content/Astra/Gallery.umap"] + [
        root / f"Content/Astra/Finishes/M_{name}.uasset" for name in plan["finishes"]]
    if not all(p.is_file() and p.stat().st_size > 0 for p in packages):
        raise RuntimeError(f"Missing or empty package. See {root / 'commandlet.log'}")
    report = json.loads((root / "measurements.json").read_text(encoding="utf-8"))
    if (not isinstance(report, dict) or report.get("level") != LEVEL or report.get("reloaded") is not True
            or report.get("actors_checked") != len(plan["actors"])
            or report.get("finishes_checked") != len(plan["finishes"])
            or not isinstance(report.get("marker"), dict)):
        raise RuntimeError("The editor did not verify the expected gallery")
    for key in ("center_cm", "bounds_cm"):
        measured = report.get("marker", {}).get(key)
        if (not isinstance(measured, list) or len(measured) != 3
                or not all(type(n) in (int, float) and math.isfinite(n) for n in measured)
                or math.dist(measured, plan["marker"][key]) >= 0.01):
            raise RuntimeError(f"Invalid reloaded marker {key}")
    return report


def build(args, plan):
    root = destination(args.out)
    if args.glb:
        plan["export_glb"] = True
    editors = [check_editor(args.editor)] if args.editor else discover()
    editor = editors[0] if len(editors) == 1 else None
    if args.run:
        if not editor:
            raise ValueError("Select exactly one local Unreal Engine 5 installation with --editor")
        if args.glb and not editor["glb_exporter"]:
            raise ValueError("GLTFExporter is missing. Omit --glb to build the level alone.")
        check_disk(root.parent)
    scaffold(root, plan, editor)
    result = dict(status="scaffolded", launched=False, project=str(root / PROJECT),
                  plan=str(root / "Gallery.json"), level=LEVEL, editor=editor)
    if args.run:
        run_editor(root, editor)
        result.update(status="verified", launched=True, measurements=verify(root, plan),
                      level_file=str(root / "Content/Astra/Gallery.umap"))
        if args.glb:
            import interchange
            result["glb"] = interchange.finish(root, plan)
    return result


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__, allow_abbrev=False)
    commands = parser.add_subparsers(dest="action")
    preview = commands.add_parser("plan", help="print the read-only design (default)")
    preview.add_argument("--full", action="store_true", help="include each actor and finish")
    commands.add_parser("discover", help="list compatible local editors without launching")
    create = commands.add_parser("build", allow_abbrev=False, help="create a new scratch directory")
    create.add_argument("--out", type=Path, required=True, help="new directory outside repositories")
    create.add_argument("--editor", type=Path, help="absolute path to the trusted editor executable")
    create.add_argument("--run", action="store_true", help="launch Unreal once to save and check the map")
    create.add_argument("--glb", action="store_true", help="include a glTF export when Unreal runs")
    args = parser.parse_args(argv)
    try:
        if args.action == "discover":
            result = dict(status="discovery", launched=False, editors=discover())
        elif args.action == "build":
            result = build(args, scene())
        else:
            plan = scene()
            if not getattr(args, "full", False):
                plan.pop("finishes")
                plan["actors"] = len(plan["actors"])
            result = dict(status="planned", launched=False, project=PROJECT, plugins=PLUGINS, **plan)
        print(json.dumps(result, indent=2, allow_nan=False))
        return 0
    except (OSError, ValueError, RuntimeError) as error:
        print(json.dumps({"error": str(error)}), file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
