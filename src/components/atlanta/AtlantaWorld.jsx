import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import AtlantaSkyline, { BANK, STREET, noise } from './AtlantaSkyline';
import AtlantaCampus from './AtlantaCampus';
import AtlantaLandmarks from './AtlantaLandmarks';
import CityBulletin from './CityBulletin';
import AtlantaWalking from './AtlantaWalking';
import InteriorGlass from './InteriorGlass';
import { HighMuseumExterior } from './HighMuseum';
import GeorgiaAquarium from './GeorgiaAquarium';
import CafeIntermezzo from './CafeIntermezzo';
import { GLASS_CENTER, GLASS_RADIUS, GlobeBase, GlobeGlass, Streets } from './GlobeDetails';

const ease = THREE.MathUtils.smoothstep;
const flightSeconds = 5.35;
const globeTarget = new THREE.Vector3(0,.12,0);
const crownTarget = new THREE.Vector3(BANK[0],1.05,BANK[2]);
const throughTarget = new THREE.Vector3(-.18,.54,-.06);
const cityTarget = new THREE.Vector3(-.20,.60,-.24);
const calendarTarget = new THREE.Vector3(-.18,.56,-.28);
const cityPosition = new THREE.Vector3(.60,-.015,2.42);
const calendarPosition = new THREE.Vector3(.39,.20,2.59);
const glassCenter = new THREE.Vector3(0,GLASS_CENTER,0);

const skyVertex = `
varying vec3 vWorld;
void main(){
  vWorld=(modelMatrix*vec4(position,1.)).xyz;
  gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const skyFragment = `
uniform float daylight;
varying vec3 vWorld;
void main(){
  vec3 direction=normalize(vWorld-cameraPosition);
  float height=clamp(direction.y*1.9+.36,0.,1.);
  float light=pow(max(dot(direction,normalize(vec3(-.62,.4,-.55))),0.),3.);
  float haze=exp(-abs(direction.y+.01)*5.2);
  float center=pow(max(dot(direction,normalize(vec3(.5,-.09,-.87))),0.),17.);
  vec3 night=mix(vec3(.007,.014,.028),vec3(.0015,.004,.012),height);
  night+=vec3(.032,.055,.095)*center+vec3(.007,.013,.024)*haze;
  vec3 day=mix(vec3(.37,.53,.60),vec3(.13,.28,.43),height);
  day+=vec3(.16,.14,.10)*light+vec3(.15,.16,.16)*center;
  gl_FragColor=vec4(mix(night,day,daylight),1.);
  #include <colorspace_fragment>
}`;

const shadowFragment = `
varying vec2 vUv;
uniform float visibility;
void main(){
  vec2 p=(vUv-.5)*2.;
  float r=length(p*vec2(.92,1.1));
  float alpha=(exp(-r*r*12.)*.52+exp(-r*r*4.5)*.25)*(1.-smoothstep(.63,1.,r));
  gl_FragColor=vec4(.033,.057,.066,alpha*visibility);
}`;
const uvVertex = `
varying vec2 vUv;
void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;

function softenFloor(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 floorPosition;')
    .replace('#include <begin_vertex>', '#include <begin_vertex>\nfloorPosition=position.xy;');
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 floorPosition;')
    .replace('#include <alphatest_fragment>', 'diffuseColor.a*=1.-smoothstep(4.0,25.0,length(floorPosition));\n#include <alphatest_fragment>');
}

function Stage({sky, floor, contact}) {
  const skyUniforms=useMemo(()=>({daylight:{value:0}}),[]);
  const shadowUniforms=useMemo(()=>({visibility:{value:1}}),[]);
  return (
    <>
      <mesh renderOrder={-10} name="Atmospheric sky">
        <sphereGeometry args={[58,28,16]}/>
        <shaderMaterial ref={sky} side={THREE.BackSide} vertexShader={skyVertex} fragmentShader={skyFragment}
          uniforms={skyUniforms} depthWrite={false} toneMapped={false}/>
      </mesh>
      <mesh position={[0,-2.265,0]} rotation={[-Math.PI/2,0,0]} renderOrder={-1} receiveShadow>
        <circleGeometry args={[26,72]}/>
        <meshStandardMaterial ref={floor} color="#bcccd0" roughness={.65} metalness={.12} transparent depthWrite={false} onBeforeCompile={softenFloor}/>
      </mesh>
      <mesh position={[.13,-2.261,.12]} rotation={[-Math.PI/2,0,0]} renderOrder={1}>
        <planeGeometry args={[10.4,8.6]}/>
        <shaderMaterial ref={contact} transparent depthWrite={false} vertexShader={uvVertex}
          fragmentShader={shadowFragment} uniforms={shadowUniforms}/>
      </mesh>
    </>
  );
}

const snowVertex=`
attribute float flakeSize;
attribute float translucency;
varying float vOpacity;
uniform float heightPx;
uniform float sizeBoost;
void main(){
  vec4 view=modelViewMatrix*vec4(position,1.);
  gl_Position=projectionMatrix*view;
  float distance=max(.18,-view.z);
  gl_PointSize=clamp(heightPx*flakeSize/distance*sizeBoost,.72,10.);
  vOpacity=translucency*smoothstep(.16,.48,distance);
}`;
const snowFragment=`
varying float vOpacity;
void main(){
  vec2 point=gl_PointCoord-.5;
  float radius=length(point);
  float fluff=(1.-smoothstep(.13,.5,radius))*.72+(1.-smoothstep(0.,.29,radius))*.26;
  gl_FragColor=vec4(1.,1.,1.,vOpacity*fluff);
}`;

const flakeCount=490;
function Snowfall({motion,reducedMotion}) {
  const cloud=useRef(null);
  const uniforms=useMemo(()=>({heightPx:{value:800},sizeBoost:{value:1}}),[]);
  const snow=useMemo(()=>{
    const positions=new Float32Array(flakeCount*3);
    const sizes=new Float32Array(flakeCount);
    const opacities=new Float32Array(flakeCount);
    const speeds=new Float32Array(flakeCount);
    for(let i=0;i<flakeCount;i++){
      const height=STREET+.035+noise(i+5)*4.48;
      const width=Math.sqrt(Math.max(.02,(GLASS_RADIUS-.09)**2-(height-GLASS_CENTER)**2));
      const angle=noise(i+200)*Math.PI*2;
      const radius=Math.sqrt(noise(i+900))*width;
      positions.set([Math.cos(angle)*radius,height,Math.sin(angle)*radius],i*3);
      speeds[i]=.085+noise(i+150)*.24;
      sizes[i]=.011+noise(i+180)*.024;
      opacities[i]=.45+noise(i+790)*.44;
    }
    return {positions,sizes,opacities,speeds};
  },[]);
  useFrame(({clock,gl,size},delta)=>{
    const dt=Math.min(delta,.05);
    const points=cloud.current;
    if(!points)return;
    uniforms.heightPx.value=size.height*gl.getPixelRatio();
    uniforms.sizeBoost.value=1+motion.current.inside*.24;
    if(reducedMotion)return;
    const time=clock.elapsedTime;
    const shake=motion.current.shake;
    const {positions,speeds}=snow;
    const sphereRadius=(GLASS_RADIUS-.07)**2;
    for(let i=0;i<flakeCount;i++){
      const offset=i*3;
      let x=positions[offset],y=positions[offset+1],z=positions[offset+2];
      const eddy=shake*.85;
      x+=(Math.sin(time*.74+i*1.91)*.068-z*eddy)*dt;
      z+=(Math.cos(time*.58+i*3.47)*.073+x*eddy)*dt;
      y+=(Math.sin(time*1.3+i)*shake*.28+shake*.47-speeds[i])*dt;
      if(y<STREET+.02){
        const distance=Math.hypot(x,z);
        const top=GLASS_CENTER+Math.sqrt(Math.max(.07,sphereRadius-distance*distance));
        y=Math.max(-.35,top-.14-noise(i+8)*.20);
      }
      y=Math.min(GLASS_CENTER+GLASS_RADIUS-.09,y);
      const maxRadius=Math.sqrt(Math.max(.004,sphereRadius-(y-GLASS_CENTER)**2));
      const radius=Math.hypot(x,z);
      if(radius>maxRadius){
        x*=maxRadius/radius;
        z*=maxRadius/radius;
      }
      positions[offset]=x;
      positions[offset+1]=y;
      positions[offset+2]=z;
    }
    points.geometry.attributes.position.needsUpdate=true;
  });
  return (
    <points ref={cloud} frustumCulled={false} renderOrder={5} name="Snow inside the glass">
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[snow.positions,3]} usage={THREE.DynamicDrawUsage}/>
        <bufferAttribute attach="attributes-flakeSize" args={[snow.sizes,1]}/>
        <bufferAttribute attach="attributes-translucency" args={[snow.opacities,1]}/>
      </bufferGeometry>
      <shaderMaterial uniforms={uniforms} vertexShader={snowVertex} fragmentShader={snowFragment}
        transparent depthWrite={false} toneMapped={false}/>
    </points>
  );
}

function makeFlight(start) {
  const angle=Math.atan2(start.x,start.z);
  const turnToEntrance=-.27-angle;
  const shortestTurn=Math.atan2(Math.sin(turnToEntrance), Math.cos(turnToEntrance));
  const at=(radius,height,turn)=>{
    const heading=angle+shortestTurn*turn;
    return new THREE.Vector3(Math.sin(heading)*radius,height,Math.cos(heading)*radius);
  };
  return new THREE.CatmullRomCurve3([
    start.clone(),
    at(Math.max(7.3,Math.hypot(start.x,start.z)*.56),THREE.MathUtils.lerp(start.y,1.64,.70),.18),
    at(4.30,1.14,.53),
    at(2.91,.84,.82),
    new THREE.Vector3(-.87,.43,2.49),
    new THREE.Vector3(-.20,.06,2.00),
    cityPosition.clone(),
  ]);
}

const winterFog=new THREE.Color('#a9c6d5');
const midnightFog=new THREE.Color('#0f1c2d');
const winterFloor=new THREE.Color('#a7bbc4');
const midnightFloor=new THREE.Color('#132235');
const sunColor=new THREE.Color('#fff0d4');
const moonColor=new THREE.Color('#b5d0ff');
const dayAmbient=new THREE.Color('#dceefa');
const nightAmbient=new THREE.Color('#9eb8ed');

export default function AtlantaWorld({phase, reducedMotion, daylight, input, onReady, onArrive, explorer, destination, day: walkDay, onWalkStatus, aerial, friend, board, bulletinStatus}) {
  const {camera, gl, scene, size, invalidate, setDpr}=useThree();
  const streetLevel=phase==='walk';
  const city=useRef(null);
  const key=useRef(null);
  const ambient=useRef(null);
  const plazaLamp=useRef(null);
  const crownLamp=useRef(null);
  const sky=useRef(null);
  const floor=useRef(null);
  const contact=useRef(null);
  const surface=useRef(null);
  const highlights=useRef(null);
  const emissives=useRef([]);
  const motion=useRef({
    phase:null, inside:0, settledLight:daylight, ready:false,
    yaw:-.60, pitch:.10, shake:0, startedAt:0, path:null, startingFov:35,
    frameCount:0, frameTime:0, adjustedDpr:false,
    look:globeTarget.clone(), targetPosition:new THREE.Vector3(), targetLook:new THREE.Vector3(),
  });
  const fog=useMemo(()=>new THREE.FogExp2(midnightFog,.052),[]);

  useLayoutEffect(()=>{
    const base=new RoomEnvironment();
    const generator=new THREE.PMREMGenerator(gl);
    const lighting=generator.fromScene(base,.028);
    scene.environment=lighting.texture;
    generator.dispose();
    base.dispose();
    gl.shadowMap.autoUpdate=false;
    gl.shadowMap.needsUpdate=true;
    return ()=>{
      scene.environment=null;
      lighting.dispose();
      gl.shadowMap.autoUpdate=true;
    };
  },[gl,scene]);
  useLayoutEffect(()=>{
    emissives.current=[];
    city.current.traverse(object=>{
      if(object.material?.userData?.nightLight)emissives.current.push(object.material);
    });
    gl.shadowMap.needsUpdate=true;
  },[gl,streetLevel]);
  useEffect(()=>{invalidate();},[phase,daylight,reducedMotion,size.width,size.height,invalidate]);

  useFrame((_,delta)=>{
    const state=motion.current;
    const dt=Math.min(delta,.22);
    const firstFrame=state.phase===null;
    const changed=state.phase!==phase;
    const pointer=input.current;
    if(changed){
      state.phase=phase;
      if(phase==='entering'){
        state.startedAt=performance.now();
        state.path=makeFlight(camera.position);
        state.startingFov=camera.fov;
        state.startLook=state.look.clone();
      }
    }

    if(phase==='globe'){
      const immediate=firstFrame||reducedMotion;
      const yaw=pointer.yaw+(reducedMotion?0:pointer.parallaxX*.028);
      const pitch=pointer.pitch+(reducedMotion?0:pointer.parallaxY*.024);
      state.yaw=immediate?yaw:THREE.MathUtils.damp(state.yaw,yaw,6,dt);
      state.pitch=immediate?pitch:THREE.MathUtils.damp(state.pitch,pitch,6,dt);
      const distance=Math.max(14.45,6.40/(camera.aspect*2*Math.tan(THREE.MathUtils.degToRad(17.5))));
      state.targetPosition.set(Math.sin(state.yaw)*distance,.36+Math.sin(state.pitch)*distance,Math.cos(state.yaw)*distance);
      if(immediate)camera.position.copy(state.targetPosition);
      else camera.position.lerp(state.targetPosition,1-Math.exp(-6*dt));
      state.look.copy(globeTarget);
      camera.fov=35;
    }else if(phase==='entering'&&state.path){
      const t=Math.min(1,(performance.now()-state.startedAt)/(flightSeconds*1000));
      const point=t*t*(3-2*t);
      state.path.getPoint(point,camera.position);
      if(t<.53)state.look.copy(state.startLook).lerp(crownTarget,ease(t,.13,.53));
      else{
        state.targetLook.copy(crownTarget).lerp(throughTarget,ease(t,.53,.73));
        state.look.copy(state.targetLook).lerp(cityTarget,ease(t,.69,.99));
      }
      camera.fov=THREE.MathUtils.lerp(state.startingFov,camera.aspect<.72?68:63,ease(t,.24,.92));
      if(t===1)onArrive();
    }else if(phase!=='walk'){
      const calendar=phase==='calendar';
      const position=calendar?calendarPosition:cityPosition;
      const target=calendar?calendarTarget:cityTarget;
      const verticalFov=camera.aspect<.72?68:63;
      const fit=firstFrame||reducedMotion?1:1-Math.exp(-3.5*dt);
      camera.position.lerp(position,fit);
      state.look.lerp(target,fit);
      camera.fov=THREE.MathUtils.lerp(camera.fov,verticalFov,fit);
    }
    state.shake=reducedMotion||phase!=='globe'?0:Math.max(0,(pointer.shakeUntil-performance.now())/1350)**1.7;
    if(phase!=='walk'){
      camera.lookAt(state.look);
      if(state.shake>0)camera.rotateZ(Math.sin(performance.now()*.022)*state.shake*.012);
      camera.updateProjectionMatrix();
    }

    const distance=camera.position.distanceTo(glassCenter);
    const exterior=phase==='globe'?1:phase==='entering'?ease(distance,GLASS_RADIUS-.13,GLASS_RADIUS+.32):0;
    state.inside=1-exterior;
    if(surface.current){surface.current.opacity=exterior*.56;surface.current.visible=exterior>.005;}
    if(highlights.current){
      highlights.current.uniforms.visibility.value=exterior;
      highlights.current.uniforms.daylight.value=state.settledLight;
      highlights.current.visible=exterior>.005;
    }

    state.settledLight=firstFrame||reducedMotion?daylight:THREE.MathUtils.damp(state.settledLight,daylight,1.65,dt);
    const day=state.settledLight;
    const night=1-day;
    sky.current.uniforms.daylight.value=day;
    floor.current.color.copy(midnightFloor).lerp(winterFloor,day);
    floor.current.opacity=exterior;
    floor.current.visible=exterior>.005;
    contact.current.uniforms.visibility.value=exterior;
    key.current.color.copy(moonColor).lerp(sunColor,day);
    key.current.intensity=.63+day*2.47;
    ambient.current.color.copy(nightAmbient).lerp(dayAmbient,day);
    ambient.current.intensity=.75+day*1.42;
    plazaLamp.current.intensity=night*.70;
    crownLamp.current.intensity=night*.48;
    scene.environmentIntensity=.29+day*.56;
    fog.color.copy(midnightFog).lerp(winterFog,day);
    fog.density=streetLevel ? (aerial ? .034 : .119+night*.014) : .019+state.inside*.087;
    emissives.current.forEach(material=>{material.emissiveIntensity=night*1.24*material.userData.nightLight;});

    if(phase==='globe'&&!reducedMotion&&!state.adjustedDpr&&delta>0){
      state.frameTime+=Math.min(delta,.2);
      state.frameCount++;
      if(state.frameCount>=24){
        if(state.frameTime/state.frameCount>.045){
          setDpr(Math.min(gl.getPixelRatio(),.9));
          gl.transmissionResolutionScale=.68;
        }
        state.adjustedDpr=true;
      }
    }

    if(!state.ready){
      state.ready=true;
      onReady();
    }
  });

  return (
    <>
      <primitive object={fog} attach="fog"/>
      <Stage sky={sky} floor={floor} contact={contact}/>
      <hemisphereLight ref={ambient} groundColor="#a6a0a1"/>
      <directionalLight ref={key} castShadow position={[-4.2,7.3,5.4]}
        shadow-mapSize={[1024,1024]} shadow-camera-left={-4.2} shadow-camera-right={4.2}
        shadow-camera-top={4.2} shadow-camera-bottom={-4.2} shadow-camera-near={.1}
        shadow-camera-far={18} shadow-normalBias={.024} shadow-bias={-.0004}/>
      <pointLight ref={plazaLamp} position={[-.02,STREET+.42,1.22]} color="#ffc685" distance={3} decay={2}/>
      <pointLight ref={crownLamp} position={[BANK[0],1.55,BANK[2]+.33]} color="#ffd280" distance={2} decay={2}/>
      <GlobeBase/>
      <group ref={city}>
        <Streets streetLevel={streetLevel} daylight={daylight}/>
        <AtlantaSkyline streetLevel={streetLevel}/>
        <AtlantaCampus streetLevel={streetLevel} daylight={daylight}/>
        <AtlantaLandmarks streetLevel={streetLevel} explorer={explorer} daylight={daylight}/>
        <HighMuseumExterior streetLevel={streetLevel}/>
        {streetLevel && <>
          <GeorgiaAquarium/>
          <CafeIntermezzo explorer={explorer} reducedMotion={reducedMotion}/>
          <CityBulletin board={board} status={bulletinStatus} reducedMotion={reducedMotion}/>
        </>}
      </group>
      {streetLevel && <AtlantaWalking city={city} explorer={explorer} destination={destination} day={walkDay} onStatus={onWalkStatus}
        aerial={aerial} reducedMotion={reducedMotion} friend={friend}/>}
      {streetLevel && !aerial && <InteriorGlass explorer={explorer} daylight={daylight}/>}
      <GlobeGlass surface={surface} highlights={highlights}/>
      <Snowfall motion={motion} reducedMotion={reducedMotion}/>
    </>
  );
}
