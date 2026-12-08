import * as THREE from 'three';

export function evergreenCanopy() {
  const geometry = new THREE.ConeGeometry(1,1,32,9);
  const positions = geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    const angle = Math.atan2(z,x);
    const spread = 1 + Math.sin(angle*7 + y*5)*.084 + Math.sin(angle*13 - y*5)*.052;
    const droop = Math.hypot(x,z) * (Math.cos(angle*8)*.040 - .024);
    positions.setXYZ(i,x*spread,y+droop,z*spread);
  }
  geometry.computeVertexNormals();
  return geometry;
}

export function foliageGrain(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 canopy;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\ncanopy = position;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 canopy;')
    .replace('#include <color_fragment>', `#include <color_fragment>
float needle = fract(sin(dot(floor(canopy * vec3(108., 84., 108.)), vec3(127.1,311.7,68.5))) * 43758.5453);
float angle = atan(canopy.z, canopy.x);
float twig = sin(angle * 18. + canopy.y * 23.);
float needles = sin(angle * 64. + canopy.y * 76. + twig * 1.6);
float coarse = sin(angle * 11. - canopy.y * 22.) * .13;
float closeDetail = 1. - smoothstep(.08,.28,length(fwidth(canopy)));
diffuseColor.rgb *= .86 + coarse + .10 * twig + closeDetail * (.22 * needle + .10 * needles);`);
}

