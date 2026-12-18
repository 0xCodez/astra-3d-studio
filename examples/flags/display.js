import * as THREE from 'three';
import { HOUSES, paint, TAU } from './tokens.js';
import { textile, hardware } from './loom.js';
import { silkFragment, silkVertex } from './silk.js';
import { makePattern } from './crests.js';
import { arcade } from './arcade.js';

const MOUNT = [
  { x: -1.71, y: .038, z: -.43, yaw: .183, phase: -1.442 },
  { x: 0, y: 0, z: 0, yaw: 0, phase: .213 },
  { x: 1.71, y: .038, z: -.43, yaw: -.183, phase: 1.781 },
];
const MODES = ['final', 'clay', 'wire'];
const PIXELS = 2400000;

export function display(canvas, seed) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.053;
  renderer.autoClear = false;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(28, 1, .024, 75);
  const room = arcade(renderer, seed);
  const fabric = textile(), fasteners = hardware();
  const patterns = new Map();
  const clothTime = { value: 0 }, wind = { value: 0 }, mode = { value: 0 };
  const models = MOUNT.map(({x, y, z, yaw, phase}) => {
    const uniforms = {
      uTime: clothTime, uWind: wind, uPass: mode,
      uPhase: { value: phase }, uGold: { value: paint('inlay') }, uSky: { value: paint('fog') },
      uDye: { value: null }, uThread: { value: null }, uMetal: { value: 1 }, uCrest: { value: null },
    };
    const finish = new THREE.ShaderMaterial({
      uniforms, vertexShader: silkVertex, fragmentShader: silkFragment,
      side: THREE.DoubleSide, name: 'Meridian · embroidered textile',
    });
    const standard = new THREE.Group();
    for (const geometry of [fabric, fasteners]) {
      const mesh = new THREE.Mesh(geometry, finish);
      // Cloth positions are evaluated in the vertex shader.
      mesh.frustumCulled = false;
      standard.add(mesh);
    }
    standard.position.set(x,y,z);
    standard.rotation.y = yaw;
    scene.add(standard);
    return uniforms;
  });
  let activeHouse;
  function choose(name) {
    if (name === activeHouse) return;
    activeHouse = name;
    const selected = HOUSES.findIndex(house => house.name === name);
    models.forEach((uniforms, index) => {
      const house = HOUSES[(selected + index + HOUSES.length - 1) % HOUSES.length];
      if (!patterns.has(house.name)) patterns.set(house.name, makePattern(house.motif));
      uniforms.uDye.value = house.dye;
      uniforms.uThread.value = house.thread;
      uniforms.uMetal.value = house.metal;
      uniforms.uCrest.value = patterns.get(house.name);
    });
  }

  let width, height;
  function resize(w,h) {
    const scale = Math.min(devicePixelRatio, 2, Math.sqrt(PIXELS/(w*h)));
    width = Math.max(1,Math.round(w*scale));
    height = Math.max(1,Math.round(h*scale));
    renderer.setSize(width,height,false);
    room.resize(width,height);
  }
  function render(lens, state, changed) {
    choose(state.house);
    const { x, y, z, yaw, pitch, span, offset, macro } = lens;
    const distance = span * .5 / Math.tan(camera.fov * Math.PI / 360);
    const radius = distance * Math.cos(pitch);
    camera.position.set(x+Math.sin(yaw)*radius, y+Math.sin(pitch)*distance, z+Math.cos(yaw)*radius);
    camera.lookAt(x,y,z);
    camera.setViewOffset(width,height,0,height*offset,width,height);
    camera.updateMatrixWorld();
    mode.value = MODES.indexOf(state.pass);
    clothTime.value = state.cycle * TAU;
    wind.value = state.wind / 100;
    renderer.clear();
    room.draw(camera, mode.value, macro, changed);
    renderer.render(scene,camera);
  }
  return { render, resize, lost: () => renderer.getContext().isContextLost() };
}
