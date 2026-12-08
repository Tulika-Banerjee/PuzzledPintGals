import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BackSide, MathUtils, Vector2 } from 'three';
import { GLASS_CENTER, GLASS_RADIUS, RIM } from './GlobeDetails';
import { STREET } from './AtlantaSkyline';

const vertex = `
varying vec3 glassPoint;
varying vec3 glassNormal;
void main() {
  glassPoint = (modelMatrix * vec4(position,1.)).xyz;
  glassNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * vec4(glassPoint,1.);
}`;

const fragment = `
varying vec3 glassPoint;
varying vec3 glassNormal;
uniform vec2 walkerPosition;
uniform float reveal;
uniform float daylight;
void main() {
  vec3 normal = normalize(glassNormal);
  vec3 eye = normalize(cameraPosition - glassPoint);
  vec3 reflected = reflect(-eye,normal);
  float facing = clamp(abs(dot(eye,normal)),0.,1.);
  float fresnel = .045 + .955 * pow(1.-facing,5.);
  float nearby = 1.-smoothstep(.40,1.3,distance(glassPoint.xz,walkerPosition));
  float blueSky = smoothstep(-.18,.68,reflected.y);
  float longReflection = exp(-pow((reflected.x+.41)*7.,2.))
    * smoothstep(-.20,.07,reflected.y) * (1.-smoothstep(.52,.87,reflected.y));
  float pinlight = pow(max(dot(reflected,normalize(vec3(.7,.15,-.5))),0.),44.);
  float base = 1.-smoothstep(-1.40,-.87,glassPoint.y);
  vec2 towardRim = normalize(walkerPosition);
  float tangent = dot(glassPoint.xz-walkerPosition,vec2(-towardRim.y,towardRim.x));
  float curve = .23 + .22 * (glassPoint.y+.93)*(glassPoint.y+.93);
  float narrowGleam = exp(-pow((tangent-curve)*14.,2.));
  float reflectedBand = exp(-pow((tangent-curve-.095)*4.6,2.));
  float verticalFade = smoothstep(-1.47,-1.18,glassPoint.y)*(1.-smoothstep(-.50,.29,glassPoint.y));
  float fine = fract(sin(dot(floor(glassPoint.xz*925.),vec2(71.2,143.7)))*43758.5);
  float opacity = .032+.32*fresnel+.20*longReflection+.19*pinlight+base*(.065+fine*.054);
  opacity += verticalFade*(.26*narrowGleam+.116*reflectedBand);
  vec3 cool = mix(vec3(.34,.58,.77),vec3(.76,.90,1.),blueSky);
  vec3 color = mix(cool,vec3(.99,.75,.47),pinlight*.61*(1.-daylight));
  gl_FragColor = vec4(color,opacity*reveal*nearby);
  #include <colorspace_fragment>
}`;

const bottomAngle = Math.acos((STREET-.055-GLASS_CENTER)/GLASS_RADIUS);

export default function InteriorGlass({ explorer, daylight }) {
  const shell = useRef(null);
  const uniforms = useMemo(() => ({
    walkerPosition:{value:new Vector2()}, reveal:{value:0}, daylight:{value:0},
  }),[]);
  useFrame(() => {
    const { x,z } = explorer.current.outdoor;
    const reveal = MathUtils.smoothstep(Math.hypot(x,z),RIM-.57,RIM-.13);
    shell.current.visible = reveal > .002;
    uniforms.walkerPosition.value.set(x,z);
    uniforms.reveal.value = reveal;
    uniforms.daylight.value = daylight;
  });
  return <mesh ref={shell} visible={false} position={[0,GLASS_CENTER,0]} renderOrder={6} name="Near-rim interior glass">
    <sphereGeometry args={[GLASS_RADIUS-.009,96,60,0,Math.PI*2,0,bottomAngle]}/>
    <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
      side={BackSide} transparent depthWrite={false} toneMapped={false}/>
  </mesh>;
}
