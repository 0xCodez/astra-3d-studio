import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import lensURL from './meridian.glb?url';
import hallURL from './gallery.glb?url';

import atlasURL from '../../studio/atlas/models/atlas.glb?url';
import skiffURL from '../../studio/atlas/models/skiff.glb?url';

const assets = { lens: lensURL, hall: hallURL, atlas: atlasURL, skiff: skiffURL };
const loader = new GLTFLoader();
const cache = new Map();

async function readModel(id) {
  const { scene, cameras } = await loader.loadAsync(assets[id]);
  scene.updateMatrixWorld(true);
  const meshes = [];
  const materials = new Set();
  scene.traverse(mesh => {
    if (!mesh.isMesh) return;
    const { material, geometry } = mesh;
    const glass = material.transmission > 0;
    // The roofless gallery is a cutaway. Its exterior walls would clip the key.
    mesh.castShadow = !glass && !/wall|dado|rail|pavement/.test(mesh.userData.name);
    mesh.receiveShadow = true;
    meshes.push({ mesh, geometry, material, glass });
    materials.add(material);
  });
  if (id === 'hall') materials.forEach(galleryLight);
  // Frame the two production exports on the same virtual table. Keep source
  // coordinates intact, including node pivots, when switching material passes.
  const vessel = id === 'atlas' || id === 'skiff';
  if (vessel) {
    const bounds = new THREE.Box3().setFromObject(scene, true);
    const scale = 2 / Math.max(...bounds.getSize(new THREE.Vector3()).toArray());
    scene.scale.multiplyScalar(scale);
    scene.position.sub(bounds.getCenter(new THREE.Vector3()).multiplyScalar(scale));
    scene.updateMatrixWorld(true);
  }
  return { id, scene, vessel, camera: cameras[0], meshes, materials: [...materials] };
}

export function loadModel(id) {
  if (!cache.has(id)) {
    cache.set(id, readModel(id).catch(error => {
      cache.delete(id);
      throw error;
    }));
  }
  return cache.get(id);
}

// A few soft local occluders under the gallery steps and column feet supplement
// the directional shadow. Distances match the architectural drawing in metres.
function galleryLight(material) {
  material.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec3 hall;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n hall = (modelMatrix * vec4(position, 1.)).xyz;'
    );
    shader.fragmentShader = 'varying vec3 hall;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec2 point = vec2(abs(hall.x), hall.z);
        float back = max(0., point.y + 2.56);
        float side = max(0., 2.92 - point.x);
        float footprint = min(
          length(max(abs(point - vec2(1.56,-1.70)) - .285, vec2(0.))),
          length(max(abs(point - vec2(2.46,-1.98)) - .285, vec2(0.)))
        );
        float stepEdge = max(0., length(point) - .96);
        float foot = min(footprint, stepEdge);
        float ground = exp(-max(0., hall.y) * 13.);
        float corner = min(min(side, back), foot);
        outgoingLight *= 1. - ground * (.52 * exp(-corner * 6.) + .28 * exp(-corner * 28.));
        outgoingLight *= 1. - .31 * exp(-length(vec2(side, back)) * 2.6);
        outgoingLight *= 1. - .22 * smoothstep(3.5, 5., hall.y);
        #include <opaque_fragment>`
    );
  };
}

// The softboxes only appear in reflections. Nothing is fetched for the environment.
function softboxes(renderer) {
  const room = new THREE.Scene();
  room.background = new THREE.Color(.009, .014, .017);
  const quad = new THREE.PlaneGeometry();
  const white = new THREE.Color(1, .92, .81);
  const amber = new THREE.Color(1, .62, .34);
  const ice = new THREE.Color(.41, .8, 1);
  function panel(x, y, z, width, height, angle, tint, power) {
    const card = new THREE.Mesh(quad, new THREE.MeshBasicMaterial({
      color: tint.clone().multiplyScalar(power), toneMapped: false, side: THREE.DoubleSide,
    }));
    card.position.set(x, y, z).setLength(4);
    card.lookAt(0, 0, 0);
    card.rotateZ(angle);
    card.scale.set(width, height, 1);
    room.add(card);
  }
  panel(-.59, -.39, .75, 4.2, 1.1, -.45, white, 1.72);
  panel(-.88, -.11, .65, .24, 3.1, -.37, ice, 8.5);
  panel(-.69, .22, .68, .45, 1.22, -.46, ice, 9);
  panel(-.8, .5, .12, 2.2, 4.1, .18, white, 3.7);
  panel(-.28, .84, -.72, 5, .91, -.32, ice, 7.5);
  panel(.15, .72, .48, 5.5, .32, -.05, white, 7);
  panel(.78, .2, -.63, .52, 6.7, .07, amber, 6);
  panel(.94, .35, .27, 2.9, 3.8, -.12, white, 1.5);
  panel(-.12, .14, 1, .17, 2.7, -.43, ice, 9);
  panel(.31, -.46, -.85, 4, 1, -.28, amber, 1.4);

  const generator = new THREE.PMREMGenerator(renderer);
  const environment = generator.fromScene(room, .008, .05, 20, { size: 256 });
  generator.dispose();
  room.children.forEach(card => card.material.dispose());
  quad.dispose();
  return environment;
}

function plinth() {
  const surface = new THREE.MeshStandardMaterial({
    color: new THREE.Color(.014, .017, .015), roughness: .78, envMapIntensity: .11,
  });
  // Local XY on the plane is world X and -Z. The soft occlusion bands follow
  // the two actual points of contact, the guard beads and the fluted heel.
  surface.onBeforeCompile = shader => {
    shader.vertexShader = 'varying vec2 desk;\n' + shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n desk = position.xy;'
    );
    shader.fragmentShader = 'varying vec2 desk;\n' + shader.fragmentShader.replace(
      '#include <opaque_fragment>', `
        vec2 offset = desk - vec2(0., .064);
        float contact = min(abs(desk.y - .012), abs(desk.y - .12));
        vec2 edge = vec2(desk.x, max(0., contact - .011)) / vec2(.013,.004);
        vec2 shade = vec2(desk.x, max(0., abs(offset.y) - .059)) / vec2(.039,.019);
        outgoingLight *= 1. - .84 * exp(-dot(shade, shade));
        outgoingLight *= 1. - .96 * exp(-dot(edge, edge));
        outgoingLight *= .1 + .9 * exp(-dot(offset, offset) * 36.);
        #include <opaque_fragment>`
    );
  };
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), surface);
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -.00002;
  floor.receiveShadow = true;
  return floor;
}

// A solid depth-tested surface keeps the rear triangles out of the wire study.
// Expand each shared geometry only the first time Wire is actually requested.
const edges = new WeakMap();
function wired(source) {
  if (edges.has(source)) return edges.get(source);
  const geometry = source.index ? source.toNonIndexed() : source.clone();
  const count = geometry.attributes.position.count;
  const corners = new Uint8Array(count * 3);
  for (let i = 0; i < count; i++) corners[i * 3 + i % 3] = 255;
  geometry.setAttribute('corner', new THREE.Uint8BufferAttribute(corners, 3, true));
  edges.set(source, geometry);
  return geometry;
}

function draftingMaterial(copper = false) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    vertexShader: `
      attribute vec3 corner;
      varying vec3 bary;
      varying vec3 facing;
      void main() {
        bary = corner;
        facing = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
      }`,
    fragmentShader: `
      varying vec3 bary;
      varying vec3 facing;
      void main() {
        vec3 slope = max(fwidth(bary), vec3(.00001));
        vec3 distancePx = bary / slope;
        vec3 lines = (1. - smoothstep(vec3(.04), vec3(.96), distancePx)) / (1. + 1.7 * slope);
        float stroke = max(max(lines.x, lines.y), lines.z);
        float light = .56 + .44 * dot(facing, vec3(-.5,.6,.62));
        vec3 fill = vec3(.017,.04,.047) * light;
        vec3 ink = ${copper ? 'vec3(.99,.53,.21)' : 'vec3(.27,.76,.69)'} * (.22 + .78 * light);
        gl_FragColor = vec4(mix(fill, ink, stroke), 1.);
        #include <colorspace_fragment>
      }`,
  });
}

export function createStudio(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(.005, .009, .011);
  scene.environment = softboxes(renderer).texture;
  const floor = plinth();
  const key = new THREE.DirectionalLight(new THREE.Color(1, .84, .67));
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.radius = 6;
  key.shadow.bias = -.00012;
  const rim = new THREE.DirectionalLight(new THREE.Color(.45, .71, 1));
  rim.position.set(.2, .55, -1);
  const warm = new THREE.PointLight(new THREE.Color(1, .69, .38));
  warm.position.set(-1.18, 2.76, -1.27);
  const cool = new THREE.PointLight(new THREE.Color(.37, .68, 1));
  cool.position.set(1.64, 2.08, -1.19);
  scene.add(floor, key, key.target, rim, warm, cool);

  const clay = new THREE.MeshStandardMaterial({
    color: new THREE.Color(.47, .43, .36), roughness: .68, side: THREE.DoubleSide,
  });
  // Closed meshes cast from the back face so grazed relief stays free of stripes.
  clay.shadowSide = THREE.BackSide;
  const galleryClay = clay.clone();
  galleryClay.side = THREE.FrontSide;
  galleryLight(galleryClay);
  const wire = draftingMaterial();
  const copper = draftingMaterial(true);
  let active;
  function show(model, pass) {
    if (model !== active) {
      if (active) scene.remove(active.scene);
      active = model;
      scene.add(model.scene);
    }
    const hall = model.id === 'hall';
    const plaster = hall ? galleryClay : clay;
    for (const { mesh, material, geometry, glass } of model.meshes) {
      mesh.visible = !glass || pass === 'final';
      mesh.geometry = pass === 'wire' ? wired(geometry) : geometry;
      const line = /^(?:Pale gold|Blued iris|Vermilion|Gilt)/.test(material.name) ? copper : wire;
      mesh.material = pass === 'wire' ? line : pass === 'clay' ? plaster : material;
    }
    const study = pass === 'clay';
    const vessel = model.vessel;
    scene.fog = hall || vessel ? null : new THREE.Fog(scene.background, .51, .77);
    floor.visible = !hall && !vessel;
    key.position.set(...(vessel ? [3, 4, 5] : hall ? [-2, 6.4, 2.7] : [-.15, .27, .115]));
    key.target.position.set(...(vessel ? [0, 0, 0] : hall ? [0, 1.55, -.7] : [0, .04, -.06]));
    key.intensity = vessel ? 3.1 : hall ? 1.59 : 1.55;
    const extent = vessel ? 1.55 : hall ? 5.7 : .129;
    key.shadow.normalBias = vessel ? .001 : hall ? .002 : .000028;
    Object.assign(key.shadow.camera, {
      left: -extent, right: extent, bottom: -extent, top: extent,
      near: .05, far: vessel ? 11 : hall ? 16 : .8,
    });
    key.shadow.camera.updateProjectionMatrix();
    rim.intensity = vessel ? 2.1 : hall ? .14 : .81;
    warm.intensity = hall ? 2.4 : 0;
    cool.intensity = hall ? 1.45 : 0;
    scene.environmentIntensity = vessel ? .89 : hall ? .5 : .65;
    scene.environmentRotation.set(0, hall ? .25 : 0, 0);
    renderer.toneMappingExposure = study ? .85 : 1;
    renderer.shadowMap.needsUpdate = true;
  }
  return {
    show,
    restore() {
      // Context loss already invalidated the old GPU handles.
      scene.environment = softboxes(renderer).texture;
      renderer.shadowMap.needsUpdate = true;
    },
    resize(width, height) {
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3_200_000 / (width * height))));
      renderer.setSize(width, height, false);
    },
    draw(camera) { renderer.render(scene, camera); },
  };
}
