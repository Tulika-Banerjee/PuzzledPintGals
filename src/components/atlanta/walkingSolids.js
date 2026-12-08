import { Box3, Vector3 } from 'three';

const primitive = new Set(['BoxGeometry','CylinderGeometry','ConeGeometry']);

function convexHull(points) {
  const sorted=points.sort((a,b)=>a[0]-b[0] || a[1]-b[1]);
  const cross=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const chain=walk=>{
    const out=[];
    for (const point of walk) {
      while (out.length>1 && cross(out.at(-2),out.at(-1),point)<=1e-10) out.pop();
      out.push(point);
    }
    return out.slice(0,-1);
  };
  return [...chain(sorted),...chain(sorted.reverse())];
}

export function walkingSolid(mesh, low, high, margin) {
  const { geometry, userData }=mesh;
  if (!mesh.isMesh || mesh.isInstancedMesh || userData.walkSurface ||
    (!primitive.has(geometry.type) && !userData.walkSolid)) return null;
  const position=geometry.getAttribute('position');
  if (!position) return null;
  geometry.computeBoundingBox();
  const bounds=new Box3().copy(geometry.boundingBox).applyMatrix4(mesh.matrixWorld);
  if (bounds.max.y<=low || bounds.min.y>=high) return null;

  // Project only the portion of the mesh between step and shoulder height.
  // Large overhangs and roofs can be wider than the wall you actually reach.
  const vertices=Array.from({length:position.count},(_,i)=>new Vector3().fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld));
  const points=vertices.filter(({y})=>y>=low && y<=high).map(({x,z})=>[x,z]);
  const index=geometry.index;
  for (let i=0;i<(index?.count ?? vertices.length);i+=3) {
    const a=index ? index.getX(i) : i;
    const b=index ? index.getX(i+1) : i+1;
    const c=index ? index.getX(i+2) : i+2;
    for (const [first,last] of [[a,b],[b,c],[c,a]]) {
      const from=vertices[first],to=vertices[last];
      for (const y of [low,high]) {
        if ((from.y<y)===(to.y<y)) continue;
        const t=(y-from.y)/(to.y-from.y);
        points.push([from.x+(to.x-from.x)*t,from.z+(to.z-from.z)*t]);
      }
    }
  }
  const polygon=convexHull(points);
  if (polygon.length<3) return null;
  const planes=polygon.map(([x,z],i)=>{
    const [tx,tz]=polygon[(i+1)%polygon.length];
    const length=Math.hypot(tx-x,tz-z);
    const nx=(tz-z)/length,nz=(x-tx)/length;
    return [nx,nz,nx*x+nz*z+margin];
  });
  return { planes, bounds:[bounds.min.x-margin*2,bounds.max.x+margin*2,bounds.min.z-margin*2,bounds.max.z+margin*2] };
}
