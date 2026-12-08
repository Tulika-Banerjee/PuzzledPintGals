import React, { Suspense, useEffect, useMemo, useRef } from 'react';
import { useTexture } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import Walker from './Walker';
import { detectiveMeters, indoorWalkingPace, moveWalker } from './walkingMotion';
import LightPool from './LightPool';
import AtlantaBench from './AtlantaBench';
import { finishMaterial } from './SurfaceFinish';
import { Block, noise, STREET } from './AtlantaSkyline';
import { museumRamp } from './cityLayout';
import { benches, corridorEnds, corridorHalf, museumExitZ, museumCanCross, museumExhibitSlots, museumRoomAt, museumWalkable,
  plants, portalHalf, roomCenter, roomHalf, roomOuter, wallHeight } from './museumPlan';

function useLabel(text, width = 512) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = 128;
    const context = canvas.getContext('2d');
    context.fillStyle = '#302b29';
    context.font = '600 31px Georgia';
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    const lines = text.split('\n');
    lines.forEach((line, i) => context.fillText(line, width / 2, 64 + (i - (lines.length - 1) / 2) * 35, width - 20));
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    return map;
  }, [text, width]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

export function HighMuseumExterior({ streetLevel }) {
  const sign = useLabel('HIGH MUSEUM OF ART');
  const { top, foot, width } = museumRamp;
  const rampHeight = .023;
  const rampAngle = Math.atan2(rampHeight,foot-top);
  const rampLength = Math.hypot(foot-top,rampHeight);
  const rampCenter = (foot+top)/2;
  return (
    <group name="High Museum of Art" position={[1.96, STREET, .685]}>
      <Block walkSurface={streetLevel} size={streetLevel ? [.57,.017,.326] : [.57,.017,.41]} at={streetLevel ? [0,.009,-.017] : [0,.009,.025]} color="#c9d1d2" snow/>
      <Block size={[.28,.345,.30]} at={[-.13,.178,-.015]} color="#f3efe7" roughness={.34} finish={streetLevel && "stone"}/>
      <Block size={[.26,.235,.24]} at={[.125,.126,-.033]} color="#f5f0e6" roughness={.39} finish={streetLevel && "stone"}/>
      <mesh position={[-.145,.184,.074]} castShadow>
        <cylinderGeometry args={[.144,.144,.32,48,1,false,0,Math.PI / 2]}/>
        <meshStandardMaterial color="#fbf7ec" roughness={.31} {...finishMaterial(streetLevel && "stone")}/>
      </mesh>
      <Block size={[.26,.011,.254]} at={[.125,.246,-.032]} color="#e5edf2" snow/>
      {[-.18,-.12,-.06,0,.06,.12,.18].map(x => <Block key={x} size={[.001,.099,.002]} at={[x,.205,.137]} color="#dedbd5"/>)}
      <Block size={[.248,.102,.025]} at={[.125,.085,.099]} color="#655a49" roughness={.26}/>
      <Block size={[.212,.075,.003]} at={[.125,.078,.102]} color="#cda579" glow={.69}/>
      <mesh position={[.125,.078,.126]}>
        <planeGeometry args={[.212,.075]}/>
        <meshPhysicalMaterial color="#bdd6e1" metalness={.28} roughness={.15} clearcoat={1} transparent opacity={.31}/>
      </mesh>
      {[-.1,-.05,0,.05,.1].map(x => <Block key={x} size={[.006,.083,.04]} at={[x+.125,.078,.115]} color="#635c51" metalness={.3}/>)}
      <Block size={[.285,.011,.15]} at={[.121,.138,.149]} color="#f9f4e8"/>
      <mesh position={[.122,.166,.091]}>
        <planeGeometry args={[.237,.043]}/><meshBasicMaterial map={sign} transparent depthWrite={false}/>
      </mesh>
      <Block walkSurface={streetLevel} size={streetLevel ? [.181,.008,.12] : [.22,.008,.12]} at={streetLevel ? [.148,.021,.187] : [.123,.021,.187]} color="#b9bab2" finish={streetLevel && "stone"}/>
      {streetLevel && <>
        {[.102,.153,.207,.258,.309].map(y=><Block key={y} size={[.278,.001,.0018]} at={[-.13,y,.137]} color="#b9b4ad"/>)}
        {[.171,.208,.245].map(y=><Block key={y} size={[.258,.001,.0018]} at={[.126,y,.089]} color="#c7c0b5"/>)}
        <Block walkSurface size={[.181,.006,.013]} at={[.148,.019,.247]} color="#afa695" finish="stone"/>
        <Block walkSurface size={[.184,.004,.019]} at={[.148,.014,.258]} color="#b6ab99" finish="stone"/>
        <Block walkSurface size={[.187,.008,.016]} at={[.148,.004,.274]} color="#bdb2a1" finish="stone"/>
        <Block walkSurface size={[.108,.008,.064]} at={[.0115,.021,top-.032]} color="#c5c1b4" finish="stone"/>
        <group name="Museum access ramp" position={[0,.002+rampHeight/2,rampCenter]} rotation-x={rampAngle}>
          <mesh position={[0,-.003,0]} receiveShadow userData={{walkSurface:true}}>
            <boxGeometry args={[width,.006,rampLength]}/>
            <meshStandardMaterial color="#c5c1b4" roughness={.72} {...finishMaterial('stone')}/>
          </mesh>
          {[-1,1].map(side => <React.Fragment key={side}>
            <Block size={[.004,.025,rampLength-.025]} at={[side*(width/2+.002),.013,0]} color="#a9aaa5" metalness={.33}/>
            {[-.045,.044].map(z=><Block key={z} size={[.005,.027,.005]}
              at={[side*(width/2+.002),.013,z]} color="#f8f3e7"/>)}
          </React.Fragment>)}
        </group>
        {[-.069,-.013,.043,.099,.155,.211].map(x => <mesh key={x} position={[x,.256,-.062]}
          rotation={[Math.PI*.11,0,0]}>
          <cylinderGeometry args={[.021,.025,.018,18,1,true,0,Math.PI]}/>
          <meshStandardMaterial color="#e8e5da" metalness={.29} side={THREE.DoubleSide}/>
        </mesh>)}
      </>}
    </group>
  );
}

function WallLabel({ text, position, size = [.76,.19], rotation = 0 }) {
  const texture = useLabel(text);
  return <mesh position={position} rotation-y={rotation}><planeGeometry args={size}/><meshBasicMaterial map={texture} transparent depthWrite={false}/></mesh>;
}

function ArtPhoto({ photo }) {
  const map = useTexture(photo.url);
  const crop = photo.crop;
  const uv = useMemo(() => crop && new Float32Array([
    crop.left, 1 - crop.top, crop.left + crop.width, 1 - crop.top,
    crop.left, 1 - crop.top - crop.height, crop.left + crop.width, 1 - crop.top - crop.height,
  ]), [crop]);
  map.colorSpace = THREE.SRGBColorSpace;
  const aspect = crop?.aspect ?? (map.image.width / map.image.height);
  const width = Math.min(1.17, 1.02 * aspect);
  return <mesh position={[0,0,.069]}>
    <planeGeometry args={[width,width / aspect]}>{uv && <bufferAttribute attach="attributes-uv" args={[uv,2]}/>}</planeGeometry>
    <meshBasicMaterial map={map} toneMapped={false}/>
  </mesh>;
}

function Exhibit({ photo, position, rotation, load }) {
  return <group position={position} rotation={[0,rotation,0]} scale={.79} name={photo.day ? `Dec ${photo.day} painting` : 'Christmas drawing'}>
    <Block size={[2.02,2.43,.04]} at={[0,-.32,-.03]} color="#f8f2e8" roughness={.72} finish="plaster"/>
    <Block size={[1.57,1.36,.095]} at={[0,0,0]} color="#9f7642" metalness={.35} roughness={.43}/>
    <Block size={[1.48,1.27,.015]} at={[0,0,.048]} color="#d7ac6d" metalness={.45}/>
    <mesh position={[0,0,.058]}><planeGeometry args={[1.429,1.226]}/><meshBasicMaterial color="#f7f1df"/></mesh>
    {load && <Suspense fallback={null}><ArtPhoto photo={photo}/></Suspense>}
    <LightPool position={[0,.43,-.007]} size={[1.91,2.18]} color="#ffe0ab" strength={.105}/>
    <Block size={[.42,.026,.105]} at={[0,.84,.055]} color="#b99561" metalness={.43}/>
    <mesh position={[0,.827,.085]} rotation={[Math.PI / 2,0,0]}>
      <planeGeometry args={[.35,.046]}/><meshBasicMaterial color="#fff0c9"/>
    </mesh>
    <Block size={[.86,.22,.024]} at={[0,-.85,.022]} color="#faf5ea"/>
    <WallLabel text={photo.day ? `Dec ${photo.day}` : 'Christmas drawing'} position={[0,-.85,.038]}/>
  </group>;
}

function OakFloor({ width, length, x = 0, z = 0 }) {
  const grain = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const context = canvas.getContext('2d');
    for (let board = 0; board < 12; board++) {
      const column = board * 43;
      const lightness = 59 + noise(board + 419) * 13;
      context.fillStyle = `hsl(32 34% ${lightness}%)`;
      context.fillRect(column, 0, 43, 512);
      for (let line = 0; line < 60; line++) {
        const x = column + noise(board * 60 + line) * 43;
        context.fillStyle = line % 2 ? '#7750312b' : '#ffe5ba21';
        context.fillRect(x, 0, .35 + noise(line + 100) * .85, 512);
      }
      context.fillStyle = '#735c493b';
      context.fillRect(column, 0, 1, 512);
      context.fillRect(column, (board * 181) % 512, 43, 1);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
  }, []);
  useEffect(() => () => grain.dispose(), [grain]);
  grain.repeat.y = length / 4;
  return <mesh position={[x,-.002,z]} rotation={[-Math.PI / 2,0,0]} receiveShadow>
    <planeGeometry args={[width,length]}/>
    <meshStandardMaterial map={grain} roughness={.54}/>
  </mesh>;
}

const whiteStone = '#ebe8de';
const trimColor = '#7b8b8e';

function WindowWall({ width, height, at, yaw = 0, panes = 4 }) {
  return <group name="Museum windows" position={at} rotation-y={yaw}>
    <mesh>
      <planeGeometry args={[width,height]}/>
      <meshPhysicalMaterial color="#bed7dc" roughness={.18} metalness={.18} clearcoat={.5}
        transparent opacity={.32} depthWrite={false} side={THREE.DoubleSide}/>
    </mesh>
    {Array.from({length:panes+1},(_,i)=><Block key={i} size={[.054,height,.066]}
      at={[-width/2+i*width/panes,0,0]} color={trimColor} finish="metal"/>)}
    {[-.5,-.12,.5].map(y=><Block key={y} size={[width+.06,.052,.071]} at={[0,y*height,0]} color={trimColor} finish="metal"/>)}
  </group>;
}

function Planter({ at:[x,z], style }) {
  return <group name="Museum plant" position={[x,0,z]}>
    <mesh position-y={.21} castShadow receiveShadow>
      <cylinderGeometry args={[.212,.157,.42,18]}/>
      <meshStandardMaterial color={style%2 ? '#a77b5e' : '#c9b99b'} roughness={.72}/>
    </mesh>
    <mesh position-y={.422} rotation-x={-Math.PI/2}>
      <circleGeometry args={[.195,20]}/><meshStandardMaterial color="#5b4534"/>
    </mesh>
    {Array.from({length:10},(_,i)=>{
      const roll=i*2.41, lean=.25+(i%3)*.11;
      return <group key={i} rotation-y={roll}>
        <mesh position={[0,.77+(i%3)*.06,.04]} rotation-x={lean}>
          <cylinderGeometry args={[.009,.013,.74,7]}/><meshStandardMaterial color="#557656"/>
        </mesh>
        <mesh position={[0,1.01+(i%4)*.064,.14]} rotation={[lean+.26,0,i%2?.17:-.19]} scale={[.086,.31,.055]}>
          <sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={['#385b4e','#5d7d59','#78905e'][i%3]} roughness={.66}/>
        </mesh>
      </group>;
    })}
  </group>;
}

function MuseumBenches() {
  return <>
    {benches.map(({x,z,yaw})=><AtlantaBench key={x+','+z} position={[x,0,z]} rotation={yaw}
      fallback={<group>
        <Block size={[1.60,.085,.42]} at={[0,.44,0]} color="#a27457" finish="wood"/>
        {[-.62,.62].map(foot=><Block key={foot} size={[.06,.43,.29]} at={[foot,.217,0]} color="#626a63"/>)}
      </group>}/>)}
  </>;
}

function Skylight({ x,z,width,length }) {
  return <group name="Glass skylight" position={[x,wallHeight,z]}>
    <mesh rotation-x={Math.PI/2}>
      <planeGeometry args={[width,length]}/>
      <meshPhysicalMaterial color="#bdd3e2" emissive="#b9d2ed" emissiveIntensity={.32}
        transparent opacity={.64} depthWrite={false} roughness={.23} metalness={.19} side={THREE.DoubleSide}/>
    </mesh>
    {[-.5,-.25,0,.25,.5].map(offset=><Block key={offset} size={[.065,.085,length]} at={[offset*width,0,0]} color="#e1e7e5"/>)}
    {[-.5,-.25,0,.25,.5].map(offset=><Block key={offset} size={[width,.085,.065]} at={[0,0,offset*length]} color="#e1e7e5"/>)}
  </group>;
}

function Atrium({ galleries }) {
  const [far,near]=corridorEnds;
  const length=near-far;
  return <group name="Winter atrium">
    <OakFloor x={0} z={(far+near)/2} width={corridorHalf*2} length={length}/>
    {[-1,1].flatMap(side=>{
      let end=far;
      const doors=galleries.filter(room=>room.side===side).sort((a,b)=>a.z-b.z);
      const runs=doors.map(room=>{
        const span=[end,room.z-portalHalf];
        end=room.z+portalHalf;
        return span;
      });
      return [...runs,[end,near]].map(([a,b])=><Block key={side+'-'+a} size={[.15,wallHeight,b-a]}
        at={[side*corridorHalf,wallHeight/2,(a+b)/2]} color={whiteStone} finish="plaster"/>);
    })}
    <group name="Museum exit doors">
      {[-1,1].map(side=><WindowWall key={side} width={corridorHalf-1.03} height={wallHeight}
        at={[side*(corridorHalf+1.03)/2,wallHeight/2,near]} yaw={Math.PI} panes={2}/>)}
      <Block at={[0,3.30,near]} size={[2.06,1.70,.14]} color={whiteStone} finish="plaster"/>
      {[-1.03,1.03].map(x=><Block key={x} at={[x,1.25,near]} size={[.08,2.52,.12]} color={trimColor} finish="metal"/>)}
      <Block at={[0,2.50,near]} size={[2.11,.08,.12]} color={trimColor} finish="metal"/>
      <Block at={[0,2.79,near-.077]} size={[1.62,.32,.052]} color="#2f574b"/>
      <WallLabel text="EXIT · ATLANTA" position={[0,2.79,near-.109]} rotation={Math.PI} size={[1.52,.29]}/>
    </group>
    <WindowWall width={corridorHalf*2} height={wallHeight} at={[0,wallHeight/2,far]}/>
    {[-1.0,-5.8,-10.6,-15.4,-20.2].map(z=><React.Fragment key={z}>
      <Skylight x={0} z={z} width={3.45} length={4.75}/>
      <LightPool position={[0,.003,z]} rotation={[-Math.PI/2,0,0]} size={[3.62,4.61]} color="#d6e9ec" strength={.18}/>
    </React.Fragment>)}
    <Block at={[0,-.08,near+2.7]} size={[11,.14,6]} color="#e2ebec" finish="snow"/>
    <group position={[0,0,near+2]}>
      {[-2.12,2.12].map((x,i)=><group key={x} position={[x,0,i*.4]}>
        {[1.18,.83,.48].map((y,j)=><mesh key={y} position-y={y}>
          <coneGeometry args={[.34+j*.16,.74+j*.13,12]}/><meshStandardMaterial color={j%2 ? '#5e7d75' : '#456e65'}/>
        </mesh>)}
      </group>)}
    </group>
    <group name="Gallery directory" position={[0,3.65,near+.086]} rotation-y={0}>
      <Block at={[0,0,0]} size={[2.68,.90,.058]} color="#f9f2df" finish="stone"/>
      <WallLabel text={'HIGH MUSEUM OF ART\nThe December collection'} position={[0,0,.047]} size={[2.56,.84]}/>
    </group>
  </group>;
}

function GalleryRoom({ room, exhibits, load }) {
  const { side,z,name,accent,friend,photos }=room;
  const width=roomOuter-corridorHalf;
  const roofSide=(width-2.7)/2;
  const roofEnd=roomHalf-4.69/2;
  return <group name={name}>
    <OakFloor x={side*roomCenter} z={z} width={width} length={roomHalf*2}/>
    {[-1,1].map(edge=><Block key={edge} size={[width,wallHeight,.16]}
      at={[side*roomCenter,wallHeight/2,z+edge*roomHalf]} color="#f1ece0" finish="plaster"/>)}
    <Block size={[.16,3.42,roomHalf*2]} at={[side*roomOuter,1.71,z]} color="#e9e5da" finish="plaster"/>
    <WindowWall width={roomHalf*2-.06} height={.73} yaw={-side*Math.PI/2} at={[side*roomOuter,3.785,z]} panes={5}/>
    <Skylight x={side*roomCenter} z={z} width={2.7} length={4.69}/>
    {[-1,1].map(edge=><React.Fragment key={edge}>
      <Block size={[roofSide,.12,roomHalf*2]} at={[side*roomCenter+edge*(1.35+roofSide/2),wallHeight,z]}
        color="#f3ede1" finish="plaster"/>
      <Block size={[2.7,.12,roofEnd]} at={[side*roomCenter,wallHeight,z+edge*(roomHalf-roofEnd/2)]}
        color="#f3ede1" finish="plaster"/>
      <Block size={[width,.45,.038]} at={[side*roomCenter,.228,z+edge*(roomHalf-.102)]}
        color="#e0d8c7" finish="plaster"/>
    </React.Fragment>)}
    <Block size={[.036,.45,roomHalf*2-.18]} at={[side*(roomOuter-.102),.228,z]}
      color="#d9d7ca" finish="plaster"/>
    <Block size={[.15,.30,portalHalf*2]} at={[side*corridorHalf,wallHeight-.15,z]} color={whiteStone} finish="plaster"/>
    {[-1,1].map(edge=><Block key={edge} size={[.17,wallHeight,.11]} at={[side*corridorHalf,wallHeight/2,z+edge*portalHalf]}
      color={accent}/>)}
    <group position={[side*(corridorHalf-.116),3.02,z]} rotation-y={-side*Math.PI/2}>
      <Block size={[2.27,.68,.085]} at={[0,0,0]} color="#f6edda" finish="stone"/>
      <Block size={[2.27,.078,.022]} at={[0,-.31,.046]} color={accent}/>
      <WallLabel text={name+'\n'+friend+'’s gallery'} size={[2.17,.56]} position={[0,.018,.053]}/>
    </group>
    <group position={[side*(corridorHalf+.11),1.93,z-2.17]} rotation-y={side*Math.PI/2}>
      <Block size={[1.69,1.01,.054]} at={[0,0,0]} color="#f9f0de" finish="stone"/>
      <Block size={[1.69,.062,.022]} at={[0,-.488,.03]} color={accent}/>
      <WallLabel text={photos.length ? `${friend}’s collection\n${photos.length} ${photos.length===1?'memory':'memories'} on display`
        : `${friend}’s collection\nWaiting for its first memory`} size={[1.57,.79]} position={[0,0,.039]}/>
    </group>
    <mesh position={[side*5.16,.0018,z]} rotation-x={-Math.PI/2} scale={[1,.68,1]}>
      <circleGeometry args={[1.31,36]}/><meshStandardMaterial color={accent} roughness={.93}/>
    </mesh>
    <LightPool position={[side*roomCenter,.003,z-1.21]} rotation={[-Math.PI/2,0,0]} size={[4.4,4.9]} color="#fff1d4" strength={.18}/>
    <pointLight position={[side*roomCenter,3.72,z]} color="#fff1d7" intensity={8} distance={8.5} decay={2}/>
    {exhibits.map(({photo,at,rotation,index})=><Exhibit key={index} photo={photo} position={at} rotation={rotation} load={load}/>)}
  </group>;
}

export default function HighMuseum({ explorer, galleries, onNearby, onRoom, onReady, onExit, friend }) {
  const { camera, gl, scene } = useThree();
  const previous=useRef({nearby:-2,room:null});
  const [visibleFrom,setVisibleFrom]=React.useState(0);
  const layout=useMemo(()=>{
    let next=0;
    return galleries.map(room=>({
      room,exhibits:room.photos.map((photo,i)=>({...museumExhibitSlots(room)[i],photo,index:next++})),
    }));
  },[galleries]);

  useEffect(()=>{
    camera.near=.035;
    camera.fov=62;
    camera.updateProjectionMatrix();
    gl.shadowMap.needsUpdate=true;
    scene.background=new THREE.Color('#dbeaf3');
    onReady();
    return ()=>{scene.background=null;};
  },[camera,gl,scene]);

  useFrame((_,delta)=>{
    const {indoor,keys}=explorer.current;
    const dt=Math.max(0,Math.min(delta,.085));
    indoor.yaw+=(Number(keys.has('lookRight'))-Number(keys.has('lookLeft')))*dt*1.45;
    moveWalker(indoor,keys,dt,indoorWalkingPace,museumWalkable,museumCanCross);
    if (indoor.z>=museumExitZ) {
      if (!previous.current.exiting) {
        previous.current.exiting=true;
        onExit();
      }
      return;
    }
    const row=Math.max(0,Math.round(-indoor.z/7.9));
    if(previous.current.row!==row) { previous.current.row=row;setVisibleFrom(indoor.z); }
    const room=museumRoomAt(indoor.x,indoor.z);
    if(previous.current.room!==room?.slug){
      previous.current.room=room?.slug;
      onRoom(room?.slug??null);
    }
    let nearby=-1, minimum=Infinity;
    const exhibits=layout.find(entry=>entry.room.slug===room?.slug)?.exhibits ?? [];
    for(const {at:[x,y,z],index} of exhibits){
      const dx=x-indoor.x,dz=z-indoor.z;
      const range=Math.hypot(dx,dz);
      if(range>2.72 || range<.26) continue;
      const angle=Math.atan2(dx,-dz)-indoor.yaw;
      const turn=Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
      const sight=1.63+Math.tan(indoor.pitch-.29)*range;
      const score=range*.55+turn*.62+Math.abs(y-sight)*.63;
      if(turn<1.44 && score<minimum) { minimum=score;nearby=index; }
    }
    if(nearby!==previous.current.nearby){previous.current.nearby=nearby;onNearby(nearby);}
  });

  const walker=explorer.current.indoor;
  return <>
    <Walker walker={walker} ground={0} height={detectiveMeters} friend={friend}
      canSee={(x,z)=>museumWalkable(x,z,false) && museumCanCross([walker.x,walker.z],[x,z],false)}/>
    <hemisphereLight intensity={1.58} color="#fff7e9" groundColor="#a7a29a"/>
    <directionalLight position={[-3,11,6]} intensity={1.32} color="#fff3df"
      castShadow shadow-mapSize={[1024,1024]} shadow-camera-left={-12} shadow-camera-right={12}
      shadow-camera-top={12} shadow-camera-bottom={-12} shadow-camera-far={36} shadow-normalBias={.022}/>
    <fog attach="fog" args={['#e5e5dd',24,45]}/>
    <Atrium galleries={galleries}/>
    <group name="Five friends’ galleries">
      {layout.map(({room,exhibits})=><GalleryRoom key={room.slug} room={room} exhibits={exhibits}
        load={Math.abs(room.z-visibleFrom)<8.3}/>)}
    </group>
    <MuseumBenches/>
    {plants.map((at,index)=><Planter key={at.join(',')} at={at} style={index}/>)}
  </>;
}
