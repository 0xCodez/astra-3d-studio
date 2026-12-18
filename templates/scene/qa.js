import { Box3, Matrix4, Vector3 } from 'three';

// Project actual vertices. A single axis-aligned box includes empty corners well
// outside the curved silhouette. This test covers static and instanced meshes.
export function inspect({ subject, camera }) {
  subject.updateWorldMatrix(true, true);
  camera.updateMatrixWorld();
  const bounds = new Box3();
  const clip = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
  const matrix = new Matrix4();
  const point = new Vector3();
  let inFrame = true;
  let meshes = 0;
  let triangles = 0;
  subject.traverseVisible(node => {
    if (!node.isMesh) return;
    const copies = node.isInstancedMesh ? node.count : 1;
    const vertices = node.geometry.attributes.position;
    meshes += copies;
    triangles += copies * (node.geometry.index?.count ?? vertices.count) / 3;
    for (let index = 0; index < copies; index++) {
      if (node.isInstancedMesh) {
        node.getMatrixAt(index, matrix);
        matrix.premultiply(node.matrixWorld);
      } else matrix.copy(node.matrixWorld);
      for (let i = 0; i < vertices.count; i++) {
        point.fromBufferAttribute(vertices, i).applyMatrix4(matrix);
        bounds.expandByPoint(point);
        point.applyMatrix4(clip);
        if (!(Math.max(Math.abs(point.x), Math.abs(point.y), Math.abs(point.z)) <= 1)) inFrame = false;
      }
    }
  });
  const size = bounds.getSize(new Vector3());
  const finite = [size.x, size.y, size.z, bounds.min.y, ...clip.elements].every(Number.isFinite);
  const grounded = Math.abs(bounds.min.y) < .0005;
  return {
    ok: finite && grounded && inFrame && triangles > 0,
    finite, grounded, inFrame, meshes, triangles,
    dimensionsMM: size.toArray().map(metres => Math.round(metres * 1000)),
    footMM: Math.round(bounds.min.y * 10000) / 10,
  };
}
