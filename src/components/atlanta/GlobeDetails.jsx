import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { evergreenCanopy, foliageGrain } from './evergreenCanopy';
import { STREET, noise } from './AtlantaSkyline';
import { finishMaterial } from './SurfaceFinish';
import LightPool from './LightPool';
import StreetNetwork from './StreetNetwork';
import EvergreenStand from './EvergreenStand';
import { walkPines } from './cityLayout';

export const GLASS_CENTER = .32;
export const GLASS_RADIUS = 3.04;
const GLASS_END = Math.acos((STREET - .055 - GLASS_CENTER) / GLASS_RADIUS);
export const RIM = Math.sin(GLASS_END) * GLASS_RADIUS;

const profile = [
  [0,-2.24],[2.46,-2.24],[2.57,-2.21],[2.63,-2.15],[2.64,-2.08],
  [2.58,-2.02],[2.49,-1.99],[2.43,-1.92],[2.4,-1.83],[2.4,-1.71],
  [2.44,-1.64],[2.52,-1.59],[2.57,-1.55],[2.57,-1.48],[2.50,-1.42],[0,-1.42],
].map(([radius,height])=>new THREE.Vector2(radius,height));

function MetalRing({radius,y,tube=.025,dark=false}) {
  return (
    <mesh position={[0,y,0]} rotation={[-Math.PI/2,0,0]}>
      <torusGeometry args={[radius,tube,12,100]}/>
      <meshStandardMaterial color={dark?'#3d3024':'#d1a36f'} metalness={.78} roughness={.24}/>
    </mesh>
  );
}

function Engraving({radius,y}) {
  const geometry=useMemo(()=>{
    const vertices=[];
    const add=(a,height,b,otherHeight)=>{
      vertices.push(Math.sin(a)*radius,height,Math.cos(a)*radius);
      vertices.push(Math.sin(b)*radius,otherHeight,Math.cos(b)*radius);
    };
    for(let i=0;i<72;i++){
      const turn=i*Math.PI*2/72;
      add(turn-.031,y,turn,y+.039);
      add(turn,y+.039,turn+.031,y);
      add(turn+.031,y,turn,y-.039);
      add(turn,y-.039,turn-.031,y);
      if(i%3===0){
        add(turn-.013,y,turn+.013,y);
        add(turn,y-.016,turn,y+.016);
      }
    }
    return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  },[radius,y]);
  return <lineSegments geometry={geometry}><lineBasicMaterial color="#8f653b" transparent opacity={.81}/></lineSegments>;
}

function ribbonSurface(points,width,twist) {
  const path=new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  const positions=[];
  const uv=[];
  const faces=[];
  const across=new THREE.Vector3();
  for(let i=0;i<=32;i++){
    const fraction=i/32;
    const point=path.getPoint(fraction);
    const tangent=path.getTangent(fraction);
    across.set(-tangent.y,tangent.x,0).normalize().applyAxisAngle(tangent,twist*Math.sin(fraction*Math.PI));
    for(const side of [-1,1]){
      const edge=point.clone().addScaledVector(across,side*width*(.55+.45*Math.sin(fraction*Math.PI))*.5);
      positions.push(edge.x,edge.y,edge.z);
      uv.push((side+1)/2,fraction);
    }
    if(i<32)faces.push(2*i,2*i+1,2*i+2,2*i+1,2*i+3,2*i+2);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

function Ribbon() {
  const ribbons=useMemo(()=>[-1,1].flatMap(sign=>[
    ribbonSurface([[0,0,0],[sign*.22,.145,.048],[sign*.46,.14,.005],[sign*.43,-.025,-.047],[sign*.18,-.045,-.06],[0,0,0]],.105,sign*.45),
    ribbonSurface([[0,-.01,-.02],[sign*.12,-.11,.027],[sign*.25,-.16,.11],[sign*.32,-.26,.13]],.093,sign*.6),
  ]),[]);
  return (
    <group position={[-.79,-1.76,2.31]} rotation={[.04,-.31,.06]}>
      {ribbons.map((geometry,i)=>(
        <mesh key={i} geometry={geometry} castShadow>
          <meshPhysicalMaterial color="#862b32" roughness={.37} metalness={.1} sheen={1}
            sheenColor="#ef8690" sheenRoughness={.48} side={THREE.DoubleSide}/>
        </mesh>
      ))}
      <mesh scale={[.097,.067,.071]}><sphereGeometry args={[1,20,14]}/><meshStandardMaterial color="#a74149" roughness={.42}/></mesh>
    </group>
  );
}

export function GlobeBase() {
  return (
    <group name="Engraved globe pedestal">
      <mesh castShadow receiveShadow>
        <latheGeometry args={[profile,112]}/>
        <meshStandardMaterial color="#dbbd98" metalness={.38} roughness={.33} envMapIntensity={.75}/>
      </mesh>
      <MetalRing radius={2.6} y={-2.14} tube={.041}/>
      <MetalRing radius={2.48} y={-2.01} tube={.023} dark/>
      <MetalRing radius={2.42} y={-1.935} tube={.012}/>
      <MetalRing radius={2.422} y={-1.666} tube={.014}/>
      <MetalRing radius={2.553} y={-1.52} tube={.028}/>
      <MetalRing radius={RIM+.006} y={STREET-.053} tube={.017}/>
      <Engraving radius={2.404} y={-1.801}/>
      <Ribbon/>
    </group>
  );
}

const glassVertex=`
varying vec3 vNormal;
varying vec3 vPosition;
void main(){
  vec4 world=modelMatrix*vec4(position,1.);
  vPosition=world.xyz;
  vNormal=normalize(mat3(modelMatrix)*normal);
  gl_Position=projectionMatrix*viewMatrix*world;
}`;

const glassFragment=`
uniform float visibility;
uniform float daylight;
varying vec3 vNormal;
varying vec3 vPosition;
void main(){
  vec3 normal=normalize(vNormal);
  vec3 view=normalize(cameraPosition-vPosition);
  float facing=clamp(dot(normal,view),0.,1.);
  vec3 reflection=reflect(-view,normal);
  float rim=pow(1.-facing,4.0);
  float key=pow(max(dot(reflection,normalize(vec3(-.69,.63,.42))),0.),65.);
  float fill=pow(max(dot(reflection,normalize(vec3(.83,.48,.17))),0.),110.);
  float strip=exp(-pow((reflection.x+.67)*17.,2.))*smoothstep(.13,.40,reflection.y)*(1.-smoothstep(.70,.96,reflection.y));
  float alpha=min(.58,.48*rim+.22*key+.23*fill+.20*strip)*visibility;
  vec3 color=mix(vec3(.63,.78,.91),vec3(.95,.98,1.),daylight);
  gl_FragColor=vec4(color,alpha);
  #include <colorspace_fragment>
}`;

export function GlobeGlass({surface, highlights}) {
  const uniforms=useMemo(()=>({visibility:{value:1},daylight:{value:1}}),[]);
  return (
    <group position={[0,GLASS_CENTER,0]} name="Curved glass">
      <mesh renderOrder={4} name="Transmissive glass shell">
        <sphereGeometry args={[GLASS_RADIUS,88,56,0,Math.PI*2,0,GLASS_END]}/>
        <meshPhysicalMaterial ref={surface} color="#f7fbff" transmission={.99} thickness={.075}
          ior={1.31} roughness={.008} clearcoat={.46} clearcoatRoughness={.05}
          envMapIntensity={.48} attenuationColor="#e5edf3" attenuationDistance={24}
          transparent depthWrite={false}/>
      </mesh>
      <mesh renderOrder={6} name="Glass reflections">
        <sphereGeometry args={[GLASS_RADIUS+.007,80,48,0,Math.PI*2,0,GLASS_END]}/>
        <shaderMaterial ref={highlights} uniforms={uniforms} vertexShader={glassVertex} fragmentShader={glassFragment}
          transparent depthWrite={false} toneMapped={false}/>
      </mesh>
    </group>
  );
}

export const pines=[
  [-2.1,.62,.38],[-1.81,1.18,.46],[-1.61,1.34,.3],[-1.5,1.26,.28],[-2.2,-.05,.31],
  [-1.3,1.59,.42],[-1.1,1.54,.33],[-.99,1.78,.35],[-.8,2.01,.41],[-.93,.87,.36],
  [-.12,1.78,.49],[.12,2.01,.37],[.47,1.79,.51],[.61,1.91,.3],[.92,1.68,.44],
  [1.75,1.16,.39],[2,1.02,.32],[2.19,.74,.44],
  [2.27,-.25,.31],[1.8,-1.12,.38],[1.5,-1.32,.29],[1.25,-1.51,.35],
  [.63,-1.9,.34],[.4,-1.94,.46],[-.43,-2,.37],[-.59,-1.99,.31],[-2.02,-.83,.38],[.44,1.08,.41],
];
const brass='#e1a45b';

function Instances({name, geometry, sharedGeometry, material, transforms, castShadow=false}) {
  const matrices=useMemo(()=>{
    const dummy=new THREE.Object3D();
    return transforms.map(({at, scale, turn=0})=>{
      dummy.position.set(...at);
      dummy.scale.set(...scale);
      dummy.rotation.set(0,turn,0);
      dummy.updateMatrix();
      return dummy.matrix.clone();
    });
  },[transforms]);
  return (
    <instancedMesh name={name} geometry={sharedGeometry} args={[undefined,undefined,matrices.length]} castShadow={castShadow} receiveShadow
      ref={mesh=>{
        if(!mesh)return;
        matrices.forEach((matrix,i)=>mesh.setMatrixAt(i,matrix));
        mesh.instanceMatrix.needsUpdate=true;
        mesh.computeBoundingSphere();
      }}>
      {geometry}{material}
    </instancedMesh>
  );
}

function treeDecorations(trees, streetLevel) {
  const treeTiers=trees.flatMap(([x,z,h],i)=>[.25,.43,.63,.81].map((part,level)=>({
    at:[x,STREET+h*part,z],
    scale:[h*(.29-.052*level), h*(.59-.061*level), h*(.29-.052*level)],
    turn:noise(i+level)*Math.PI,
  })));
  const snowTiers=treeTiers.map(({at,scale,turn})=>({
    at:[at[0],at[1]+scale[1]*.16,at[2]],scale:[scale[0]*.77,scale[1]*.75,scale[2]*.77],turn,
  }));
  const trunks=trees.map(([x,z,h])=>({at:[x,STREET+h*.08,z],scale:[.016,h*.20,.016]}));
  const bulbs=streetLevel ? [] : trees.filter((_,i)=>i%3===1).flatMap(([x,z,h],i)=>Array.from({length:13},(_,j)=>{
    const level=j/13;
    const angle=j*2.19+i;
    const radius=h*(.24-level*.15);
    const scale=.007+noise(j+i)*.006;
    return {at:[x+Math.cos(angle)*radius,STREET+h*(.22+level*.61),z+Math.sin(angle)*radius],scale:[scale,scale,scale]};
  }));
  return { treeTiers, snowTiers, trunks, bulbs };
}

const roads=[
  {at:[.03,STREET+.006,.94],size:[3.95,.008,.145]},
  {at:[.025,STREET+.005,-.03],size:[4.38,.008,.094]},
  {at:[.07,STREET+.005,-.82],size:[3.6,.008,.073]},
  ...[-1.83,-1.19,-.73,-.24,.31,.76,1.29,1.8].map(x=>({at:[x,STREET+.007,.075],size:[.054,.009,1.82]})),
];
const snowBanks=(trees,streetLevel)=>trees.map(([x,z,h],i)=>({
  at:[x,STREET+(streetLevel ? -.020 : .003),z],
  scale:[h*(.57+noise(i)*.33),streetLevel ? .023 : .026,h*(.45+noise(i+36)*.36)],
  turn:noise(i)*Math.PI,
}));
export const lamps=[-1.85,-1.34,-.82,-.28,.26,.78,1.31,1.83].flatMap(x=>[[x,1.026],[x,.851]]);
export const walkLamps=lamps.map(([x,z])=>x===.78&&z===.851?[.758,z]:[x,z]);
const paving=Array.from({length:13},(_,i)=>Array.from({length:5},(_,j)=>({
  at:[-.39+i*.069,STREET+.009,1.11+j*.089],
  scale:[.061,.013,.081],
}))).flat();
const connectorStripes=Array.from({length:34},(_,i)=>({
  at:[-1.71+i*.104,STREET+.012,-1.13],
  scale:[.056,.002,.006],
}));

function winterSurface(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 streetPoint;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nstreetPoint=(modelMatrix * vec4(position, 1.)).xz;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
varying vec2 streetPoint;
float surfaceGrain(vec2 p) { return fract(sin(dot(p, vec2(127.1,311.7))) * 43758.5453); }`)
    .replace('#include <color_fragment>', `#include <color_fragment>
float freckles=surfaceGrain(floor(streetPoint * 680.));
float frost=sin(streetPoint.x * 82. + sin(streetPoint.y * 25.)) * sin(streetPoint.y * 61.);
diffuseColor.rgb *= .92 + .16 * freckles + .065 * frost;`);
}

export function Streets({ streetLevel, daylight }) {
  const canopy = useMemo(evergreenCanopy, []);
  const { treeTiers, snowTiers, trunks, bulbs, icySnow } = useMemo(()=>{
    const trees=streetLevel ? walkPines : pines;
    return { ...treeDecorations(trees,streetLevel), icySnow:snowBanks(trees,streetLevel) };
  },[streetLevel]);
  useEffect(() => () => canopy.dispose(), [canopy]);
  const fallbackTrees = <>
    <Instances name="Evergreen trunks" transforms={trunks} geometry={<cylinderGeometry args={[.85,1,1,6]}/>}
      material={<meshStandardMaterial color="#665346" roughness={.92} {...finishMaterial("bark")}/>}/>
    <Instances name="Layered evergreens" transforms={treeTiers} sharedGeometry={canopy} castShadow
      material={<meshStandardMaterial color="#365950" roughness={.9} onBeforeCompile={foliageGrain}/>}/>
    <Instances name="Snow on the evergreens" transforms={snowTiers} sharedGeometry={canopy}
      material={<meshStandardMaterial color="#d3e2e4" roughness={.84} onBeforeCompile={foliageGrain}/>}/>
  </>;
  return (
    <group name="Peachtree corridor and winter plaza">
      <mesh position={[0,STREET-.049,0]} receiveShadow>
        <cylinderGeometry args={[RIM-.027,RIM-.047,.095,100]}/>
        <meshStandardMaterial color="#dae6e8" roughness={.87} {...(streetLevel ? finishMaterial('snow') : { onBeforeCompile: winterSurface })}/>
      </mesh>
      {streetLevel ? <StreetNetwork/> : <>
        {roads.map(({size,at},i)=>(
          <mesh key={i} position={at} receiveShadow>
            <boxGeometry args={size}/><meshStandardMaterial color={i===0?'#738696':'#95a5ae'} roughness={.83} onBeforeCompile={winterSurface}/>
          </mesh>
        ))}
        <mesh name="Downtown Connector" position={[0,STREET+.005,-1.13]} receiveShadow>
          <boxGeometry args={[3.62,.008,.112]}/><meshStandardMaterial color="#657786" roughness={.86}/>
        </mesh>
        <Instances name="Connector lane markings" transforms={connectorStripes} geometry={<boxGeometry/>}
          material={<meshStandardMaterial color="#dad2aa" roughness={.87}/>}/>
        <Instances name="Plaza paving" transforms={paving} geometry={<boxGeometry/>}
          material={<meshStandardMaterial color="#aebec3" roughness={.84}/>}/>
        {[.854,1.025].map(z => <mesh key={z} position={[.03,STREET+.011,z]} receiveShadow>
          <boxGeometry args={[3.78,.013,.018]}/><meshStandardMaterial color="#c7c9c2" roughness={.77} onBeforeCompile={winterSurface}/>
        </mesh>)}
      </>}
      <Instances name="Snow banks" transforms={icySnow} geometry={<sphereGeometry args={[1,8,5]}/>}
        material={<meshStandardMaterial color="#e8eff0" roughness={.88}/>}/>
      {streetLevel ? <EvergreenStand trees={walkPines} ground={STREET} lights daylight={daylight} fallback={fallbackTrees}/> : <>
        {fallbackTrees}
        <Instances name="Christmas lights in the evergreens" transforms={bulbs} geometry={<sphereGeometry args={[1,8,5]}/>}
          material={<meshStandardMaterial color={brass} emissive="#ff871e" emissiveIntensity={0} userData={{nightLight:3.3}}/>}/>
      </>}
      {(streetLevel ? walkLamps : lamps).map(([x,z],i)=>(
        <group key={i} position={[x,STREET,z]}>
          <mesh position={[0,.095,0]}><cylinderGeometry args={[.0045,.007,.19,7]}/><meshStandardMaterial color="#4d4e48" metalness={.59}/></mesh>
          <mesh position={[0,.017,0]}><cylinderGeometry args={[.007,.013,.032,9]}/><meshStandardMaterial color="#444b48" metalness={.38}/></mesh>
          <mesh position={[0,.171,0]}><cylinderGeometry args={[.012,.007,.014,8]}/><meshStandardMaterial color="#746248" metalness={.42}/></mesh>
          <mesh position={[0,.194,0]}><sphereGeometry args={[.017,10,7]}/><meshStandardMaterial color="#e4b679" emissive="#ffae54" emissiveIntensity={0} userData={{nightLight:2.9}}/></mesh>
          {streetLevel && <>
            <LightPool position={[0,.021,0]} rotation={[-Math.PI/2,0,0]} size={[.36,.25]} color="#eeb36d" strength={(1-daylight)*.33}/>
            {[-1,1].flatMap(a=>[-1,1].map(b=><mesh key={a+','+b} position={[a*.011,.194,b*.011]}>
              <cylinderGeometry args={[.0013,.0019,.032,5]}/><meshStandardMaterial color="#474340" metalness={.57}/>
            </mesh>))}
          </>}
          <mesh position={[0,.211,0]}><coneGeometry args={[.023,.021,8]}/><meshStandardMaterial color="#61675b" metalness={.49}/></mesh>
        </group>
      ))}
    </group>
  );
}
