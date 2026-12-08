import { Matrix4, Mesh, Raycaster, Vector3 } from 'three';

export function buildGroundSampler(city, baseline) {
  const surfaces = [];
  const instance = new Matrix4();
  const ray = new Raycaster(new Vector3(), new Vector3(0,-1,0));
  const hits = [];
  let ceiling = baseline;
  function add(mesh) {
    mesh.geometry.computeBoundingBox();
    const bounds = mesh.geometry.boundingBox.clone().applyMatrix4(mesh.matrixWorld);
    surfaces.push({ mesh, bounds });
    ceiling = Math.max(ceiling,bounds.max.y);
  }
  city.traverse(mesh => {
    if (!mesh.userData.walkSurface) return;
    if (!mesh.isInstancedMesh) {
      add(mesh);
      return;
    }
    for (let i = 0; i < mesh.count; i++) {
      const piece = new Mesh(mesh.geometry,mesh.material);
      mesh.getMatrixAt(i,instance);
      piece.matrixWorld.multiplyMatrices(mesh.matrixWorld,instance);
      add(piece);
    }
  });
  return (x,z) => {
    ray.ray.origin.set(x,ceiling + .01,z);
    let height = baseline;
    for (const {mesh,bounds} of surfaces) {
      if (bounds.max.y <= height || x < bounds.min.x || x > bounds.max.x || z < bounds.min.z || z > bounds.max.z) continue;
      hits.length = 0;
      mesh.raycast(ray,hits);
      for (const hit of hits) height = Math.max(height,hit.point.y);
    }
    return height;
  };
}
