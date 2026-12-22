import assert from 'node:assert/strict';

// These are the published studies, including diagnostic frames not linked
// individually on the home page. Keep counts in sync with docs/inspection.md.
const studies = {
  blender: 'meridian meridian-clay meridian-wire',
  flags: 'hero detail clay wire',
  highwater: 'clock train library launch bridle clip knots eye crown',
  light: 'hero detail day comparison clay wire',
  physics: 'hero detail motion clay wire',
  unreal: 'composition final clay wire',
};
export const gallery = Object.entries(studies).flatMap(([folder, frames]) =>
  frames.split(' ').map(name => 'gallery/' + folder + '/' + name + '.jpg'));

export const models = {
  'studio/atlas/models/atlas.glb': { instances: 91, materials: 28, triangles: 268260 },
  'studio/atlas/models/skiff.glb': { instances: 4, materials: 4, triangles: 99806 },
  'examples/inspection/meridian.glb': { instances: 73, materials: 16, triangles: 219444 },
  'examples/inspection/gallery.glb': { instances: 124, materials: 6, triangles: 16608 },
};

// Check marker boundaries, a frame with real dimensions, a scan and EOI.
// Decoding pixels and exercising WebGL belong to the visual checks.
export function checkJPEG(bytes) {
  assert(bytes.length > 4 && bytes.readUInt16BE(0) === 0xffd8 &&
    bytes.readUInt16BE(bytes.length - 2) === 0xffd9, 'missing or truncated JPEG');
  let frame = false;
  for (let pos = 2; pos + 4 < bytes.length; ) {
    assert(bytes[pos] === 0xff, 'invalid JPEG marker');
    const marker = bytes[pos + 1];
    const length = bytes.readUInt16BE(pos + 2);
    pos += 2;
    assert(length >= 2 && pos + length <= bytes.length - 2, 'invalid JPEG segment length');
    if ([0xc0, 0xc1, 0xc2].includes(marker)) {
      frame = length >= 11 && bytes.readUInt16BE(pos + 3) > 0 && bytes.readUInt16BE(pos + 5) > 0;
    }
    if (marker === 0xda && frame && pos + length < bytes.length - 2) return;
    pos += length;
  }
  throw new Error('missing JPEG frame or scan');
}

const uint = value => Number.isSafeInteger(value) && value >= 0;

function checkBuffers(model, size) {
  const length = model.buffers?.[0]?.byteLength;
  assert(model.buffers?.length === 1 && uint(length) && length > 0 && size >= length &&
    size - length <= 3, 'expected one embedded buffer matching the BIN chunk');
  for (const view of model.bufferViews) {
    const start = view.byteOffset ?? 0;
    assert(view.buffer === 0 && uint(start) && uint(view.byteLength) && start + view.byteLength <= length,
      'buffer view outside the embedded data');
  }
  for (const accessor of model.accessors) {
    const view = model.bufferViews[accessor.bufferView];
    const offset = accessor.byteOffset ?? 0;
    const components = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[accessor.type];
    const width = components * ({ 5121: 1, 5123: 2, 5125: 4, 5126: 4 }[accessor.componentType]);
    const stride = view?.byteStride ?? width;
    assert(view && uint(offset) && uint(stride) && stride >= width &&
      uint(accessor.count) && accessor.count > 0 &&
      offset + (accessor.count - 1) * stride + width <= view.byteLength, 'invalid mesh accessor or bounds');
  }
}

// Walk the default scene. Unreal reuses meshes, so count each visible instance.
function statistics(model) {
  const pending = [...model.scenes[model.scene ?? 0].nodes];
  const visited = new Set();
  const materials = new Set();
  let instances = 0;
  let triangles = 0;
  while (pending.length) {
    const index = pending.pop();
    const node = model.nodes[index];
    assert(uint(index) && node && !visited.has(index), 'missing or repeated scene node');
    visited.add(index);
    for (const child of node.children ?? []) pending.push(child);
    if (node.mesh === undefined) continue;
    for (const part of model.meshes[node.mesh].primitives) {
      const indices = model.accessors[part.indices];
      assert((part.mode ?? 4) === 4 && indices?.type === 'SCALAR' &&
        [5121, 5123, 5125].includes(indices.componentType) && indices.count % 3 === 0 &&
        model.accessors[part.attributes.POSITION]?.type === 'VEC3', 'expected indexed triangle geometry');
      assert(model.materials[part.material]?.pbrMetallicRoughness, 'missing PBR material');
      materials.add(part.material);
      instances++;
      triangles += indices.count / 3;
    }
  }
  return { instances, materials: materials.size, triangles };
}

// Both bundled exports use glTF 2 with JSON followed by a single BIN chunk.
export function checkGLB(bytes, expected) {
  assert(bytes.length >= 32 && bytes.toString('latin1', 0, 4) === 'glTF' &&
    bytes.readUInt32LE(4) === 2 && bytes.readUInt32LE(8) === bytes.length, 'invalid GLB header or length');
  const bin = 20 + bytes.readUInt32LE(12);
  assert(bin % 4 === 0 && bin + 8 < bytes.length && bytes.toString('latin1', 16, 20) === 'JSON' &&
    bytes.toString('latin1', bin + 4, bin + 8) === 'BIN\0' &&
    bytes.readUInt32LE(bin) === bytes.length - bin - 8 && bytes.length % 4 === 0, 'invalid GLB chunks');
  let model;
  try {
    model = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes.subarray(20, bin)));
  } catch {
    throw new Error('invalid GLB JSON');
  }
  assert(model?.asset?.version === '2.0', 'expected glTF 2.0');
  assert(![...model.buffers, ...(model.images ?? [])].some(item => 'uri' in item),
    'GLB resources must be embedded');
  checkBuffers(model, bytes.length - bin - 8);
  const stats = statistics(model);
  for (const [key, value] of Object.entries(expected)) {
    assert(stats[key] === value, key + ' measured ' + stats[key] + ', expected ' + value);
  }
  return JSON.stringify(model);
}
