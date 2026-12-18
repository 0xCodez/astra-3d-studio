import * as THREE from 'three';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { cordPoint, createLamp, SIZE } from './lamp.js';
import { makeEnvironment, makeNoise, createFinishes, noiseGLSL, EMISSION } from './materials.js';

// The back wall and slab are real planes in metres. The lighting field stays
// fixed to the room, even when the lens orbits, zooms or dips below the shade.
const roomVertex = /* glsl */`
  varying vec3 vP;
  void main() {
    vP = (modelMatrix * vec4(position, 1.)).xyz;
    gl_Position = projectionMatrix * viewMatrix * vec4(vP, 1.);
  }
`;

const roomCommon = /* glsl */`
  varying vec3 vP;
  uniform float uDay;        // zero at dusk, one in the day
  uniform vec3 uEmission;    // linear exit radiance of the opal diffuser
  uniform int uPass;         // beauty, clay, hidden-line
  ${noiseGLSL}
  float square(float x) { return x * x; }
`;

const wallFragment = roomCommon + /* glsl */`
  void main() {
    vec2 p = vP.xy;
    vec2 relative = p - vec2(0., .285);
    float falloff = exp(-dot(relative, relative) * 4.6);
    // Soft daylight through a high divided window; off-axis so that the
    // negative space carries direction without a visible rectangular backdrop.
    float slant = p.x - .87 * p.y;
    float sky = smoothstep(-1.23, -.81, slant) * (1. - smoothstep(-.64, -.14, slant));
    sky *= .62 + .38 * smoothstep(-.12, .53, p.y);
    sky *= .38 + .62 * smoothstep(.018, .095, abs(slant + .777));
    float bounce = exp(-square((slant - .151) * 6.3));
    float plaster = .78 + .28 * cloud(p * 14.) + .16 * cloud(p * 145.);
    float reveal = smoothstep(.27, .8, p.x);
    float reeds = 1. - reveal * (.33 + .22 * sin(114. * p.x));
    vec3 wall = mix(vec3(.002, .006, .009), vec3(.078, .112, .118), uDay);
    wall += mix(vec3(.017, .054, .077), vec3(.46, .482, .435), uDay) * (sky + .14 * bounce);
    wall += uEmission * vec3(.0042, .0059, .0041) * falloff * falloff;
    wall *= reeds * plaster * (.49 + .51 * smoothstep(0., .115, p.y));
    if (uPass == 1) wall = vec3(.126, .132, .137) * (.72 + .39 * falloff);
    if (uPass == 2) wall = vec3(.0038, .0065, .0097) * (1. + .78 * falloff);
    gl_FragColor = vec4(wall, 1.);
  }
`;

const slabFragment = roomCommon + /* glsl */`
  uniform sampler2D uMirror;
  uniform mat4 uReflectedVP; // virtual camera projection * inverse world matrix
  uniform sampler2D uFlex;   // 1D cross-section sampled from the cable spline
  float softBeam(vec2 p, vec2 end, float radius, float spread) {
    vec2 nearest = end * clamp(dot(p, end) / dot(end, end), 0., 1.);
    return 1. - smoothstep(radius - spread, radius + spread, length(p - nearest));
  }
  void main() {
    vec2 p = vP.xz;
    float r = length(p);
    const float foot = ${SIZE.foot};
    float contact = .12 + .88 * smoothstep(foot - .009, foot + .002, r);
    contact *= .74 + .26 * smoothstep(foot - .006, foot + .016, r);
    // The foot casts a short shadow, the column a longer one and the dome
    // a broad penumbra in the same direction as the cool window in the probe.
    vec2 sun = vec2(1.03, -.43);
    float occlusion = .84 * softBeam(p, sun * .029, .089, .022);
    occlusion = max(occlusion, .69 * softBeam(p, sun * .24, .039, .053));
    occlusion = max(occlusion, .77 * softBeam(p - sun * .256, sun * .07, .165, .095));
    float t = (-p.x - .071) / 1.15;
    float flex = texture2D(uFlex, vec2(clamp(t, 0., 1.), .5)).r;
    float dist = abs(p.y - flex);
    contact *= 1. - smoothstep(.005, .045, t) *
                     (.59 * exp(-square(dist * 175.)) + .29 * exp(-square(dist * 57.)));
    float edge = smoothstep(-.568, -.44, p.y);

    // Honed stone: broad clouds, dragged mineral seams and sub-millimetre pits.
    vec2 flow = vec2(p.x * .88 + p.y * .62, p.y * 2.9 - p.x * .19);
    float vein = cloud(flow * 6. + .32 * cloud(p * 33.));
    float chalk = exp(-abs(vein - .531) * 118.) * smoothstep(.34, .77, cloud(p * 18.));
    float salt = cloud(flow * 114.);
    vec4 grit = grain(p * 1180.);
    float variation = .27 + .69 * vein + .51 * salt + .57 * chalk + .54 * (grit.r - .5);
    vec3 stone = vec3(.079, .081, .085) * variation;
    vec3 ambient = mix(vec3(.028, .047, .06), vec3(.48, .64, .74), uDay);
    vec3 windowLight = mix(vec3(.048, .097, .128), vec3(1.73, 1.94, 2.07), uDay);
    float shaft = 1. - smoothstep(-.27, .35, p.x - .55 * p.y);
    vec3 daylight = ambient + windowLight * (.31 + .69 * shaft) * (1. - occlusion);
    const float height = ${SIZE.diffuser};
    const float aperture = .162;
    float cosine2 = square(height) / (square(height) + r * r);
    float disk = cosine2 * square(aperture) / (square(height) + r * r + square(aperture));
    float pool = 1.54 * disk * smoothstep(foot - .001, foot + .024, r);
    vec3 slab = stone * (daylight + uEmission * pool);
    slab *= contact * (.62 + .38 * edge);

    if (uPass == 0) {
      // Planar reflection of the actual model. Ground roughness broadens the
      // image with distance and introduces small coherent shifts in the grain.
      vec4 projected = uReflectedVP * vec4(vP, 1.);
      vec2 uv = .5 + .5 * projected.xy / projected.w;
      vec3 V = normalize(cameraPosition - vP);
      float fresnel = .042 + .958 * pow(1. - clamp(V.y, 0., 1.), 5.);
      float blur = .85 + smoothstep(.085, .37, r) * 4.3;
      uv += (grit.yz - .5) * .005 * blur;
      vec4 image = textureLod(uMirror, uv, blur + salt);
      float polish = fresnel * (.83 + .28 * grit.w) * contact;
      slab = slab * (1. - polish * image.a) + image.rgb * polish;
      // A wide reflection from the left window at grazing incidence.
      float streak = exp(-square((p.x + .325 + p.y * .89) * 9.5));
      slab += windowLight * streak * fresnel * .22 * variation * contact * (1. - occlusion);
    } else if (uPass == 1) {
      slab = vec3(.21, .211, .208) * (.59 + .41 * edge) * contact * (1. - .62 * occlusion);
    } else {
      vec2 cell = p * 20.;
      vec2 grid = abs(fract(cell - .5) - .5) / fwidth(cell);
      float rule = 1. - min(min(grid.x, grid.y), 1.);
      slab = vec3(.004, .008, .012) * (1. + 3.1 * rule * exp(-r * 3.)) * contact;
    }
    gl_FragColor = vec4(slab, 1.);
  }
`;

const lensFragment = /* glsl */`
  uniform sampler2D uImage;
  uniform sampler2D uDepth;
  uniform vec4 uLens; // near, far, focus distance, aperture scale in pixels
  uniform float uBloom;
  uniform float uLod;
  varying vec2 vUv;
  float distanceAt(vec2 uv) {
    float depth = texture2D(uDepth, uv).x;
    return uLens.x * uLens.y / (uLens.y - depth * (uLens.y - uLens.x));
  }
  // Thin-lens circle of confusion around the front of the turning. Keep
  // foreground silhouettes out of background samples. The wall is already soft.
  vec3 focusImage(vec3 colour) {
    float d = distanceAt(vUv);
    float blur = min(5., uLens.w * abs(1. / d - 1. / uLens.z));
    if (blur < .6 || d > uLens.z + .4) return colour;
    vec2 stepSize = blur / vec2(textureSize(uImage, 0));
    vec3 sum = colour;
    float weight = 1.;
    for (int i = 0; i < 8; ++i) {
      float angle = 2.39996323 * float(i);
      vec2 aperture = vec2(cos(angle), sin(angle)) * sqrt((float(i) + .5) / 8.);
      vec2 tap = vUv + aperture * stepSize;
      float visibility = 1. - smoothstep(.01, .06, d - distanceAt(tap));
      sum += textureLod(uImage, tap, 0.).rgb * visibility;
      weight += visibility;
    }
    return mix(colour, sum / weight, smoothstep(.6, 1.1, blur));
  }
  // Take a small tent of mip samples instead of many full-resolution taps.
  vec3 halo(float level) {
    vec2 delta = vec2(.46 * exp2(level)) / vec2(textureSize(uImage, 0));
    return .25 * (textureLod(uImage, vUv + delta, level).rgb +
                  textureLod(uImage, vUv - delta, level).rgb +
                  textureLod(uImage, vUv + vec2(-delta.x, delta.y), level).rgb +
                  textureLod(uImage, vUv + vec2(delta.x, -delta.y), level).rgb);
  }
  void main() {
    vec3 x = texture2D(uImage, vUv).rgb;
    if (uBloom > 0.) {
      x = focusImage(x);
      x += uBloom * (.026 * halo(uLod) + .013 * halo(uLod + 1.82));
    }
    vec2 film = 2. * vUv - 1.;
    x *= 1. - .222 * dot(film, film);
    // Shoulder for brass highlights and lit opal, then a single sRGB encoding.
    x = x * (x + .68) / (x * (x + .84) + .61);
    gl_FragColor = vec4(x, 1.);
    #include <colorspace_fragment>
    float dither = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
    gl_FragColor.rgb += (dither - .5) * .009;
  }
`;

function makeCordProfile() {
  const data = Uint16Array.from({ length: 512 }, (_, i) => THREE.DataUtils.toHalfFloat(cordPoint((i + .5) / 512).z));
  const texture = new THREE.DataTexture(data, data.length, 1, THREE.RedFormat, THREE.HalfFloatType);
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function makeTarget(samples) {
  return new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples, generateMipmaps: true,
    minFilter: THREE.LinearMipmapLinearFilter,
  });
}

function plane(width, height, fragmentShader, uniforms) {
  return new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.ShaderMaterial({
    uniforms, vertexShader: roomVertex, fragmentShader,
  }));
}

/** A render-on-demand studio. The complete state is supplied on every frame. */
export function createStudio(canvas, seed) {
  const renderer = new THREE.WebGLRenderer({ canvas, preserveDrawingBuffer: true });
  if (!renderer.extensions.has('EXT_color_buffer_float') && !renderer.extensions.has('EXT_color_buffer_half_float')) {
    throw new Error('The linear studio needs a renderable RGBA16F target.');
  }
  renderer.setClearColor(0, 0);
  const scene = new THREE.Scene();
  // A context loss already destroys the previous GPU handles. Regenerate
  // the probe and targets, which have no source pixels for Three to re-upload.
  scene.environment = makeEnvironment(renderer).texture;
  const camera = new THREE.PerspectiveCamera(22, 1, .015, 14);
  const reflected = camera.clone();
  const compact = matchMedia('(pointer: coarse)').matches;
  let mirror = makeTarget(0);
  let image = makeTarget(compact ? 0 : 4);
  image.depthTexture = new THREE.DepthTexture(1, 1);
  const uniforms = {
    uNoise: { value: makeNoise(seed) }, uEmission: { value: new THREE.Vector3() },
    uDay: { value: 0 }, uPass: { value: 0 },
    uMirror: { value: mirror.texture }, uReflectedVP: { value: new THREE.Matrix4() },
    uFlex: { value: makeCordProfile() },
  };
  const finishes = createFinishes(uniforms);
  const lamp = createLamp(finishes);
  const room = new THREE.Group();
  const slab = plane(12, 12, slabFragment, uniforms);
  slab.rotation.x = -Math.PI / 2;
  const wall = plane(12, 8, wallFragment, uniforms);
  wall.position.z = -.57;
  room.add(slab, wall);
  scene.add(room, lamp.root);

  const lens = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: {
      uImage: { value: image.texture }, uDepth: { value: image.depthTexture },
      uLens: { value: new THREE.Vector4() }, uBloom: { value: 1 }, uLod: { value: 5 },
    },
    depthWrite: false, depthTest: false,
    vertexShader: /* glsl */`
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position, 1.); }
    `,
    fragmentShader: lensFragment,
  }));

  function restore() {
    scene.environment = makeEnvironment(renderer).texture;
    mirror = makeTarget(0);
    image = makeTarget(compact ? 0 : 4);
    image.depthTexture = new THREE.DepthTexture(1, 1);
    uniforms.uMirror.value = mirror.texture;
    lens.material.uniforms.uImage.value = image.texture;
    lens.material.uniforms.uDepth.value = image.depthTexture;
  }

  function resize(width, height) {
    const budget = compact ? 1_300_000 : 3_200_000;
    const ratio = Math.min(window.devicePixelRatio, 2, Math.sqrt(budget / (width * height)));
    const w = Math.max(1, Math.round(width * ratio));
    const h = Math.max(1, Math.round(height * ratio));
    renderer.setSize(w, h, false);
    image.setSize(w, h);
    const scale = Math.min(.5, 768 / Math.max(w, h));
    mirror.setSize(Math.max(1, Math.round(w * scale)), Math.max(1, Math.round(h * scale)));
    lens.material.uniforms.uLod.value = Math.log2(Math.max(16, h * .043));
    camera.aspect = width / height;
  }

  const target = new THREE.Vector3();
  const orbit = new THREE.Spherical();
  function render({ pass, day, power, roughness, pitch, yaw, height, offset, focus, pull, swing }) {
    const beauty = pass === 'final';
    lamp.setPass(pass);
    lamp.pull.position.y = SIZE.eyelet - .009 * pull;
    lamp.pull.rotation.z = swing;
    uniforms.uDay.value = day;
    uniforms.uEmission.value.copy(EMISSION).multiplyScalar(beauty ? power : 0);
    uniforms.uPass.value = beauty ? 0 : pass === 'clay' ? 1 : 2;
    scene.environmentIntensity = beauty ? .31 + 1.04 * day : 1.21;
    finishes.bronze.roughness = roughness;
    finishes.dark.roughness = Math.min(.97, roughness + .112);
    finishes.gold.roughness = Math.max(.072, .57 * roughness);

    target.fromArray(focus);
    const coverage = 2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const distance = height / coverage;
    const focalDistance = distance - THREE.MathUtils.clamp(.057 - target.y * .19, .016, .047);
    const aperture = .0058;
    lens.material.uniforms.uLens.value.set(camera.near, camera.far, focalDistance, aperture * image.height / (2 * coverage));
    // Keep the eye above the slab even on a very tall phone at minimum zoom.
    const horizon = Math.asin(Math.max(-1, (.026 - target.y) / distance));
    orbit.set(distance, Math.PI / 2 - Math.max(horizon, pitch), yaw);
    camera.position.setFromSpherical(orbit).add(target);
    camera.lookAt(target);
    camera.updateProjectionMatrix();
    camera.projectionMatrix.elements[9] = offset;
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

    if (beauty) {
      reflected.position.copy(camera.position);
      reflected.position.y *= -1;
      reflected.lookAt(target.x, -target.y, target.z);
      reflected.projectionMatrix.copy(camera.projectionMatrix);
      reflected.projectionMatrix.elements[9] *= -1;
      reflected.updateMatrixWorld();
      uniforms.uReflectedVP.value.multiplyMatrices(reflected.projectionMatrix, reflected.matrixWorldInverse);
      room.visible = false;
      renderer.setRenderTarget(mirror);
      renderer.render(scene, reflected);
      room.visible = true;
    }
    renderer.setRenderTarget(image);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    lens.material.uniforms.uBloom.value = beauty ? 1 : 0;
    lens.render(renderer);
  }

  const ray = new THREE.Raycaster();
  function hitsLamp(x, y) {
    ray.setFromCamera(new THREE.Vector2(x, y), camera);
    return ray.intersectObjects(lamp.picks, false).length !== 0;
  }
  return { resize, render, hitsLamp, restore, contextLost: () => renderer.getContext().isContextLost() };
}
