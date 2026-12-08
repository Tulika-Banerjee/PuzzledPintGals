import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { playWaymoHorn } from '../../adventAudio';
import { Block, STREET } from './AtlantaSkyline';
import { laneBlocked, sampleLane, traffic, trafficPace } from './streetTraffic';

const rubber = '#282d32';
const roof = '#2c3e49';
const carScale = [1.18,1.34,1.40];
const bikeScale = .85;
const carClearance = .028;

function useWaymoMark() {
  const texture=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=256;
    canvas.height=88;
    const ctx=canvas.getContext('2d');
    ctx.font='800 43px sans-serif';
    ctx.textAlign='center';
    ctx.fillStyle='#225365';
    ctx.fillText('WAYMO',128,59,208);
    ctx.strokeStyle='#5f9ba5';
    ctx.lineWidth=6;
    ctx.beginPath();ctx.moveTo(40,72);ctx.lineTo(215,72);ctx.stroke();
    const map=new CanvasTexture(canvas);
    map.colorSpace=SRGBColorSpace;
    return map;
  },[]);
  useEffect(()=>()=>texture.dispose(),[texture]);
  return texture;
}

function RoundedBody({ at, size, color, edge=.006 }) {
  const geometry=useMemo(()=>new RoundedBoxGeometry(...size,2,edge),[size[0],size[1],size[2],edge]);
  useEffect(()=>()=>geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} position={at} castShadow receiveShadow>
    <meshStandardMaterial color={color} metalness={.35} roughness={.28}/>
  </mesh>;
}

function Car({ mark }) {
  return <>
    <RoundedBody at={[0,.019,0]} size={[.044,.022,.108]} color="#e2e9e8"/>
    <RoundedBody at={[0,.033,.002]} size={[.038,.020,.058]} color={roof}/>
    <RoundedBody at={[0,.043,.005]} size={[.035,.004,.047]} color="#f3f3e7" edge={.002}/>
    <RoundedBody at={[0,.025,-.033]} size={[.040,.011,.036]} color="#e7edec" edge={.004}/>
    <Block size={[.032,.007,.002]} at={[0,.016,-.054]} color="#324c58" roughness={.33}/>
    <mesh position={[0,.047,.002]}><cylinderGeometry args={[.011,.0125,.007,18]}/>
      <meshStandardMaterial color={roof} metalness={.54} roughness={.29}/>
    </mesh>
    <mesh position={[0,.052,.002]}><cylinderGeometry args={[.008,.009,.0037,18]}/>
      <meshStandardMaterial color="#75a5b1" metalness={.61} roughness={.27}/>
    </mesh>
    {[-1,1].map(side=><group key={side}>
      <mesh position={[side*.0223,.021,-.010]} rotation-y={side*Math.PI/2}>
        <planeGeometry args={[.044,.013]}/><meshBasicMaterial map={mark} transparent alphaTest={.45}/>
      </mesh>
      <Block size={[.005,.005,.009]} at={[side*.023,.029,-.018]} color={roof} metalness={.47}/>
      <mesh position={[side*.014,.021,-.055]}><boxGeometry args={[.009,.004,.0017]}/>
        <meshStandardMaterial color="#f3f8e7" emissive="#e4f2d7" emissiveIntensity={.70}/>
      </mesh>
      <mesh name="Brake lamp" position={[side*.015,.021,.055]}><boxGeometry args={[.009,.004,.0017]}/>
        <meshStandardMaterial color="#b22c47" emissive="#f33b49" emissiveIntensity={.34}/>
      </mesh>
      {[-.035,.035].map(z=><group key={z} name="Rolling wheel" position={[side*.019,.0094,z]}>
        <mesh rotation-z={Math.PI/2}><cylinderGeometry args={[.0096,.0096,.0066,16]}/><meshStandardMaterial color={rubber}/></mesh>
        <mesh position-x={side*.0035} rotation-y={side*Math.PI/2}><circleGeometry args={[.0056,13]}/>
          <meshStandardMaterial color="#879599" metalness={.65}/>
        </mesh>
        <Block size={[.0013,.009,.002]} at={[side*.0036,0,0]} color="#dfe8e8"/>
      </group>)}
    </group>)}
  </>;
}

function Frame({ from,to,color,size=.0016 }) {
  const a=new Vector3(...from), b=new Vector3(...to);
  const center=a.clone().lerp(b,.5);
  const direction=b.sub(a);
  const length=direction.length();
  const up=new Vector3(0,1,0);
  const turn=up.cross(direction).normalize();
  return <mesh position={center} onUpdate={mesh=>mesh.setRotationFromAxisAngle(turn,Math.acos(direction.y/length))}>
    <cylinderGeometry args={[size,size,length,7]}/><meshStandardMaterial color={color} metalness={.29}/>
  </mesh>;
}

function Bike({ color }) {
  const joints=[[0,.014,.019],[0,.014,-.022],[0,.029,-.004],[0,.034,.013]];
  return <group name="Bicycle">
    {[0,1].map(i=><group key={i} name="Rolling wheel" position={joints[i]}>
      <mesh rotation-y={Math.PI/2}><torusGeometry args={[.0125,.0016,7,19]}/><meshStandardMaterial color={rubber}/></mesh>
      {Array.from({length:5},(_,p)=><Block key={p} at={[0,0,0]} size={[.0006,.023,.0006]} rotation={[p*Math.PI/5,0,0]} color="#bac2c0"/>)}
    </group>)}
    {[[0,2],[0,3],[1,2],[2,3],[1,3]].map(([a,b])=><Frame key={a+','+b} from={joints[a]} to={joints[b]} color={color}/>)}
    <Frame from={joints[1]} to={[0,.041,-.016]} color={rubber}/>
    <Block size={[.019,.002,.002]} at={[0,.041,-.016]} color={rubber}/>
    <Block size={[.009,.0027,.009]} at={[0,.036,.011]} color={rubber}/>
    <group rotation-x={-.24} position={[0,.036,.011]}>
      <RoundedBody at={[0,.015,.000]} size={[.015,.024,.014]} color={color} edge={.005}/>
      <mesh position={[0,.030,-.003]}><sphereGeometry args={[.0073,10,7]}/><meshStandardMaterial color="#b7886d"/></mesh>
      <mesh position={[0,.034,-.002]} scale={[1,.56,1.11]}>
        <sphereGeometry args={[.008,10,7]}/><meshStandardMaterial color="#eee0c6"/>
      </mesh>
      <RoundedBody at={[0,.018,.007]} size={[.013,.015,.007]} color="#434b57" edge={.003}/>
    </group>
    {[-1,1].map(side=><group key={side}>
      <Frame from={[side*.006,.056,.003]} to={[side*.008,.042,-.016]} color={color} size={.0025}/>
      <group name="Pedaling leg" position={[side*.006,.036,.011]}>
        <Frame from={[0,0,0]} to={[0,-.010,-.011]} color="#3c4652" size={.0029}/>
        <Frame from={[0,-.010,-.011]} to={[0,-.022,-.010]} color="#3c4652" size={.0023}/>
      </group>
    </group>)}
  </group>;
}

export default function AtlantaTraffic({ explorer }) {
  const mark=useWaymoMark();
  const models=useRef([]);
  const agents=useRef(traffic.map(config=>({config,distance:config.lane.length*config.start,speed:config.pace,hold:0})));
  useEffect(()=>()=>{explorer.current.streetTraffic=[];},[explorer]);
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.075);
    const {x,z,riding,yaw:heading,vx=0,vz=0}=explorer.current.outdoor;
    const characters=explorer.current.streetOccupants ?? [];
    const obstructions=agents.current.map(agent=>{
      const {x,z}=sampleLane(agent.config.lane,agent.distance);
      return [x,z,agent.config.type==='car' ? .058 : .019];
    });
    const trafficBounds=[];
    for(const [index,agent] of agents.current.entries()){
      const model=models.current[index];
      if (!agent.parts) {
        agent.parts={ wheels:[], brakes:[], legs:[] };
        model.traverse(object=>{
          if(object.name==='Rolling wheel') agent.parts.wheels.push(object);
          if(object.name==='Brake lamp') agent.parts.brakes.push(object.material);
          if(object.name==='Pedaling leg') agent.parts.legs.push(object);
        });
      }
      const {config}=agent;
      const car=config.type==='car';
      const blocked=laneBlocked(config.lane,agent.distance,[[x,z,riding?.020:.013],...characters,...obstructions.filter((_,i)=>i!==index)],
        car ? .136 : .075,car ? carClearance : .014);
      agent.hornCooldown=Math.max(0,(agent.hornCooldown??0)-dt);
      if (car && blocked && !agent.hornCooldown) {
        const point=sampleLane(config.lane,agent.distance);
        const isMoving=Math.hypot(vx,vz)>.012;
        const forwardX=isMoving ? vx : Math.sin(heading);
        const forwardZ=isMoving ? vz : -Math.cos(heading);
        const behind=(x-point.x)*forwardX+(z-point.z)*forwardZ>0;
        const playerInLane=behind && laneBlocked(config.lane,agent.distance,[[x,z,.013]],.148,carClearance);
        if (playerInLane && playWaymoHorn()) agent.hornCooldown=7;
      }
      const travel=trafficPace(agent,blocked,dt);
      agent.distance+=travel;
      const point=sampleLane(config.lane,agent.distance);
      const ahead=sampleLane(config.lane,agent.distance+(car?.029:.020));
      const yaw=Math.atan2(point.x-ahead.x,point.z-ahead.z);
      model.position.set(point.x,STREET+.005,point.z);
      model.rotation.y=yaw;
      model.userData.speed=agent.speed;
      model.userData.yielding=agent.hold>0;
      const wheelRadius=car ? .0096*carScale[2] : .014*bikeScale;
      for(const wheel of agent.parts.wheels) wheel.rotation.x-=travel/wheelRadius;
      for(const brake of agent.parts.brakes) brake.emissiveIntensity=agent.hold>0?2:.38;
      for(const [i,leg] of agent.parts.legs.entries()) leg.rotation.x=Math.sin(agent.distance*100+i*Math.PI)*.47;
      for(const offset of car ? [-.052,0,.052] : [-.014,.014]){
        trafficBounds.push([point.x-Math.sin(yaw)*offset,point.z-Math.cos(yaw)*offset,car ? carClearance : .011]);
      }
    }
    explorer.current.streetTraffic=trafficBounds;
  });
  return <group name="Atlanta street traffic">
    {traffic.map((config,index)=><group key={config.name} ref={model=>{models.current[index]=model;}} name={config.name}>
      {config.type==='car' ? <group name="Waymo vehicle body" scale={carScale}><Car mark={mark}/></group>
        : <group scale={bikeScale}><Bike color={config.color}/></group>}
    </group>)}
  </group>;
}
