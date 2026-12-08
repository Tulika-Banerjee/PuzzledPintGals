// World-sized surface detail. The outdoor miniature uses smaller coordinates
// than the museum and stadium, so each finish has its own physical scale.
const grid = `
vec3 cell = atlantaSurfacePosition * vec3(1.,2.45,1.) * 56.;
vec3 row = floor(cell);
cell.xz += mod(row.y,2.) * .5;
vec3 face = fract(cell);
float verticalJoint = mix(face.z,face.x,smoothstep(.25,.75,abs(atlantaSurfaceNormal.z)));
float joints = min(min(verticalJoint,1.-verticalJoint),min(face.y,1.-face.y));
float brickShade = .88 + .24 * surfaceHash(floor(cell));
float finishTone = brickShade * mix(.63,1.,smoothstep(.018,.078,joints));
`;

const finishes = {
  brick: { scale: 1900, variation: grid, relief: .17 },
  warehouseBrick: { scale: 1900, variation: grid.replace('* 56.', '* 136.'), relief: .12 },
  stone: { scale: 1300, variation: 'float finishTone = .97 + .09 * broadGrain;', relief: .09 },
  wood: { scale: 1180, variation: `float finishTone = .90 + .18 * broadGrain
    + .075 * sin(surfaceCoordinate.y * .33 + sin(surfaceCoordinate.x*.036) * 1.3);`, relief: .08 },
  bark: { scale: 1300, variation: `float finishTone = .85 + .19 * broadGrain
    + .15 * sin(surfaceCoordinate.x * .56 + surfaceCoordinate.z * .63 + surfaceCoordinate.y * .04);`, relief: .20 },
  asphalt: { scale: 930, variation: 'float finishTone = .88 + .19 * broadGrain;', relief: .20 },
  snow: { scale: 740, variation: 'float finishTone = .90 + .14 * broadGrain;', relief: .10 },
  park: { scale: 510, variation: 'float finishTone = .72 + .41 * broadGrain;', relief: .16 },
  metal: { scale: 1500, variation: 'float finishTone = .90 + .13 * broadGrain;', relief: .06 },
  plaster: { scale: 140, variation: 'float finishTone = .98 + .05 * broadGrain;', relief: .035 },
  concrete: { scale: 122, variation: 'float finishTone = .91 + .16 * broadGrain;', relief: .11 },
  turf: { scale: 187, variation: 'float finishTone = .87 + .26 * broadGrain;', relief: .15 },
};

function makeFinish({ scale, variation, relief }) {
  return shader => {
    shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
varying vec3 atlantaSurfacePosition;
varying vec3 atlantaSurfaceNormal;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vec4 surfacePoint = vec4(position,1.);
vec3 surfaceNormal = normal;
#ifdef USE_INSTANCING
surfacePoint = instanceMatrix * surfacePoint;
surfaceNormal = mat3(instanceMatrix) * surfaceNormal;
#endif
atlantaSurfacePosition = (modelMatrix * surfacePoint).xyz;
atlantaSurfaceNormal = normalize(mat3(modelMatrix) * surfaceNormal);`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec3 atlantaSurfacePosition;
varying vec3 atlantaSurfaceNormal;
float surfaceHash(vec3 p) {
  return fract(sin(dot(p,vec3(127.1,311.7,74.7))) * 43758.5453);
}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
vec3 surfaceCoordinate = atlantaSurfacePosition * ${scale.toFixed(1)};
float footprint = length(fwidth(surfaceCoordinate));
float fineGrain = mix(surfaceHash(floor(surfaceCoordinate)),.5,smoothstep(.65,2.8,footprint));
vec3 broadCoordinate = surfaceCoordinate*.27;
float broadGrain = .5 + .22*sin(dot(broadCoordinate,vec3(.71,.34,.58)))
  + .14*cos(dot(broadCoordinate,vec3(.21,-.77,1.04)));
broadGrain = mix(broadGrain,.5,smoothstep(.6,2.9,footprint*.27));
${variation}
diffuseColor.rgb *= finishTone * (1. - ${relief} + ${2 * relief} * fineGrain);`)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
roughnessFactor = clamp(roughnessFactor + (fineGrain-.5)*${relief},.08,1.);`);
  };
}

const bindings = Object.fromEntries(Object.entries(finishes).map(([name, finish]) => [name, {
  onBeforeCompile: makeFinish(finish),
  customProgramCacheKey: () => 'atlanta-surface-' + name,
}]));

export function finishMaterial(name) {
  return bindings[name];
}
