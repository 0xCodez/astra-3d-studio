// Dimensions in metres. The cloth coordinates always run down the warp,
// including the pointed lower hem. The beam lies along the local X axis.
import { BufferGeometry, Float32BufferAttribute, Vector3 } from 'three';
import { TAU } from './tokens.js';

export const LOOM = {
  width: 1.21, height: 2.50, bar: 1.337, radius: .024,
  neck: .111, strap: .063, loops: 6, margin: .046,
  columns: 108, rows: 136,
};
const { width, bar, radius, neck, strap, loops, margin, columns, rows } = LOOM;
const pins = Array.from({ length: loops }, (_, i) => margin + i * (width - margin * 2) / (loops - 1) - width / 2);

// Each surface patch shares vertices along a row. The two grids are the
// texture coordinates and a deliberately coarser set of inspection lines.
function patches() {
  const points = [], normals = [], tiles = [], guides = [], indices = [], kind = [];
  function patch(cols, rows, type, fn, inspect = [cols, rows]) {
    const start = kind.length;
    for (let j = 0; j <= rows; j++) {
      for (let i = 0; i <= cols; i++) {
        const u = i / cols, v = j / rows;
        const [point, normal, coords = [u, v]] = fn(u, v, i, j);
        points.push(...point);
        normals.push(...normal);
        tiles.push(...coords);
        guides.push(u * inspect[0], v * inspect[1]);
        kind.push(type);
        if (i < cols && j < rows) {
          const k = start + j * (cols + 1) + i;
          indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2);
        }
      }
    }
  }
  function finish() {
    const mesh = new BufferGeometry();
    for (const [name, data, size] of [
      ['position', points, 3], ['normal', normals, 3], ['uv', tiles, 2], ['guide', guides, 2], ['kind', kind, 1],
    ]) mesh.setAttribute(name, new Float32BufferAttribute(data, size));
    mesh.setIndex(indices);
    return mesh;
  }
  return { patch, finish };
}

export function textile() {
  const { patch, finish } = patches();
  // Position stores tube offsets in the cloth basis. The same vertex
  // function evaluates the panel and all four raised perimeter cords.
  patch(columns, rows, 0, () => [[0, 0, 0], [0, 0, 1]], [columns / 4, rows / 4]);
  const piping = .0033;
  for (const edge of [-1, 1]) {
    patch(8, rows, 1, (u, v) => {
      const phase = TAU * u;
      return [[piping*Math.cos(phase), 0, piping*Math.sin(phase)],
              [Math.cos(phase), 0, Math.sin(phase)], [edge < 0 ? 0 : 1, v]];
    }, [1, rows / 4]);
  }
  for (const edge of [0, 1]) {
    patch(8, columns, 1, (u, v) => {
      const phase = TAU * u;
      return [[0, piping*Math.cos(phase), piping*Math.sin(phase)],
              [0, Math.cos(phase), Math.sin(phase)], [v, edge]];
    }, [1, columns / 4]);
  }
  return finish();
}

export function hardware() {
  const { patch, finish } = patches();
  const GOLD = 2, ENAMEL = 3, SILK = 4, CORD = 5;
  // A lathed profile is a sequence of axial stations and radii. Smooth
  // central differences keep the turned shoulders and beads rounded.
  function turn(axis, centre, profile, type = GOLD, segments = 48, flutes = 0) {
    const next = (axis + 1) % 3, last = (axis + 2) % 3;
    patch(segments, profile.length - 1, type, (u, v, i, j) => {
      const [station, r] = profile[j];
      const before = profile[Math.max(0, j - 1)], after = profile[Math.min(profile.length - 1, j + 1)];
      const tilt = Math.atan2(before[1] - after[1], after[0] - before[0]);
      const phi = u * TAU, wave = Math.sin(phi * flutes);
      const angle = phi + .33 * wave;
      const length = r * (1 + (flutes ? .058 * Math.cos(phi * flutes) : 0));
      const point = [...centre], normal = [];
      point[axis] += station;
      point[next] += Math.cos(phi)*length;
      point[last] += Math.sin(phi)*length;
      normal[axis] = Math.sin(tilt);
      normal[next] = Math.cos(angle) * Math.cos(tilt);
      normal[last] = Math.sin(angle) * Math.cos(tilt);
      return [point, normal];
    }, [Math.min(16, segments), Math.min(6, profile.length-1)]);
  }
  function cylinder(axis, centre, r, length, type = GOLD) {
    const half = length/2;
    turn(axis, centre, [[-half, r], [half, r]], type);
  }
  const collar = [[-.016,.022],[-.016,.03],[-.012,.034],[-.008,.035],[.008,.035],[.012,.034],[.016,.03],[.016,.022]];
  cylinder(0, [0, bar, 0], radius, 1.522);
  for (const end of [-1, 1]) {
    const x = end * .667;
    // The finial is turned out of two pieces, a fluted olive and a tip.
    const stations = [[.722,.024],[.73,.039],[.736,.041],[.746,.04],[.751,.033],[.762,.035],
      [.773,.043],[.785,.045],[.801,.04],[.83,.026],[.853,.012],[.876,0]];
    turn(0, [0,bar,0], end < 0 ? stations.map(([x,r])=>[-x,r]).reverse() : stations, GOLD, 64, 12);
    for (const p of [.612, .705]) turn(0, [end*p,bar,0], collar);
    cylinder(0, [x,bar,0], .0275, .078, ENAMEL);
    // The six cord lays terminate inside the brass ferrule, which sits on
    // the split suspension eye above the shaft. All heights are fixed.
    const eyeHeight = bar+.045, eyeRadius = .034, section = .009;
    patch(12, 48, GOLD, (u,v) => {
      const a = TAU*v, b = TAU*u, r = eyeRadius + section*Math.cos(b);
      return [[x+Math.cos(a)*r, eyeHeight+Math.sin(a)*r, section*Math.sin(b)],
              [Math.cos(a)*Math.cos(b),Math.sin(a)*Math.cos(b),Math.sin(b)]];
    }, [4,16]);
    turn(1, [x,bar,0], [[.071,0],[.074,.019],[.08,.021],[.087,.02],[.09,.015],[.114,.015],
      [.118,.019],[.122,.02],[.125,.016],[.126,.011]]);
    cylinder(1, [x,bar+2.625,0], .012, 5, CORD);
    for (let i = 0; i < 3; i++) {
      cylinder(0, [x+end*(.016*i-.016),bar,0], .0289, .0028);
    }
  }
  // A flattened U wraps over the beam and tapers to two sewn faces.
  // The cloth holds a flat band underneath these faces at every wind.
  const bend = radius+.003;
  const low = neck+.041;
  const path = [[-.0046,-low],[-.0046,-neck],[-.006,-.094],[-.014,-.068],[-.022,-.043],[-bend,-.014]];
  for (let i=0; i<=16; i++) {
    const angle = i*Math.PI/16;
    path.push([-bend*Math.cos(angle),bend*Math.sin(angle)]);
  }
  path.push([bend,-.014],[.022,-.043],[.014,-.068],[.006,-.094],[.0046,-neck],[.0046,-low]);
  for (const x of pins) {
    patch(4,path.length-1,SILK,(u,v,i,j)=>{
      const [z,y]=path[j];
      const a=path[Math.max(j-1,0)],b=path[Math.min(j+1,path.length-1)];
      const normal=new Vector3(0,b[0]-a[0],a[1]-b[1]).normalize();
      return [[x+strap*(u-.5),bar+y,z],normal.toArray()];
    },[2,8]);
    for (const side of [-1,1]) {
      patch(8,path.length-1,GOLD,(u,v,i,j)=>{
        const [z,y]=path[j],phi=TAU*u;
        const a=path[Math.max(j-1,0)],b=path[Math.min(j+1,path.length-1)];
        const normal=new Vector3(0,b[0]-a[0],a[1]-b[1]).normalize().multiplyScalar(Math.sin(phi));
        normal.x=Math.cos(phi);
        const cord=.00185;
        return [[x+side*strap*.5+normal.x*cord,bar+y+normal.y*cord,z+normal.z*cord],normal.toArray()];
      },[1,7]);
      const button = [[.0038,.009],[.005,.0094],[.006,.009],[.007,.0068],[.0086,.0058],[.0095,0]];
      turn(2,[x,bar-neck-.022,0],side<0?button.map(([h,r])=>[-h,r]).reverse():button,GOLD,20);
    }
  }
  return finish();
}
