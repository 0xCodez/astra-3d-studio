import {
  BoxGeometry, Group, InstancedMesh, LatheGeometry, Mesh, Object3D, SphereGeometry,
  TorusGeometry, Vector2,
} from 'three';

const MM = .001;
const TURN = Math.PI * 2;
const QUARTER = TURN / 4;

// Model the instrument in millimetres. One conversion at the root puts it on a
// metre stage. Y points up. The viewer initially looks at the +Z face.
export function createSubject(materials) {
  const { brass, bronze, silver, enamel, ink } = materials;
  const subject = new Group();
  subject.name = 'Calibration gyroscope';
  subject.scale.setScalar(MM);

  function attach(parent, object, x = 0, y = 0, z = 0) {
    object.position.set(x, y, z);
    parent.add(object);
    return object;
  }
  function pivot(parent, name, y = 0) {
    const group = attach(parent, new Group(), 0, y);
    group.name = name;
    return group;
  }
  function turn(parent, material, profile) {
    const points = profile.map(([radius, y]) => new Vector2(radius, y));
    return attach(parent, new Mesh(new LatheGeometry(points, 96), material));
  }
  function bead(parent, material, radius, thickness, z) {
    return attach(parent, new Mesh(new TorusGeometry(radius, thickness, 8, 96), material), 0, 0, z);
  }
  function hoop(parent, material, inside, outside, depth) {
    const h = depth / 2;
    const bevel = .45;
    const band = turn(parent, material, [
      [inside + bevel, -h], [outside - bevel, -h], [outside, -h + bevel],
      [outside, h - bevel], [outside - bevel, h], [inside + bevel, h],
      [inside, h - bevel], [inside, -h + bevel], [inside + bevel, -h],
    ]);
    band.rotation.x = QUARTER;
  }
  function graduations(parent, count, radius, z, material) {
    const ticks = new InstancedMesh(new BoxGeometry(), material, count);
    const mark = new Object3D();
    for (let i = 0; i < count; i++) {
      const angle = TURN * i / count;
      const major = i % 5 === 0;
      mark.rotation.z = angle;
      mark.position.set(-radius * Math.sin(angle), radius * Math.cos(angle), z);
      mark.scale.set(major ? 1.1 : .49, major ? 5 : 2.65, .19);
      mark.updateMatrix();
      ticks.setMatrixAt(i, mark.matrix);
    }
    parent.add(ticks);
  }
  function bearings(parent, start, end, horizontal) {
    for (const sign of [-1, 1]) {
      const pin = turn(parent, brass, [
        [0, start], [3, start], [3, end - 6], [5, end - 6], [6, end - 5],
        [6, end - 2], [5, end - 1], [2.6, end - 1], [2.6, end], [0, end],
      ]);
      pin.rotation.z = horizontal ? sign * QUARTER : sign === 1 ? 0 : Math.PI;
    }
  }

  // The flat sole sits exactly on y = 0.
  turn(subject, ink, [[0, 0], [58, 0], [61, 1], [61, 4], [0, 4]]);
  turn(subject, brass, [[0, 3], [63, 3], [65, 5], [65, 7], [64, 8], [0, 8]]);
  turn(subject, enamel, [[0, 7], [63, 7], [63, 13], [60, 16], [52, 18], [0, 18]]);
  turn(subject, bronze, [[0, 16], [59, 16], [57, 18], [39, 21], [34, 25], [0, 25]]);
  turn(subject, brass, [[0, 23], [36, 23], [37, 24], [37, 26], [35, 28], [0, 28]]);
  turn(subject, enamel, [[0, 27], [34, 27], [27, 29], [19, 35], [16, 42], [16, 52], [0, 52]]);
  turn(subject, brass, [[0, 50], [18, 50], [19, 51], [19, 54], [16, 56], [13, 60], [13, 67], [0, 67]]);

  const frame = pivot(subject, 'Frame', 168);
  hoop(frame, bronze, 97, 106, 10);
  for (const side of [-1, 1]) {
    bead(frame, brass, 105.1, .73, side * 4.9);
    bead(frame, brass, 97.9, .73, side * 4.9);
    graduations(frame, 120, 101.5, side * 5, brass);
  }
  bearings(frame, 87, 113, true);
  const crown = turn(frame, brass, [[0, 105], [7, 105], [7, 108], [5, 110], [0, 110]]);
  crown.name = 'Finial seat';
  attach(frame, new Mesh(new SphereGeometry(5.7, 32, 16), enamel), 0, 113);

  // Each bearing axis passes through the centre of the next frame.
  const cradle = pivot(frame, 'Cradle');
  hoop(cradle, brass, 82, 90, 7);
  for (const side of [-1, 1]) bead(cradle, enamel, 86, 1.65, side * 3.2);
  bearings(cradle, 70, 94, false);
  const bearing = pivot(cradle, 'Bearing');
  hoop(bearing, silver, 66, 73, 6);
  for (const side of [-1, 1]) bead(bearing, brass, 69.5, 1.16, side * 2.8);
  bearings(bearing, 37, 77, true);

  const axle = pivot(bearing, 'Axle');
  axle.rotation.z = -QUARTER;
  const rotor = pivot(axle, 'Rotor');
  attach(rotor, new Mesh(new SphereGeometry(42, 64, 40), enamel));
  for (const side of [-1, 1]) {
    const hub = turn(rotor, bronze, [[0, 37], [17, 37], [17, 39], [15, 41], [9, 42], [6, 46], [0, 46]]);
    hub.rotation.x = side === 1 ? 0 : Math.PI;
    const rim = bead(rotor, brass, 41, .68, 0);
    rim.rotation.x = QUARTER;
    rim.position.y = side * 9;
  }
  turn(rotor, brass, [[41.6, -4], [43, -3], [43, 3], [41.6, 4]]);
  for (let i = 0; i < 4; i++) bead(rotor, brass, 41.85, .37, 0).rotation.y = i * TURN / 8;
  for (let i = 0; i < 12; i++) {
    const angle = TURN * i / 12;
    attach(rotor, new Mesh(new SphereGeometry(1.5, 12, 8), ink), 42.55 * Math.sin(angle), 0, 42.55 * Math.cos(angle));
  }

  subject.traverse(node => {
    if (node.isMesh) node.castShadow = node.receiveShadow = true;
  });
  return subject;
}
