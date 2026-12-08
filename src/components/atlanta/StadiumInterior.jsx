import React, { useEffect, useMemo } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Block } from './AtlantaSkyline';
import { detectiveMeters, indoorWalkingPace, moveWalker, stadiumScale } from './walkingMotion';
import Walker from './Walker';
import { finishMaterial } from './SurfaceFinish';
import LightPool from './LightPool';

const [fieldScaleX,,fieldScaleZ] = stadiumScale;
const turfLength = 43;
const turfWidth = 24;
const tiers = Array.from({ length: 14 }, (_, row) => ({
  x: 18 + row * .97,
  z: 29 + row * 1.12,
  y: .55 + row * .57 + (row > 7 ? 1.5 : 0),
}));

function makeField() {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 1152;
  const context = canvas.getContext('2d');
  context.fillStyle = '#235842';
  context.fillRect(0,0,640,1152);
  for (let i = 1; i <= 10; i++) {
    context.fillStyle = i % 2 ? '#3b7255' : '#37684d';
    context.fillRect(0,i*96,640,96);
    context.fillStyle = '#eaecdb';
    context.fillRect(17,i*96,606,2.7);
    for (let mark = 0; mark < 5; mark++) {
      const y = i * 96 + mark * 19.2;
      for (const x of [190,438]) context.fillRect(x,y,12,2);
    }
    if (i < 10) {
      const number = i <= 5 ? i * 10 : (10-i) * 10;
      context.font = '700 30px sans-serif';
      context.fillText(number,37,i*96-8);
      context.fillText(number,568,i*96-8);
    }
  }
  context.strokeStyle = '#f2eee0';
  context.lineWidth = 6;
  context.strokeRect(12,12,616,1128);
  context.fillStyle = '#682836';
  context.fillRect(16,16,608,77);
  context.fillRect(16,1059,608,77);
  context.fillStyle = '#fff0db';
  context.textAlign = 'center';
  context.font = '900 52px sans-serif';
  context.fillText('ATLANTA',320,76);
  context.fillText('ATLANTA',320,1118);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeHalo() {
  const canvas = document.createElement('canvas');
  canvas.width = 1536;
  canvas.height = 112;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0,0,0,112);
  gradient.addColorStop(0,'#32172b');
  gradient.addColorStop(.5,'#861e39');
  gradient.addColorStop(1,'#351426');
  context.fillStyle = gradient;
  context.fillRect(0,0,1536,112);
  context.strokeStyle = '#f1c494';
  context.strokeRect(1,5,1534,102);
  context.fillStyle = '#fff1d7';
  context.textAlign = 'center';
  context.font = '700 43px Georgia';
  context.fillText('MERCEDES-BENZ STADIUM',768,70);
  for (const x of [250,1286]) {
    context.font = '39px Georgia';
    context.fillText('✦   ATLANTA   ✦',x,67);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.repeat.x = -4;
  return map;
}

const concoursePosts = Array.from({length:64},(_,i) => {
  const angle = i*Math.PI/32;
  return [26*Math.cos(angle),5.58,38.25*Math.sin(angle)];
});

function Concourse() {
  const setPosts = mesh => {
    if (!mesh) return;
    const transform = new THREE.Matrix4();
    concoursePosts.forEach(([x,y,z],i) => mesh.setMatrixAt(i,transform.makeTranslation(x,y,z)));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  return <>
    <mesh position={[0,5.58,0]} scale={[26.35,1,38.6]}>
      <cylinderGeometry args={[1,1,2.13,96,1,true]}/>
      <meshStandardMaterial color="#50515a" side={THREE.DoubleSide} roughness={.84} {...finishMaterial('concrete')}/>
    </mesh>
    <instancedMesh ref={setPosts} args={[undefined,undefined,concoursePosts.length]}>
      <boxGeometry args={[.23,1.69,.26]}/><meshStandardMaterial color="#a7a097" roughness={.69}/>
    </instancedMesh>
    <mesh position={[0,6.26,0]} scale={[26.1,1,38.32]}>
      <cylinderGeometry args={[1,1,.079,96,1,true]}/><meshBasicMaterial color="#e1cbad" side={THREE.DoubleSide}/>
    </mesh>
  </>;
}

function SeatBowl() {
  const seats = useMemo(() => {
    const matrix = new THREE.Object3D();
    return tiers.flatMap(({ x,z,y }, row) => {
      const count = 212 + row * 8;
      return Array.from({ length:count }, (_,i) => {
        if (i % Math.round(count / 8) < 2) return null;
        const angle = i/count * Math.PI*2;
        matrix.position.set(x*Math.cos(angle),y+.26,z*Math.sin(angle));
        matrix.rotation.set(0,-angle + Math.PI/2,0);
        matrix.updateMatrix();
        return { matrix:matrix.matrix.clone(), color:(i + row) % 5 ? '#752a3b' : '#a94755' };
      }).filter(Boolean);
    });
  },[]);
  const setSeats = mesh => {
    if (!mesh) return;
    seats.forEach(({matrix,color}, i) => {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,new THREE.Color(color));
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  return <>
    {tiers.map(({x,z,y}, index) => <React.Fragment key={y}>
      <mesh position={[0,y,0]} scale={[x,1,z]} rotation-y={Math.PI / 128}>
        <cylinderGeometry args={[1,1,index===8 ? 1.18 : .57,96,1,true]}/>
        <meshStandardMaterial color={index===8 ? "#323841" : "#696974"} side={THREE.DoubleSide} roughness={.81} {...finishMaterial('concrete')}/>
      </mesh>
      <mesh position={[0,y+.274,0]} scale={[x+1.02,z+1.21,1]} rotation-x={-Math.PI/2}>
        <ringGeometry args={[.952,1,96]}/>
        <meshStandardMaterial color="#8a8584" side={THREE.DoubleSide} roughness={.86} {...finishMaterial('concrete')}/>
      </mesh>
    </React.Fragment>)}
    <instancedMesh ref={setSeats} args={[undefined,undefined,seats.length]}>
      <boxGeometry args={[.245,.27,.16]}/><meshStandardMaterial color="#fff4ed" roughness={.54}/>
    </instancedMesh>
  </>;
}

export default function StadiumInterior({ explorer, onReady, friend }) {
  const { camera,scene } = useThree();
  const [field,halo] = useMemo(() => [makeField(),makeHalo()], []);
  useEffect(() => {
    camera.near = .065;
    const previousFar = camera.far;
    camera.far = 180;
    camera.fov = 65;
    camera.updateProjectionMatrix();
    scene.background = new THREE.Color('#8fa9bf');
    onReady();
    return () => { scene.background = null; camera.far = previousFar; camera.updateProjectionMatrix(); };
  },[camera,scene]);
  useEffect(() => () => { field.dispose(); halo.dispose(); },[field,halo]);

  useFrame((_, delta) => {
    const { indoor, keys } = explorer.current;
    const dt = Math.min(Math.max(0,delta),.085);
    indoor.yaw += (Number(keys.has('lookRight')) - Number(keys.has('lookLeft'))) * dt * 1.45;
    moveWalker(indoor,keys,dt,indoorWalkingPace,(x,z) => (x/(16*fieldScaleX))**2 + (z/(26*fieldScaleZ))**2 < 1);
  });

  return <>
    <Walker walker={explorer.current.indoor} ground={0} height={detectiveMeters} friend={friend}
      canSee={(x,z) => (x/(17*fieldScaleX))**2 + (z/(27*fieldScaleZ))**2 < 1}/>
    <hemisphereLight color="#d7e5ff" groundColor="#414a57" intensity={1.45}/>
    <directionalLight color="#ffecd4" position={[10,28,14]} intensity={1.7}/>
    <pointLight position={[0,18.6,-30.6]} color="#b4cdff" intensity={188} distance={64}/>
    <pointLight position={[0,20.15,35.7]} color="#ffe0b9" intensity={233} distance={65}/>
    <fog attach="fog" args={['#8797a8',80,173]}/>
    <group scale={stadiumScale}>
      <mesh position={[0,-.043,0]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[40,65]}/><meshStandardMaterial color="#354044" roughness={.87} {...finishMaterial("concrete")}/>
      </mesh>
      <mesh rotation-x={-Math.PI/2}>
        <planeGeometry args={[turfWidth,turfLength]}/><meshStandardMaterial map={field} roughness={.8} {...finishMaterial("turf")}/>
      </mesh>
      {[-13,13].map(z => <LightPool key={z} position={[0,.006,z]} rotation={[-Math.PI/2,0,0]}
        size={[38,31]} color={z<0 ? '#aecbff' : '#ffe2b0'} strength={.074}/>)}
      <Concourse/>
      <SeatBowl/>
      <mesh position={[0,10.5,0]} scale={[23.3,1,32.5]}>
        <cylinderGeometry args={[1,1,2.05,64,1,true]}/><meshBasicMaterial color="#f5e6de" map={halo} side={THREE.DoubleSide} toneMapped={false}/>
      </mesh>
      <mesh position={[0,11,0]} scale={[32,1,45]}>
        <cylinderGeometry args={[1,1,7,64,1,true]}/><meshStandardMaterial color="#445360" side={THREE.DoubleSide}/>
      </mesh>
      <mesh position={[0,7.56,0]} scale={[28,1,39]}>
        <cylinderGeometry args={[1,1,.42,96,1,true]}/><meshBasicMaterial color="#723244" side={THREE.DoubleSide}/>
      </mesh>
      {[9.39,11.62].map(y => <mesh key={y} position={[0,y,0]} scale={[23.5,32.7,1]} rotation-x={Math.PI/2}>
        <torusGeometry args={[1,.006,8,96]}/><meshStandardMaterial color="#b8c0c2" metalness={.4}/>
      </mesh>)}
      {Array.from({length:8},(_,i) => {
        const angle = i*Math.PI/4;
        return <group key={i} rotation-y={angle}>
          <mesh position={[0,15.7,31]} rotation={[.17,-.29,0]}>
            <boxGeometry args={[15.8,.42,23]}/><meshStandardMaterial color="#b0bac7" emissive="#647485" emissiveIntensity={.3} metalness={.22} roughness={.55} {...finishMaterial("concrete")}/>
          </mesh>
          <mesh position={[0,13.2,23.6]}>
            <boxGeometry args={[13.1,.14,.18]}/><meshBasicMaterial color="#fff3d9"/>
          </mesh>
        </group>;
      })}
      {[-1,1].map(side => <group key={side} position={[0,0,side*21.3]}>
        <Block size={[.11,1.966,.11]} at={[0,.983,0]} color="#e9bf4a"/>
        <Block size={[2.77,.10,.10]} at={[0,1.966,0]} color="#e9bf4a"/>
        {[-1,1].map(post => <Block key={post} size={[.047,6.88,.047]} at={[post*1.385,5.406,0]} color="#e9bf4a"/>)}
      </group>)}
    </group>
  </>;
}
