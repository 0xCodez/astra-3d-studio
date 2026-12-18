# Unreal Engine 5 · Brass gallery

Build a small, inspectable map in a **new content-only project**. A one-metre brass clock stands under a stone arch, lit by three movable rectangular lights. The 30 mm Cine Camera faces the centre of the clock. All geometry comes from Unreal's built-in cube, cylinder and sphere.

## Start without Unreal

Run from the repository root with Python 3.9 or newer. The bridge has no third-party Python dependencies.

```sh
python3 -B adapters/unreal/bridge.py
python3 -B adapters/unreal/bridge.py plan --full
python3 -B adapters/unreal/bridge.py discover
python3 -B -m unittest discover -s adapters/unreal/tests
```

The default command prints a summary. `plan --full` includes every actor and finish. Both plans are read-only. `discover` checks local executable names, the engine version file and the two required plugin descriptors without starting an editor. An empty `editors` array is valid. When `glb_exporter` is false, omit `--glb` to build the map alone.

## Create a fresh project

These shell examples use a temporary parent directory. Choose a new child name for every attempt, including after failure. Use a persistent parent outside a checkout if you want to keep the project.

```sh
scratch="$(mktemp -d)"

# Write the descriptor, config, scene plan and editor script only.
python3 -B adapters/unreal/bridge.py build --out "$scratch/inspect"

# Start the editor commandlet once, save and reload the map, then exit.
python3 -B adapters/unreal/bridge.py build --out "$scratch/map" --run

# A separate build with a portable binary glTF export.
python3 -B adapters/unreal/bridge.py build --out "$scratch/exchange" --run --glb
```

Only `--run` starts Unreal. The scaffold alone contains no map. For a nonstandard installation or multiple matches, append `--editor "/absolute/path/to/UnrealEditor-Cmd"` to the build. Choose a trusted installed editor. No project argument, arbitrary Python script or extra engine flags are accepted.

| Platform | Discovery roots | Executable under `Engine/Binaries` |
| --- | --- | --- |
| macOS | `/Users/Shared/Epic Games` | `Mac/UnrealEditor-Cmd` or the bundled app executable |
| Windows | `%ProgramFiles%\Epic Games` | `Win64/UnrealEditor-Cmd.exe` |
| Linux | `/opt` and the home directory | `Linux/UnrealEditor-Cmd` or `Linux/UnrealEditor` |

Discovery checks `UE_5.*` and `UnrealEngine` directories under those roots. On Windows, use `py -3 -B` in place of `python3 -B` and supply a fresh absolute directory such as `"$env:TEMP\AstraGallery-01"`.

The descriptor enables `PythonScriptPlugin` and `EditorScriptingUtilities`. It also lists built-in support plugins for the Content Browser, Sequencer bindings, animation and effects. `--glb` adds `GLTFExporter`. The build uses the [PythonScript commandlet](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-the-unreal-editor-using-python) and creates the world explicitly through [LevelEditorSubsystem](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-api/class/LevelEditorSubsystem?application_version=5.6).

## Read the result

The CLI writes a JSON object to stdout. A successful build returns `status: "scaffolded"` or `status: "verified"`. For automation, require exit code 0, `launched: true` and `measurements.reloaded: true` before treating a map as complete. Operational failures return exit code 1 with a JSON error on stderr. Bad command syntax exits with code 2.

| Inside the new directory | Contents |
| --- | --- |
| `AstraGallery.uproject` | Content-only descriptor for the selected engine |
| `Gallery.json` | Schema 1 plan with labelled poses, local dimensions, lighting and linear RGB finishes |
| `Content/Astra/Gallery.umap` | Saved level at `/Game/Astra/Gallery` |
| `Content/Astra/Finishes/` | Six material graphs, including brass, gilt and enamel |
| `measurements.json` | Actual editor version, reload status, counts and measured marker bounds |
| `Gallery.glb` | Optional final exchange file. The CLI reports its measurements under `glb` |
| `commandlet.log` and `Work/` | Local diagnostics and disposable intermediate data |

For interactive inspection, open the new descriptor with the same engine, then open **Content → Astra → Gallery**. In the Outliner, expand **Astra → 05 Camera** and pilot **Gallery - 30 mm**. The filmback is 36 × 20.25 mm at f/5.6. Select **03 Meridian → Meridian - 100 cm bezel** to inspect the calibration geometry. Opening the full editor separately can trigger its normal shader and cache work.

### Scale and interchange

The studio uses right-handed Y-up metres. Unreal uses [centimetres](https://dev.epicgames.com/documentation/en-us/unreal-engine/units-of-measurement-in-unreal-engine) with Z up. The bridge maps a studio point `(x, y, z)` to `100 × (−z, x, y)` in Unreal. The camera looks down the studio's negative Z axis toward Unreal's positive X, with a small lateral offset. Mesh dimensions in the plan are local, before rotation. The bezel cylinder has 90° pitch.

| Frame | Marker centre | World dimensions |
| --- | --- | --- |
| Unreal, cm | (0, 0, 150) | 8 × 100 × 100 |
| Three.js / GLB, m | (0, 1.5, 0) | 1 × 1 × 0.08 |
| Blender, m | (0, 0, 1.5) | 1 × 0.08 × 1 |

The editor reloads the map and checks labels, folders, positions, material assignments, graph inputs, light aim and intensity, camera optics and the actual marker bounds. The marker tolerance is 0.01 cm. A process exit code alone cannot pass the checks.

With `--glb`, Epic's [glTF exporter](https://dev.epicgames.com/documentation/en-us/unreal-engine/scripting-gltf-exports-in-unreal-engine) writes geometry and a perspective camera. The bridge rotates the root to restore the studio basis and measures the dial's binary position data through its transforms. A deviation of 0.00001 m or more rejects the export.

In UE 5.9 the headless exporter logs six warnings about unavailable material resources. The bridge reconstructs the constant base colours, metallic factors and roughness values from the checked plan. Use **`Gallery.glb`**, since the intermediate file under `Work/` lacks these finishes. The three area lights remain in the map and `Gallery.json`. Recreate them in the receiving scene or supply local illumination. This is a one-way export of the gallery. It accepts no external model input.

In Three.js, pass a local GLB URL to this helper. The precise bounds check includes the parent transform and all bezel vertices. Use the returned camera on a 16∶9 canvas. In Blender, import the GLB at unit scale and use the imported camera.

```js
import { Box3, Vector3 } from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

async function loadGallery(url) {
  const { scene, cameras } = await new GLTFLoader().loadAsync(url)
  scene.updateMatrixWorld(true)
  let bezel
  scene.traverse((node) => {
    if (node.userData.name === 'Meridian - 100 cm bezel') bezel = node
  })
  if (!bezel) throw new Error('Missing gallery marker')
  const dimensions = new Box3().setFromObject(bezel, true).getSize(new Vector3())
  if (dimensions.distanceTo(new Vector3(1, 1, 0.08)) >= 1e-5) {
    throw new Error('Unexpected gallery scale')
  }
  return { scene, camera: cameras[0] }
}
```

## Change the study

Edit [gallery.py](../adapters/unreal/gallery.py) to adjust the geometry, light positions and linear material values. Keep each label unique. [bridge.py](../adapters/unreal/bridge.py) saves the plan in a fresh directory, [materialize.py](../adapters/unreal/materialize.py) turns it into Unreal assets and [interchange.py](../adapters/unreal/interchange.py) validates the optional GLB. The exchange check expects the fixed one-metre marker. Keep that object in place when experimenting.

## Safety and limits

- The destination's parent must exist. The bridge refuses existing files or directories, dangling links, nested Unreal projects, repositories and engine installations. It never reuses a failed build. The editor also checks the loaded project identity and content before writing.
- Launch requires **more than 8 GiB free**. A 180-second watchdog checks the disk reserve while Unreal runs. A timeout, low space or editor failure leaves the scratch directory available for diagnosis.
- An unattended null renderer, disabled shader compilation, a 64 MiB memory cache and per-run working directories keep the build small. Remote Python execution and [automatic pip installation](https://dev.epicgames.com/documentation/en-us/unreal-engine/python-plugin-dependency-management-for-unreal-engine) are disabled. The bridge does not install or upgrade software. The editor is a native process with normal OS permissions. Its own diagnostics may open a temporary trace listener.
- No movie, light bake, packaged game or Unreal viewport image is produced. The bridge leaves host and project build settings alone. It does not open or migrate existing projects.

## Verification

**Measured on macOS arm64.** Python 3.10.10 and Unreal Engine 5.9.0 saved and reloaded 128 actors in five folders and checked six material graphs. The map-only run logged zero errors and zero warnings. Two timed builds with the optional export took 12.61 s and 19.06 s and used about 4.3 MiB of scratch space each. The bridge checked 334 bezel vertices. Three exports had identical SHA-256 hashes on that installation. Three.js 0.187 and Blender 5.3.1 independently loaded all 124 mesh nodes and confirmed the positions, material assignments, camera centring and one-metre scale.

**Visual check.** A Blender CPU preview of the exported geometry and camera, with approximate area lighting from the plan, showed the complete arch and stepped pedestal. Unreal viewport shading and exposure remain unverified. Windows, Linux and other UE releases have not been exercised. The standard-library tests require no engine and do not substitute for a local `--run`.

