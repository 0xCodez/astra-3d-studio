import * as THREE from 'three';

// Local palette for the standalone example. Colors are sRGB, texture data is linear.
export const colors = {
  brass: 0xe7ae58, polish: 0xffcf79, bronze: 0xb07031, recess: 0x4f2e17,
  iron: 0x1b2728, enamel: 0x175f54, steel: 0xbdc7c5, blued: 0x324143,
  lacquer: 0xb82a16, rope: 0xc32b13, flax: 0xf0c88e, letter: '#ffdf98',
  walnut: 0x844325, counter: 0x49291c, black: 0x100d09,
  sky: 0xffd8a8, snow: 0xc5e0e8, mist: 0x849fa3, ridge: 0x3c6171,
  forest: 0x174044, pine: 0x0c2829, post: 0x372519, amber: 0xffae4a,
  sun: 0xffdfac, rim: 0xffc480, bounce: 0xbcd7ef, white: 0xffffff,
  zenith: 0x5e9bb2, dawn: 0xff954f,
  clay: 0xc3bdaf, wire: 0x163233, slate: 0x233437,
};

export function mulberry32(seed) {
  return () => {
    let t = seed = (seed + 0x6d2b79f5) >>> 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Grain in the actual surface maps, with repeating value noise and fine lathe marks.
function grain(wood) {
  const size = 512, data = new Uint8Array(size * size * 4);
  const random = mulberry32(73041);
  const field = Float32Array.from({ length: 65536 }, random);
  const at = (x, y, nx, ny) => field[(x & (nx - 1)) + ((y & (ny - 1)) << 8)];
  function noise(u, v, nx, ny) {
    const x = u * nx, y = v * ny, i = Math.floor(x), j = Math.floor(y);
    const row = k => THREE.MathUtils.lerp(at(i, k, nx, ny), at(i + 1, k, nx, ny), x - i);
    return THREE.MathUtils.lerp(row(j), row(j + 1), y - j);
  }
  for (let i = 0; i < size * size; i++) {
    const u = i % size / size, v = Math.floor(i / size) / size;
    let value;
    if (wood) {
      const knot = Math.exp(-((u - 0.76) ** 2 * 34 + (v - 0.48) ** 2 * 218));
      const grainY = v + noise(u, v, 4, 4) * 0.076 + noise(u, v, 8, 8) * 0.014 + 0.046 * knot;
      const rings = Math.sin(2 * Math.PI * (grainY * 27 + noise(u, grainY, 4, 32)));
      value = 0.22 + 0.37 * noise(u, grainY, 4, 16) + 0.26 * noise(u, grainY, 16, 256)
        + 0.155 * rings + 0.11 * random() - 0.14 * knot;
    } else {
      value = 0.64 + 0.15 * noise(u, v, 16, 8) + 0.1 * noise(u, v, 64, 32)
        + 0.12 * noise(u, v, 8, 256) + 0.09 * random() - (random() < 0.008 ? 0.3 : 0);
    }
    const level = Math.round(255 * THREE.MathUtils.clamp(value, 0, 1));
    data.set([level, level, level, 255], i * 4);
  }
  const texture = new THREE.DataTexture(data, size, size);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.magFilter = THREE.LinearFilter;
  texture.anisotropy = 4;
  texture.generateMipmaps = texture.needsUpdate = true;
  return texture;
}

export function materials() {
  const wood = grain(true), metal = grain(false);
  function finish(name, metalness, roughness, map = null, relief = 0) {
    return new THREE.MeshStandardMaterial({
      color: colors[name], metalness, roughness, map,
      bumpMap: relief ? map : null, bumpScale: relief,
      roughnessMap: map === metal ? map : null,
    });
  }
  return {
    brass: finish('brass', 0.96, 0.345, metal, 0.145),
    polish: finish('polish', 0.96, 0.205), bronze: finish('bronze', 0.86, 0.36),
    recess: finish('recess', 0.66, 0.47), black: finish('black', 0.2, 0.58),
    enamel: finish('enamel', 0.30, 0.305, metal, 0.066), iron: finish('iron', 0.65, 0.38),
    steel: finish('steel', 0.92, 0.27, metal, 0.07), blued: finish('blued', 0.75, 0.31),
    lacquer: finish('lacquer', 0.12, 0.255), flax: finish('flax', 0, 0.68),
    rope: finish('rope', 0, 0.67), walnut: finish('walnut', 0.04, 0.56, wood, 0.32),
    counter: finish('counter', 0, 0.68, wood, 0.44),
  };
}

// A miniature reflection stage. The curved brass reads the strips, crossbars and warm floor.
export function reflections(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(colors.post);
  const box = new THREE.BoxGeometry();
  function card(position, size, tint, intensity) {
    const value = new THREE.Color(tint).multiplyScalar(intensity);
    const panel = new THREE.Mesh(box, new THREE.MeshBasicMaterial({ color: value }));
    panel.position.set(...position);
    panel.scale.set(...size);
    room.add(panel);
  }
  card([0, -3, 0], [15, 0.1, 14], colors.counter, 2.5);
  card([0, 6, 1], [8, 0.1, 7], colors.sky, 0.65);
  card([-5, 2, 1.4], [0.1, 6.5, 3.7], colors.sun, 4.7);
  card([-4, 1, 4.7], [1.3, 6, 0.1], colors.white, 1.95);
  card([0.5, 2.5, 5], [3, 4.1, 0.1], colors.bounce, 0.92);
  card([4.7, 1.9, 0.3], [0.1, 7.1, 2.1], colors.sky, 5.2);
  card([4.5, 1, 3.3], [0.1, 6.4, 1.3], colors.sun, 0.4);
  card([0, 1.8, -5], [11, 7.4, 0.1], colors.bounce, 1.85);
  for (const x of [-3, 0, 3]) card([x, 1.5, -4.5], [0.42, 8, 0.1], colors.pine, 0.5);
  const environment = prefilter(renderer, room, box);
  box.dispose();
  for (const panel of room.children) panel.material.dispose();
  return environment.texture;
}

// Six roughness bands suffice for the broad light cards. A small GGX probe avoids
// the startup cost of convolving a 256 px HDR cube at 256 samples on a CPU renderer.
function prefilter(renderer, room, box) {
  const options = { type: THREE.HalfFloatType, minFilter: THREE.LinearMipmapLinearFilter };
  const source = new THREE.WebGLCubeRenderTarget(128, { ...options, generateMipmaps: true });
  new THREE.CubeCamera(0.1, 18, source).update(renderer, room);
  const result = new THREE.WebGLCubeRenderTarget(128, { ...options, depthBuffer: false });
  const probe = new THREE.CubeCamera(0.1, 2, result);
  const levels = 6;
  result.texture.isPMREMTexture = true;
  result.texture.mipmaps = Array.from({ length: levels }, (_, i) => ({ width: 128 >> i, height: 128 >> i }));
  // uRoom is incident radiance, uAlpha the squared perceptual roughness.
  const filter = new THREE.ShaderMaterial({
    uniforms: { uRoom: { value: source.texture }, uAlpha: { value: 0 } },
    side: THREE.BackSide, depthTest: false, depthWrite: false,
    vertexShader: THREE.ShaderChunk.cube_vert,
    fragmentShader: `
      uniform samplerCube uRoom;
      uniform float uAlpha;
      varying vec3 vWorldDirection;
      void main() {
        vec3 n = normalize(vWorldDirection);
        if (uAlpha == 0.) { gl_FragColor = textureLod(uRoom, n, 0.); return; }
        vec3 x = normalize(cross(abs(n.y) < .98 ? vec3(0., 1., 0.) : vec3(0., 0., 1.), n));
        vec3 y = cross(n, x);
        vec4 sum = vec4(0.);
        for (int i = 0; i < 24; i++) {
          float u = (float(i) + .5) / 24.;
          float a = float(i) * 2.3999632;
          vec3 halfDir = normalize(n + (cos(a) * x + sin(a) * y) * uAlpha * sqrt(u / (1. - u)));
          vec3 ray = reflect(-n, halfDir);
          float lod = log2(40. * uAlpha / (1. - u));
          sum += textureLod(uRoom, ray, lod) * max(0., dot(ray, n));
        }
        gl_FragColor = vec4(sum.rgb / sum.a, 1.);
      }
    `,
  });
  const cube = new THREE.Mesh(box, filter);
  for (let i = 0; i < levels; i++) {
    filter.uniforms.uAlpha.value = THREE.PMREMGenerator.lodToRoughness(i, levels - 1) ** 2;
    // A cube camera keeps the full viewport unless the active mip is sized here.
    result.viewport.set(0, 0, result.width >> i, result.height >> i);
    probe.activeMipmapLevel = i;
    probe.update(renderer, cube);
  }
  result.viewport.set(0, 0, result.width, result.height);
  source.dispose();
  filter.dispose();
  return result;
}
