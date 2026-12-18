import * as THREE from 'three';

const TAU = 2 * Math.PI;
const mm = 0.001;
const smooth = THREE.MathUtils.smoothstep;

export const SIZE = Object.freeze({
  height: 0.423, radius: 0.176, foot: 0.099, diffuser: 0.232, flutes: 72, eyelet: 0.229,
});

// One indexed surface per finish. Profiles run from the bottom up and are given
// in millimetres as [radius, height, optional local visibility]. No UV seam is
// needed for the lathe: the grain and oxidation live in three dimensions.
class Turning {
  position = [];
  visibility = [];
  faces = [];
  isolines = [];

  add(profile, { sides = 128, cut, meridians = 32, hoops = 1 } = {}) {
    const first = this.visibility.length;
    for (let row = 0; row < profile.length; row++) {
      const [radius, height, cavity = 1] = profile[row];
      const offset = first + row * sides;
      for (let index = 0; index < sides; index++) {
        const angle = TAU * index / sides;
        const depth = cut ? cut(angle, radius, height) : 0;
        const distance = (radius + depth) * mm;
        this.position.push(Math.sin(angle) * distance, height * mm, Math.cos(angle) * distance);
        this.visibility.push(cavity);
        const a = offset + index;
        const b = offset + (index + 1) % sides;
        if (row % hoops === 0 || row === profile.length - 1) this.isolines.push(a, b);
        if (!row) continue;
        this.faces.push(a - sides, b - sides, a, b - sides, b, a);
        if (index % Math.max(1, Math.round(sides / meridians)) === 0) {
          this.isolines.push(a - sides, a);
        }
      }
    }
  }

  // A burnished trim with a real rolled edge, not a stripe painted on the body.
  lip(radius, height, width, thickness = width, sides = 128) {
    const section = [];
    for (let step = 0; step <= 10; step++) {
      const angle = TAU * step / 10 - Math.PI * 0.5;
      section.push([radius + Math.cos(angle) * width, height + Math.sin(angle) * thickness]);
    }
    this.add(section, { sides, hoops: 3 });
  }

  geometry() {
    const surface = new THREE.BufferGeometry();
    surface.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3));
    surface.setAttribute('visibility', new THREE.Float32BufferAttribute(this.visibility, 1));
    surface.setIndex(this.faces);
    surface.computeVertexNormals();
    return { surface, isolines: this.isolines };
  }
}

function carveFoot({ bronze, gold, dark, walnut }) {
  // Felt, undercut, fluted apron and the two steps of the spun bronze foot.
  dark.add([[0, 0], [91, 0, .35], [92, .7, .45], [92, 4, .6], [91, 5]]);
  bronze.add([
    [89, 2.7, .4], [95, 2.7, .6], [97, 3.1], [98.5, 4.2], [99, 5.5],
    [99, 6.6], [98.8, 7.3], [98, 8.1], [96, 8.5, .65], [95.5, 9, .5],
    [95.5, 16, .45], [96.5, 16.5], [97.3, 17.1], [97.4, 17.9],
    [96.8, 18.7], [95, 19.5], [86, 21.4], [84.8, 21.6], [84, 21.6, .65],
    [83.7, 20.9, .4], [83, 20.9, .4], [82.5, 21.9], [81.7, 22.3],
    [71, 24.2], [65, 26.2], [60, 29], [56, 32.5, .9], [55, 33, .45], [0, 33, .4],
  ], { sides: 192 });
  dark.add([[95.4, 8.4, .38], [96, 9.4], [96, 15.2], [95.2, 16.5, .42]], {
    sides: 864, meridians: 144, cut: angle => .38 * Math.cos(144 * angle),
  });
  gold.lip(98.55, 6.4, .55, .75, 192);
  gold.lip(96, 9.6, .68, .55, 192);
  gold.lip(96, 15.4, .68, .55, 192);
  gold.lip(78, 22.95, .5, .32);
  gold.lip(75.5, 23.45, .34, .23);
  dark.add([[50, 31, .45], [56.4, 32.3], [57, 33], [57, 35], [55.2, 36.3], [0, 36.3, .55]]);
  gold.lip(56.4, 34, .86, .65);

  // A continuous turned walnut blank: a low ogee foot and a concave waist.
  const blank = new THREE.SplineCurve([
    [50, 35.8], [53, 36.7], [54, 38.5], [53.6, 40], [51.5, 41.5], [44, 44],
    [38, 47], [32, 53], [28, 62], [25, 74], [22.4, 96], [21, 123],
    [21.4, 143], [22.8, 157], [25, 168], [28, 174], [28.4, 176], [26.8, 178],
  ].map(([radius, height]) => new THREE.Vector2(radius, height)));
  walnut.add(blank.getPoints(56).map(({ x, y }) => [
    x, y, .53 + .47 * smooth(y, 36, 41) * (1 - smooth(y, 173, 178)),
  ]), { hoops: 3 });
  // Matching inlay at the shoulder and heel.
  gold.lip(32.1, 53, .48, .58);
  gold.lip(23.55, 161, .4, .52);
  gold.lip(24.15, 164, .4, .52);
}

function carveSocket({ bronze, gold, dark }) {
  bronze.add([
    [0, 177], [27, 177, .55], [29, 178], [29.4, 179], [29.4, 181],
    [28.5, 181.8], [26, 182.4], [25.5, 183, .55], [25.5, 190, .65],
    [27, 191], [27, 192], [26.2, 193], [23, 194], [19, 196], [17.5, 198],
    [17, 200], [17, 209, .8], [17.6, 211], [21.3, 214], [28, 216],
    [32, 217.5], [33, 219], [33, 229, .65], [0, 229],
  ]);
  gold.lip(28.8, 180, .9, .8);
  gold.lip(26.5, 191.5, .86, .68);
  dark.add([[25.4, 182.2, .38], [25.9, 183.2], [25.9, 190], [25.4, 190.7, .38]], {
    sides: 384, meridians: 64, cut: angle => .38 * Math.cos(64 * angle),
  });
  gold.lip(32.5, 220, 1.1, .85);
  dark.add([[28, 223], [39, 224], [41, 226], [41, 233], [0, 233]]);
  gold.lip(40.2, 226.7, 1, .9);
}

function blowGlass({ glass, bronze, gold, dark }) {
  // The lower return and the three concentric rolls hold a separate glass
  // diffuser. Both are closed by the spun brass channel at the perimeter.
  glass.add([
    [36, 229, .55], [45, 228.5], [95, 228.6], [135, 229.4], [149, 230.8],
    [151, 230], [152, 228.2], [154, 227.4], [156, 228], [157.5, 230],
    [158.5, 230.5], [160, 228], [162, 227.3], [164, 228.8], [165, 231.5],
  ], { sides: 192 });
  bronze.add([
    [163, 231, .85], [163.9, 228.4], [165.5, 227.3], [168, 227.4], [169.5, 228.8],
    [170, 230], [170, 235], [169.6, 236], [164, 237],
  ], { sides: 224 });
  dark.lip(170, 232, .26, .42, 224);
  gold.lip(169, 229.6, 1.18, .82, 224);
  gold.lip(169.8, 235.4, .96, .76, 224);

  // A pressed opal shell. Cut the mould with unequal harmonics for a round
  // crown and a tighter valley. Taper the relief into the rim and top ferrule.
  const dome = [
    [165, 235, .52], [170, 236.2, .74], [172.8, 238], [174, 240],
    [174.4, 242], [174, 244], [173, 245.6], [172.6, 246.8],
    [173.2, 248.4], [174.5, 250.6], [175, 253],
  ];
  for (let index = 1; index <= 38; index++) {
    const angle = index * 1.455 / 38;
    dome.push([175 * Math.cos(angle), 253 + 145 * Math.sin(angle)]);
  }
  dome.push([0, 398, .35]);
  glass.add(dome, {
    sides: SIZE.flutes * 10, meridians: SIZE.flutes * 2, hoops: 3,
    cut(angle, radius, height) {
      const phase = angle * SIZE.flutes;
      const fade = smooth(height, 246, 256) * smooth(radius, 20, 44);
      return fade * radius * .0078 * (Math.cos(phase) - .24 * Math.cos(2 * phase));
    },
  });

  // Crown made from stepped stampings with a reeded thumb nut.
  dark.add([[0, 393], [41, 393.2], [41.5, 394.1], [40, 395.8], [34, 397.5], [0, 399]]);
  gold.lip(40, 395.2, 1.1, .81);
  bronze.add([
    [0, 396], [35, 396], [35.7, 397.4], [35.1, 398.4], [32, 399.9],
    [24, 401.3], [20, 402.4], [18, 404], [17.6, 405.8], [0, 406],
  ]);
  gold.lip(18, 405.2, .83, .75);
  dark.add([[0, 405], [15, 405.5], [15.6, 406.6], [15.6, 415], [14, 416.3], [0, 416.3]], {
    sides: 288, meridians: 48, cut: angle => .32 * Math.cos(48 * angle),
  });
  gold.lip(15.2, 415.8, .72, .6);
  bronze.add([[0, 416], [15, 416], [15, 417.1], [14, 418.5], [12, 420], [8, 422], [5, 422.7], [0, 423]]);
}

function makePull({ bronze, gold, walnut }) {
  gold.add([[0, -109], [.41, -109], [.41, 11], [0, 11]], { sides: 8 });
  for (let bead = 0; bead < 28; bead++) {
    const centre = -3.5 - 3.8 * bead;
    const section = [];
    for (let step = 0; step <= 7; step++) {
      const angle = Math.PI * (step / 7 - .5);
      section.push([1.42 * Math.cos(angle), centre + 1.42 * Math.sin(angle)]);
    }
    gold.add(section, { sides: 12, meridians: 6, hoops: 3 });
  }
  // The turned weight echoes the profile of the pedestal.
  bronze.add([[0, -116], [4.6, -116], [4.8, -114], [3, -111.4], [2, -109], [0, -108]], { sides: 48 });
  walnut.add([[3, -140], [6, -139], [7, -136], [7.1, -134], [6.6, -130],
    [4.8, -120], [4.4, -115], [0, -115]], { sides: 48 });
  gold.lip(4.5, -115, .6, .55, 48);
  gold.lip(6.8, -136.5, .55, .58, 48);
  bronze.add([[0, -142], [3.7, -141.3], [6.1, -139.5], [6.7, -137], [0, -137]], { sides: 48 });
}

// A single curve controls both the braided flex and its soft contact shadow.
export function cordPoint(t) {
  return new THREE.Vector3(
    -.071 - 1.15 * t,
    .0032 + .008 * (1 - smooth(t, 0, .054)),
    -.046 - .097 * Math.sin(6.1 * t) - .03 * Math.sin(20.5 * t) - .3 * t,
  );
}

function makeCord() {
  const path = new THREE.CatmullRomCurve3(Array.from({ length: 65 }, (_, i) => cordPoint(i / 64)));
  const surface = new THREE.TubeGeometry(path, 136, .0032, 12, false);
  surface.setAttribute('visibility', new THREE.BufferAttribute(new Float32Array(surface.attributes.position.count).fill(1), 1));
  const isolines = [];
  for (let span = 0; span < 136; span++) {
    for (let side = 0; side < 12; side++) {
      const index = span * 13 + side;
      if (side % 3 === 0) isolines.push(index, index + 13);
      if (span % 2 === 0) isolines.push(index, index + 1);
    }
  }
  return { surface, isolines };
}

/** Build the product independently of the camera, environment and interface. */
export function createLamp(finishes) {
  const root = new THREE.Group();
  const pull = new THREE.Group();
  pull.position.set(.081, SIZE.eyelet, .035);
  root.add(pull);

  const pieces = [];
  function mount(parent, name, { surface, isolines }) {
    const material = finishes[name];
    const solid = new THREE.Mesh(surface, material);
    solid.name = name;
    const guide = new THREE.BufferGeometry();
    guide.setAttribute('position', surface.getAttribute('position'));
    guide.setIndex(isolines);
    const lines = new THREE.LineSegments(guide, finishes.lines);
    lines.visible = false;
    parent.add(solid, lines);
    pieces.push({ solid, lines, material });
  }

  const body = { bronze: new Turning(), gold: new Turning(), dark: new Turning(),
    walnut: new Turning(), glass: new Turning() };
  carveFoot(body);
  carveSocket(body);
  blowGlass(body);
  for (const [name, part] of Object.entries(body)) mount(root, name, part.geometry());
  // The chain feeds through a fixed eyelet when pulled. The extra length
  // above the terminal bead stays inside the diffuser.
  const eyelet = new Turning();
  eyelet.add([[0, -2], [3, -2], [4, -1], [4.6, 1], [4, 3], [0, 3]], { sides: 32 });
  const bushing = eyelet.geometry();
  bushing.surface.translate(...pull.position.toArray());
  mount(root, 'bronze', bushing);
  const switchParts = { bronze: new Turning(), gold: new Turning(), walnut: new Turning() };
  makePull(switchParts);
  for (const [name, part] of Object.entries(switchParts)) mount(pull, name, part.geometry());
  mount(root, 'cord', makeCord());

  return {
    root, pull,
    picks: pieces.filter(({ solid }) => solid.name !== 'cord').map(({ solid }) => solid),
    setPass(pass) {
      for (const { solid, lines, material } of pieces) {
        solid.material = pass === 'wire' ? finishes.mask : pass === 'clay' ? finishes.clay : material;
        lines.visible = pass === 'wire';
      }
    },
  };
}
