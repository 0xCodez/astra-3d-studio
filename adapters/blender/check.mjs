/**
 * Read a completed study in the studio's Three.js runtime, without a browser.
 * The Blender build itself has no Node dependency.
 */
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Box3, LoadingManager, Vector3 } from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

async function verify(directory) {
  const report = JSON.parse(await readFile(join(directory, 'measurements.json'), 'utf8'))
  const expected = report.glb
  const bytes = await readFile(join(directory, 'meridian.glb'))
  assert.equal(bytes.length, expected.bytes, 'GLB size differs from the completion record')
  const manager = new LoadingManager()
  manager.setURLModifier(() => { throw new Error('The study must have no external resources') })
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength)
  const { scene } = await new GLTFLoader(manager).parseAsync(buffer, '')

  const materials = new Set()
  const a = new Vector3()
  const b = new Vector3()
  const c = new Vector3()
  let triangles = 0
  let meshes = 0
  scene.traverse((part) => {
    assert(!part.isLight && !part.isCamera, 'The instrument must be separate from the studio')
    if (!part.isMesh) return
    meshes++
    materials.add(part.material)
    const { index, attributes: { position, normal } } = part.geometry
    assert(index && index.count % 3 === 0, 'Expected indexed triangles')
    assert.equal(normal.count, position.count, 'Missing normals')
    for (let i = 0; i < normal.count; i++) {
      const length = a.fromBufferAttribute(normal, i).lengthSq()
      assert(Math.abs(length - 1) < 0.001, 'Invalid vertex normal')
    }
    for (let i = 0; i < index.count; i += 3) {
      a.fromBufferAttribute(position, index.getX(i))
      b.fromBufferAttribute(position, index.getX(i + 1))
      c.fromBufferAttribute(position, index.getX(i + 2))
      const area = b.sub(a).cross(c.sub(a)).length() / 2
      assert(Number.isFinite(area) && area > 0, 'Invalid index or degenerate triangle')
      triangles++
    }
  })
  assert.equal(triangles, expected.triangles, 'Triangle count changed on import')
  assert.equal(meshes, expected.meshes, 'Mesh count changed on import')
  assert.equal(materials.size, expected.materials, 'Material count changed on import')
  assert([...materials].some((material) => material.transmission > 0), 'Missing lens transmission')

  const bounds = new Box3().setFromObject(scene, true)
  const size = bounds.getSize(new Vector3()).multiplyScalar(1000).toArray()
  assert(Math.abs(bounds.min.y) < 0.000001, 'The floor pivot must be at Y = 0')
  assert(size.every((mm, i) => Math.abs(mm - expected.dimensions_mm[i]) < 0.001),
    'Imported dimensions differ from the export by more than a micrometre')
  return { meshes, materials: materials.size, triangles, dimensions_mm: size.map((mm) => +mm.toFixed(3)) }
}

if (process.argv.length !== 3) {
  console.error('Usage: node adapters/blender/check.mjs <completed-directory>')
  process.exitCode = 2
} else {
  try {
    console.log(JSON.stringify(await verify(process.argv[2])))
  } catch (error) {
    console.error(error.message)
    process.exitCode = 1
  }
}
