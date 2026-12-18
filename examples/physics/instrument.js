import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { RIG } from './mechanics.mjs';
import { colors, materials } from './materials.js';

// Model in millimetres, with the axle as the local origin of the moving assembly.
const mm = metres => metres * 1000;
const { PI, sin, cos } = Math;
const axle = [0, 313, 6];

function place(parent, child, x = 0, y = 0, z = 0) {
  parent.add(child);
  child.position.set(x, y, z);
  return child;
}

function mesh(parent, geometry, material, ...position) {
  const part = new THREE.Mesh(geometry, material);
  part.castShadow = part.receiveShadow = true;
  return place(parent, part, ...position);
}

function turn(parent, material, profile, x = 0, y = 0, z = 0, segments = 48, cut = false) {
  const points = profile.map(([r, h]) => new THREE.Vector2(r, h));
  const geometry = new THREE.LatheGeometry(points, segments, cut ? PI / 2 : -PI, cut ? PI : 2 * PI);
  const uv = geometry.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, geometry.attributes.position.getY(i) / 156);
  return mesh(parent, geometry, material, x, y, z);
}

function spindle(parent, material, radius, length, x, y, z, axis = 'y', sides = 40) {
  const part = mesh(parent, new THREE.CylinderGeometry(radius, radius, length, sides), material, x, y, z);
  if (axis === 'z') part.rotation.x = PI / 2;
  if (axis === 'x') part.rotation.z = PI / 2;
  return part;
}

function block(parent, material, width, height, depth, radius, ...position) {
  return mesh(parent, new RoundedBoxGeometry(width, height, depth, 2, radius), material, ...position);
}

function tube(parent, material, points, radius, segments = 32) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)), false, 'catmullrom', 0.35);
  return mesh(parent, new THREE.TubeGeometry(curve, segments, radius, 8), material);
}

function pin(parent, m, x, y, z, radius, angle) {
  spindle(parent, m.bronze, radius * 1.25, 2, x, y, z, 'z');
  spindle(parent, m.steel, radius, 2.4, x, y, z + 1, 'z');
  block(parent, m.iron, radius * 1.61, radius * 0.27, 0.24, 0.11, x, y, z + 2.23).rotation.z = angle;
}

function foot(parent, m) {
  // Rounded, bevelled boards. Grain stays at the same scale across all four mouldings.
  function board(material, width, depth, y, height, radius, bevel) {
    const path = new THREE.Shape();
    const x = width / 2 - radius, z = depth / 2 - radius;
    for (const [i, a, b] of [[0, x, z], [1, -x, z], [2, -x, -z], [3, x, -z]]) {
      path.absarc(a, b, radius - bevel, i * PI / 2, (i + 1) * PI / 2);
    }
    const shape = new THREE.ExtrudeGeometry(path, {
      depth: height - 2 * bevel, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 6,
    });
    const uv = shape.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 360, uv.getY(i) / 160);
    mesh(parent, shape, material, 0, y + bevel, -36).rotation.x = -PI / 2;
  }
  board(m.iron, 424, 298, 0, 5, 28, 1);
  board(m.walnut, 450, 320, 5, 9, 33, 3);
  board(m.bronze, 443, 313, 14, 2, 30, 0.6);
  board(m.walnut, 439, 309, 16, 22, 28, 3.1);
  board(m.polish, 431, 301, 38, 1.5, 27, 0.45);
  board(m.walnut, 435, 305, 39.5, 5.5, 28, 2);
  const border = new THREE.Shape(), inset = new THREE.Path();
  for (const [i, x, z] of [[0, 182, 117], [1, -182, 117], [2, -182, -117], [3, 182, -117]]) {
    border.absarc(x, z, 22, i * PI / 2, (i + 1) * PI / 2);
    inset.absarc(x, z, 20.8, i * PI / 2, (i + 1) * PI / 2);
    const screw = place(parent, new THREE.Group(), x * 1.032, 44.4, z - 36);
    screw.rotation.x = -PI / 2;
    pin(screw, m, 0, 0, 0, 4.5, 0.42 + i * 1.17);
  }
  border.holes.push(inset);
  mesh(parent, new THREE.ShapeGeometry(border), m.polish, 0, 45.18, -36).rotation.x = -PI / 2;
  const badge = place(parent, new THREE.Group(), 0, 24, 123);
  block(badge, m.bronze, 164, 27, 6, 2.9, 0, 0, -2);
  block(badge, m.enamel, 160, 23, 3, 1.2, 0, 0, 1);
  for (const side of [-1, 1]) pin(badge, m, 72 * side, 0, 2.5, 2.25, side * 0.7);
  const plaque = document.createElement('canvas');
  plaque.width = 1024;
  plaque.height = 128;
  const ink = plaque.getContext('2d');
  ink.font = '600 81px "Helvetica Neue", Arial, sans-serif';
  ink.fillStyle = colors.letter;
  ink.textAlign = 'center';
  const label = 'VALLEY STATION';
  for (let i = 0; i < label.length; i++) ink.fillText(label[i], 512 + (i - 6.5) * 69, 94);
  const letters = new THREE.CanvasTexture(plaque);
  letters.colorSpace = THREE.SRGBColorSpace;
  const sign = mesh(badge, new THREE.PlaneGeometry(124, 15.5),
    new THREE.MeshBasicMaterial({ map: letters, transparent: true, depthWrite: false }), 0, 0, 2.65);
  sign.castShadow = false;
  sign.name = 'Lettering';
}

function support(parent, m) {
  const post = place(parent, new THREE.Group(), -142, 45, -135);
  turn(post, m.enamel, [[0, 0], [42, 0], [43, 1], [43, 6], [41, 8], [29, 10], [27, 12],
    [25, 26], [22, 31], [19, 33], [16, 40], [14, 169], [16, 174], [16, 202], [0, 202]]);
  for (const [radius, h, width] of [[42, 6, 1.5], [25, 27, 4], [18, 39, 3], [16, 172, 5], [17, 194, 2]]) {
    spindle(post, m.polish, radius, width, 0, h, 0);
  }
  for (let i = 0; i < 4; i++) {
    const angle = (i + 0.5) * PI / 2;
    spindle(post, m.steel, 4.4, 5, cos(angle) * 35, 10, sin(angle) * 35, 'y', 6);
  }
  // Quarter bend, hollow bearing, bronze bushes and the through-pin.
  mesh(post, new THREE.TorusGeometry(66, 16, 24, 36, PI / 2), m.enamel, 66, 202, 0).rotation.z = PI / 2;
  spindle(post, m.enamel, 16, 76, 104, 268, 0, 'x');
  spindle(post, m.polish, 17, 5, 77, 268, 0, 'x');
  spindle(post, m.enamel, 23, 52, 142, 268, 0, 'z');
  spindle(post, m.bronze, 19, 13, 142, 268, 30, 'z');
  spindle(post, m.steel, 12, 108, 142, 268, 82, 'z');
  spindle(post, m.enamel, 19, 84, 142, 268, 78, 'z');
  for (const z of [42, 114]) spindle(post, m.polish, 20, 4, 142, 268, z, 'z');
}

function yoke(parent, m) {
  const end = mm(RIG.crank);
  const arm = new THREE.Shape();
  arm.moveTo(-64, 11);
  arm.bezierCurveTo(-33, 11, -23, 17, 0, 17);
  arm.bezierCurveTo(43, 17, 80, 6, end, 7.5);
  arm.lineTo(end, -7.5);
  arm.bezierCurveTo(80, -6, 43, -17, 0, -17);
  arm.bezierCurveTo(-23, -17, -33, -11, -64, -11);
  arm.closePath();
  mesh(parent, new THREE.ExtrudeGeometry(arm, {
    depth: 19, bevelSegments: 4, bevelThickness: 3, bevelSize: 3,
  }), m.enamel, 0, 0, -9.5);
  tube(parent, m.polish, [[20, 0, 12.3], [65, 0, 12.3], [end - 9, 0, 12.3]], 1);
  spindle(parent, m.enamel, 25, 32, 0, 0, 0, 'z');
  spindle(parent, m.polish, 21, 5, 0, 0, 17, 'z');
  spindle(parent, m.iron, 18, 4, 0, 0, 21, 'z');
  spindle(parent, m.bronze, 13, 6, 0, 0, 24, 'z', 6);
  pin(parent, m, 0, 0, 27, 8, -0.65);
  // Balancing weight at the short end of the lever.
  spindle(parent, m.polish, 17, 5, -56, 0, 0, 'x');
  turn(parent, m.brass, [[0, -19], [14, -19], [17, -16], [19, -11], [19, 10],
    [17, 15], [14, 18], [0, 18]], -77, 0, 0).rotation.z = -PI / 2;
  spindle(parent, m.iron, 19.5, 4, -77, 0, 0, 'x');
  spindle(parent, m.steel, 8, 4, -97, 0, 0, 'x', 6);
  spindle(parent, m.enamel, 13, 31, end, 0, 0, 'z');
  spindle(parent, m.steel, 5, 44, end, 0, 31, 'z');
  spindle(parent, m.bronze, 8, 14, end, 0, 22, 'z');
  pin(parent, m, end, 0, 52, 6, 0.5);
  turn(parent, m.bronze, [[0, -52], [26, -52], [26, -46], [20, -43], [15, -42],
    [12, -39], [10, -30], [15, -28], [15, -21], [0, -21]]);
  spindle(parent, m.polish, 13, 4, 0, -36, 0);
}

function shell(parent, m, cut) {
  const start = mm(RIG.wallY), radius = mm(RIG.wallR);
  const flare = d => [radius + (d - start) * RIG.slope, -d];
  // Follow the inner meridian down to the sound bow, then return along the outside.
  const profile = [[0, -55], [24, -55], [35, -58], [44, -63], [49, -70], [53, -81],
    [56, -99], [59, -119], [64, -136], flare(start), flare(190), [103, -197],
    [108, -197], [110, -195], [110, -191], [109, -189], [104, -187], [102, -185],
    [100, -181], [97, -178], [94, -176], [89, -170], [81, -158], [75, -146],
    [69, -132], [65, -115], [62, -92], [60, -80], [57, -71], [52, -63],
    [45, -57], [34, -51], [24, -48], [0, -48]];
  const casting = turn(parent, m.brass.clone(), profile, 0, 0, 0, 128, cut);
  const shades = [];
  for (let i = 0; i < casting.geometry.attributes.position.count; i++) {
    const row = i % profile.length;
    const ao = row < 12 ? 0.12 + row * 0.041 : row > 30 ? 0.6 : 1;
    shades.push(ao, ao, ao);
  }
  casting.geometry.setAttribute('color', new THREE.Float32BufferAttribute(shades, 3));
  casting.material.vertexColors = true;
  if (cut) {
    for (const side of [-1, 1]) {
      const path = new THREE.Shape(profile.map(([r, h]) => new THREE.Vector2(r * side, h)));
      mesh(parent, new THREE.ShapeGeometry(path), m.polish);
    }
  }
  for (const [r, h, width, material] of [
    [107, 196.3, 0.9, m.polish], [109.8, 192, 0.55, m.recess], [99.4, 181, 1.1, m.polish],
    [96.5, 178, 0.75, m.recess], [80.6, 158, 1.7, m.polish], [78.7, 154, 0.9, m.recess],
    [76.9, 150, 0.65, m.recess], [61.5, 89, 1.25, m.polish], [60.7, 85, 0.7, m.recess],
    [59.3, 79, 2.15, m.polish], [55.6, 69, 1.05, m.recess], [43.4, 56, 1.4, m.polish],
  ]) {
    const band = mesh(parent, new THREE.TorusGeometry(r, width, 8, 128, cut ? PI : 2 * PI),
      material, 0, -h, 0);
    band.rotation.x = -PI / 2;
  }
  if (!cut) makerMark(parent, m);
}

// Raised alpine seal. Its outline follows the radius of the flared waist.
function makerMark(parent, m) {
  const crest = place(parent, new THREE.Group());
  crest.rotation.y = -0.22;
  const wrap = ([x, y]) => {
    const d = 118 - y;
    const r = d < 115 ? 62 + (d - 92) * 3 / 23 : d < 132 ? 65 + (d - 115) * 4 / 17 : 69 + (d - 132) * 6 / 14;
    return [sin(x / r) * (r + 0.24), -d, cos(x / r) * (r + 0.24)];
  };
  function line(points, radius) {
    const path = points.flatMap(([x, y], i) => {
      const [a, b] = points[i + 1] ?? points[i];
      return i === points.length - 1 ? [[x, y]] : Array.from({ length: 6 }, (_, j) => [x + (a - x) * j / 6, y + (b - y) * j / 6]);
    });
    tube(crest, m.recess, path.map(wrap), radius, path.length * 2);
  }
  line([[-28, -8], [-15, 6], [-9, 1], [2, 15], [22, -8], [-28, -8]], 1.13);
  line([[-16, -8], [-9, 1]], 1.02);
  line([[-5, 6], [2, 2], [6, 6], [12, 3]], 0.85);
  line([[-16, -13], [14, -13]], 0.85);
  line([[-8, -17], [6, -17]], 0.72);
  spindle(crest, m.recess, 3.8, 1.6, ...wrap([20, 10]), 'z').rotation.z = -0.3;
}

function clapper(parent, m) {
  const length = mm(RIG.length);
  spindle(parent, m.bronze, 7, 19, 0, 0, 0, 'z');
  pin(parent, m, 0, 0, 10, 4, -0.8);
  spindle(parent, m.steel, 3.6, length, 0, -length / 2, 0);
  mesh(parent, new THREE.SphereGeometry(mm(RIG.ball), 48, 32), m.blued, 0, -length, 0);
  spindle(parent, m.polish, 6, 6, 0, -length + 16, 0);
  turn(parent, m.bronze, [[0, -34], [4, -34], [7, -31], [7, -27], [5, -25],
    [4, -19], [6, -16], [6, -13], [0, -13]], 0, -length, 0, 32);
}

function pullCord(parent, m) {
  const grip = mm(RIG.cord);
  spindle(parent, m.bronze, 9, 10, 0, 0, 0, 'z');
  spindle(parent, m.polish, 5, 12, 0, -11, 0);
  spindle(parent, m.rope, 3.8, grip - 40, 0, -(grip - 40) / 2 - 14, 0);
  // Seven twisted strands around a continuous core, including one flax tracer.
  for (let i = 0; i < 7; i++) {
    const points = Array.from({ length: 125 }, (_, j) => {
      const angle = 2 * PI * (i / 7 + j / 20);
      return [3.45 * sin(angle), -15 - (grip - 41) * j / 124, 3.45 * cos(angle)];
    });
    tube(parent, i === 0 ? m.flax : m.rope, points, i === 0 ? 1.1 : 1.65, 135);
  }
  for (const h of [17, 21, 78, 82]) spindle(parent, m.lacquer, 5.9, 3.7, 0, -h, 0);
  turn(parent, m.lacquer, [[0, -32], [6, -32], [11, -30], [14, -26], [16, -20],
    [16, -15], [15, -10], [10, 1], [9, 11], [10, 16], [11, 20], [10, 24], [0, 24]], 0, -grip, 0);
  spindle(parent, m.polish, 8, 9, 0, -grip + 27, 0);
  for (const [r, h] of [[10, 9], [10.1, 5], [16.5, -19], [8, -32]]) spindle(parent, m.polish, r, 2, 0, -grip + h, 0);
}

export function instrument(scene) {
  const m = materials();
  const model = place(scene, new THREE.Group());
  foot(model, m);
  support(model, m);
  const bell = place(model, new THREE.Group(), ...axle);
  const tongue = place(bell, new THREE.Group(), 0, -mm(RIG.hinge), 0);
  const cord = place(bell, new THREE.Group(), mm(RIG.crank), 0, 40);
  yoke(bell, m);
  const whole = place(bell, new THREE.Group()), section = place(bell, new THREE.Group());
  shell(whole, m, false);
  shell(section, m, true);
  clapper(tongue, m);
  pullCord(cord, m);
  return {
    model, bell, cord, counter: m.counter, walnut: m.walnut,
    cutaway(enabled) {
      whole.visible = !enabled;
      section.visible = enabled;
    },
    pose({ theta, phi, cord: tilt }) {
      bell.rotation.z = theta;
      tongue.rotation.z = phi - theta;
      cord.rotation.z = tilt - theta;
    },
  };
}
