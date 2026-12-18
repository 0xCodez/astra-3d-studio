import * as THREE from 'three';
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { colors as c, mulberry32, reflections } from './materials.js';

function landscape() {
  const scene = new THREE.Scene(), random = mulberry32(9302);
  const sun = new THREE.DirectionalLight(c.sun, 2.6);
  sun.position.set(-10, 5, 2);
  scene.add(sun, new THREE.HemisphereLight(c.bounce, c.forest, 1.6));
  scene.fog = new THREE.FogExp2(c.mist, 0.000065);
  // Low alpine sun and its broad halo, on a sky dome behind the real ridges.
  const dome = new THREE.SphereGeometry(17000, 112, 80);
  const direction = new THREE.Vector3(), sunrise = new THREE.Vector3(0.12, 0.108, -1).normalize();
  const horizon = new THREE.Color(c.sky), zenith = new THREE.Color(c.zenith), dawn = new THREE.Color(c.dawn);
  const sky = [];
  for (let i = 0; i < dome.attributes.position.count; i++) {
    direction.fromBufferAttribute(dome.attributes.position, i).normalize();
    const separation = 1 - direction.dot(sunrise);
    const tint = horizon.clone().lerp(zenith, THREE.MathUtils.smoothstep(direction.y, -0.18, 0.31));
    tint.add(dawn.clone().multiplyScalar(2.7 * Math.exp(-28 * separation) + 7 * Math.exp(-600 * separation)));
    sky.push(...tint.toArray());
  }
  dome.setAttribute('color', new THREE.Float32BufferAttribute(sky, 3));
  scene.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ fog: false, vertexColors: true, side: THREE.BackSide })));

  // Three stepped mountain ranges. Triangles on the upper ridges catch the snow.
  for (let layer = 0; layer < 3; layer++) {
    const scale = [9600, 6900, 4500][layer];
    const rock = new THREE.Color(layer === 2 ? c.forest : c.ridge);
    const snow = new THREE.Color(c.snow);
    const geometry = new THREE.PlaneGeometry(1, 1, 144, 24);
    const points = geometry.attributes.position, shades = [];
    for (let i = 0; i < points.count; i++) {
      const x = 1.9 * points.getX(i), slope = 0.5 - points.getY(i);
      const ridge = 0.082 * Math.sin(x * 15 + layer * 2.5 - 1.9) + 0.025 * Math.cos(x * 46)
        + 0.02 * random() + 0.18 * Math.abs(x) + 0.024;
      const y = ridge - 0.068 * layer - 0.55 * slope;
      points.setXYZ(i, (x + 0.25) * scale, y * scale, (slope * 0.47 - 1) * scale);
      const frost = THREE.MathUtils.smoothstep(y + 0.052 * random(), 0.068, 0.125);
      const light = 0.48 * Math.exp(-20 * (x + 0.13) ** 2) * THREE.MathUtils.smoothstep(y, -0.15, 0.145);
      shades.push(...rock.clone().lerp(snow, frost).lerp(horizon, light).toArray());
    }
    geometry.computeVertexNormals();
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
    scene.add(new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
  }
  const tree = new THREE.Object3D();
  const forest = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 7), new THREE.MeshLambertMaterial({ color: c.pine }), 960);
  for (let i = 0; i < forest.count / 3; i++) {
    const x = random() * 5100 - 1850, z = -1450 - random() * 1900;
    const height = 260 + 720 * random(), y = -560 + Math.abs(x - 590) * 0.28 - 0.55 * height;
    for (let j = 0; j < 3; j++) {
      const radius = height * (0.155 - j * 0.026);
      tree.position.set(x, y + height * j * 0.21, z);
      tree.scale.set(radius, 0.61 * height, radius);
      tree.updateMatrix();
      forest.setMatrixAt(3 * i + j, tree.matrix);
    }
  }
  scene.add(forest);
  // Window jambs and the horizontal station rail frame the view from the counter.
  for (const [x, y, z, w, h, d] of [
    [-390, 0, -890, 135, 3200, 150], [950, 0, -890, 140, 3200, 150], [0, -90, -870, 3500, 113, 118],
  ]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshLambertMaterial({ color: c.post }));
    post.position.set(x, y, z);
    scene.add(post);
  }
  return scene;
}

// The distant scenery is static. Cache the out-of-focus render once per camera size.
// uValley is linear scene radiance, uAperture is the lens footprint in UV units.
function defocus(renderer, scene, camera) {
  const valley = landscape();
  const source = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType });
  const blurred = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const lens = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: { uValley: { value: source.texture }, uAperture: { value: new THREE.Vector2() } },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }
    `,
    fragmentShader: `
      uniform sampler2D uValley;
      uniform vec2 uAperture;
      varying vec2 vUv;
      void main() {
        vec3 sum = vec3(0.);
        for (int i = 0; i < 40; i++) {
          float a = float(i) * 2.3999632;
          vec2 tap = vec2(cos(a), sin(a)) * sqrt((float(i) + 0.5) / 40.);
          sum += texture2D(uValley, vUv + tap * uAperture).rgb;
        }
        gl_FragColor = vec4(sum / 40., 1.);
      }
    `,
  }));
  return () => {
    const aspect = camera.aspect;
    const width = Math.round(430 * Math.min(1, aspect));
    const height = Math.round(430 / Math.max(1, aspect));
    source.setSize(width, height);
    blurred.setSize(width, height);
    lens.material.uniforms.uAperture.value.set(3.2 / width, 3.2 / height);
    renderer.setRenderTarget(source);
    renderer.render(valley, camera);
    renderer.setRenderTarget(blurred);
    lens.render(renderer);
    renderer.setRenderTarget(null);
    scene.background = blurred.texture;
  };
}

function counter(scene, material) {
  // A fine grid keeps contact darkening attached to the perimeter of the base.
  const top = new THREE.PlaneGeometry(2800, 1300, 200, 96);
  const { position, uv } = top.attributes, shades = [];
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i), z = -position.getY(i);
    const dx = Math.max(Math.abs(x) - 184, 0), dz = Math.max(Math.abs(z + 36) - 121, 0);
    const occlusion = 0.27 + 0.73 * THREE.MathUtils.smoothstep(Math.hypot(dx, dz), 20, 58);
    const light = occlusion * (1 - 0.55 * THREE.MathUtils.smoothstep(Math.hypot(x, z), 260, 650));
    shades.push(light, light, light);
    uv.setXY(i, x / 650, z / 370);
  }
  top.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  material.vertexColors = true;
  const desk = new THREE.Mesh(top, material);
  desk.receiveShadow = true;
  desk.rotation.x = -Math.PI / 2;
  scene.add(desk);
  for (const z of [-490, -316, -167, -8, 151, 329]) {
    const joint = new THREE.Mesh(new THREE.BoxGeometry(2800, 0.28, 1.6), new THREE.MeshStandardMaterial({ color: c.post }));
    joint.position.z = z;
    scene.add(joint);
  }
}

export function station(renderer, scene, camera, rig, pass) {
  const final = pass === 'final';
  const sun = new THREE.DirectionalLight(final ? c.sun : c.white, final ? 4.2 : 3.3);
  sun.position.set(-485, 814, -234);
  sun.target.position.set(0, 135, 0);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -460, right: 460, bottom: -440, top: 440, near: 150, far: 1650 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow, { radius: 4, bias: -0.00024, normalBias: 0.65 });
  const rim = new THREE.DirectionalLight(final ? c.rim : c.bounce, final ? 0.84 : 2);
  rim.position.set(350, 390, 510);
  scene.add(sun, sun.target, rim, new THREE.HemisphereLight(c.bounce, c.sun, final ? 0.19 : 1.15));
  counter(scene, rig.counter);
  if (final) {
    scene.environment = reflections(renderer);
    scene.environmentIntensity = 0.58;
    for (const finish of [rig.counter, rig.walnut]) {
      finish.envMap = scene.environment;
      finish.envMapIntensity = 0.22;
    }
    return defocus(renderer, scene, camera);
  }
  scene.background = new THREE.Color(c.slate);
  rig.model.getObjectByName('Lettering').visible = false;
  const clay = new THREE.MeshStandardMaterial({ color: c.clay, roughness: 0.82, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  const lines = new THREE.MeshBasicMaterial({ color: c.wire, wireframe: true });
  for (const part of [...scene.children]) {
    if (part.isMesh) part.material = clay;
  }
  rig.model.traverse(part => {
    if (part.isMesh && part.material !== lines) {
      part.material = clay;
      if (pass === 'wire') part.add(new THREE.Mesh(part.geometry, lines));
    }
  });
  return () => {};
}
