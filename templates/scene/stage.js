import {
  ACESFilmicToneMapping, Color, MathUtils, MeshBasicMaterial, MeshStandardMaterial,
  PCFShadowMap, PerspectiveCamera, Scene, WebGLRenderer,
} from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { lightScene } from './lighting.js';

const SUBJECT_LAYER = 1;
const FRAME_WIDTH = .305; // metres at the target plane on a narrow screen
const FRAME_HEIGHT = .323; // include the support foot and room above the finial

export function createStage(canvas, subject) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;
  const scene = new Scene();
  const camera = new PerspectiveCamera();
  const { target, eye, fov } = lightScene({ scene, renderer, camera });
  const distance = eye.distanceTo(target);
  scene.add(subject);
  subject.traverse(node => node.layers.enable(SUBJECT_LAYER));
  camera.position.copy(eye);
  const controls = new OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.minDistance = distance * .43;
  controls.maxDistance = distance * 1.6;
  controls.minPolarAngle = .25;
  controls.maxPolarAngle = Math.PI / 2;
  controls.update();
  controls.saveState();

  const clay = new MeshStandardMaterial({ color: new Color(.46, .414, .34), roughness: .72 });
  const fill = new MeshBasicMaterial({
    color: new Color(.008, .025, .03), polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1,
  });
  const wire = new MeshBasicMaterial({
    color: new Color(.21, .61, .49), wireframe: true, depthWrite: false, toneMapped: false,
  });

  function resize(top, bottom) {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    if (!width || !height) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(3_200_000 / (width * height))));
    renderer.setSize(width, height, false);
    const clearHeight = Math.max(.4, 1 - (top + bottom) / height);
    const metres = Math.max(FRAME_WIDTH * height / width, FRAME_HEIGHT / clearHeight);
    const fit = 2 * Math.atan(metres / (2 * distance));
    camera.fov = Math.max(fov, MathUtils.radToDeg(fit));
    camera.setViewOffset(width, height, 0, (bottom - top) / 2, width, height);
  }
  function paint(pass) {
    scene.overrideMaterial = pass === 'clay' ? clay : pass === 'wire' ? fill : null;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    if (pass !== 'wire') return;
    // Draw visible triangles over the depth buffer, excluding the table.
    const background = scene.background;
    const layers = camera.layers.mask;
    renderer.autoClear = false;
    scene.background = null;
    camera.layers.set(SUBJECT_LAYER);
    scene.overrideMaterial = wire;
    try {
      renderer.render(scene, camera);
    } finally {
      renderer.autoClear = true;
      scene.background = background;
      camera.layers.mask = layers;
      scene.overrideMaterial = null;
    }
  }
  function pixelsFor(metres) {
    const depth = camera.position.distanceTo(controls.target);
    return metres * canvas.clientHeight * camera.projectionMatrix.elements[5] / (2 * depth);
  }
  return { controls, camera, resize, paint, pixelsFor };
}
