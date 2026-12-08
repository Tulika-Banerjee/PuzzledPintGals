import React, { useMemo } from 'react';
import { AdditiveBlending, Color } from 'three';

const vertex = `
varying vec2 lightUV;
void main() {
  lightUV = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
}`;
const fragment = `
varying vec2 lightUV;
uniform vec3 lightColor;
uniform float strength;
void main() {
  vec2 offset = (lightUV-.5)*2.;
  float radius = dot(offset,offset);
  float fade = (exp(-radius*3.8) - exp(-3.8)) * (1.-smoothstep(.69,1.,radius));
  gl_FragColor = vec4(lightColor,max(0.,fade) * strength);
  #include <colorspace_fragment>
}`;

export default function LightPool({ position, rotation, size, color, strength }) {
  const uniforms = useMemo(() => ({
    lightColor: { value: new Color(color) }, strength: { value: strength },
  }), [color,strength]);
  if (!strength) return null;
  return <mesh position={position} rotation={rotation} renderOrder={1}>
    <planeGeometry args={size}/>
    <shaderMaterial uniforms={uniforms} vertexShader={vertex} fragmentShader={fragment}
      blending={AdditiveBlending} transparent depthWrite={false} toneMapped={false}/>
  </mesh>;
}
