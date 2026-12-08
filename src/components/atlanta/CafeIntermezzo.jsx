import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { CanvasTexture, CatmullRomCurve3, MathUtils, SRGBColorSpace, Vector3 } from 'three';
import { Block, STREET } from './AtlantaSkyline';
import { cafeGuests, cafeTables } from './streetLife';
import { StreetPerson } from './StreetPeople';
import { advanceStride, armPose, footPose, streetCharacterHeight } from './walkingMotion';

function CafeSign() {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width=720;
    canvas.height=122;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#3a2d2b';
    ctx.fillRect(0,0,720,122);
    ctx.strokeStyle='#c59c62';
    ctx.lineWidth=4;
    ctx.strokeRect(14,11,692,100);
    ctx.font='italic 63px Georgia';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    ctx.fillStyle='#f2c982';
    ctx.fillText('Café Intermezzo',360,61,630);
    const texture=new CanvasTexture(canvas);
    texture.colorSpace=SRGBColorSpace;
    return texture;
  },[]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <mesh position={[0,.102,.009]}>
    <planeGeometry args={[.205,.033]}/><meshBasicMaterial map={map}/>
  </mesh>;
}

const brass='#a88754';
const espresso='#4c352f';

function CafeFront() {
  return <group position={[.58,STREET,1.316]}>
    <Block size={[.209,.114,.009]} at={[0,.057,.004]} color={espresso} finish="wood"/>
    {[-.070,-.021,.030,.077].map((x,i)=><group key={x} position-x={x}>
      <Block size={[.041,.065,.005]} at={[0,.044,.011]} color={i===2 ? '#c98a58' : '#b38258'} glow={.64} roughness={.28}/>
      <Block size={[.041,.003,.003]} at={[0,.063,.015]} color={espresso}/>
      <Block size={[.002,.058,.004]} at={[0,.044,.016]} color={espresso}/>
      <Block size={[.043,.016,.004]} at={[0,.012,.013]} color={espresso}/>
      <Block size={[.006,.012,.003]} at={[.009,.039,.016]} color={brass}/>
    </group>)}
    {[-.103,.104].map(x=><group key={x} position-x={x}>
      <Block size={[.012,.087,.013]} at={[0,.046,.013]} color="#c9ad8b" finish="stone"/>
      <Block size={[.016,.006,.018]} at={[0,.085,.013]} color="#d3b791"/>
      <Block size={[.015,.007,.017]} at={[0,.008,.013]} color="#9c826a"/>
    </group>)}
    <CafeSign/>
    <Block size={[.218,.009,.032]} at={[0,.083,.016]} color="#382e2d" finish="wood"/>
    <Block size={[.221,.0025,.006]} at={[0,.078,.031]} color={brass} metalness={.5}/>
    {[-.082,.082].map(x=><group key={x} position={[x,.073,.032]}>
      <mesh>
        <torusGeometry args={[.009,.0032,7,17]}/><meshStandardMaterial color="#3f6350" roughness={.84}/>
      </mesh>
      <Block size={[.007,.004,.004]} at={[0,-.007,.002]} color="#b33e48"/>
    </group>)}
  </group>;
}

function Mug({ at, color, name }) {
  return <group position={at} name={name}>
    <mesh position-y={.003}>
      <cylinderGeometry args={[.0036,.0028,.006,12]}/><meshStandardMaterial color={color} roughness={.36}/>
    </mesh>
    <mesh position={[.004,.003,0]}>
      <torusGeometry args={[.0017,.00055,5,8]}/><meshStandardMaterial color={color} roughness={.36}/>
    </mesh>
  </group>;
}

function BistroTable({ at:[x,z], index }) {
  return <group position={[x,STREET+.019,z]} name="Bistro table">
    <mesh position-y={.025}>
      <cylinderGeometry args={[.021,.021,.0036,22]}/><meshStandardMaterial color="#6f4a36" roughness={.58}/>
    </mesh>
    <mesh position-y={.012}>
      <cylinderGeometry args={[.003,.0045,.024,10]}/><meshStandardMaterial color="#343637" metalness={.61} roughness={.49}/>
    </mesh>
    <Block size={[.027,.002,.007]} at={[0,.001,0]} color="#403636"/>
    {[-1,1].map(side=><group key={side} position={[0,0,side*.032]}>
      <Block size={[.020,.003,.017]} at={[0,.014,0]} color="#a38362" finish="wood"/>
      {[-1,1].map(leg=><group key={leg} position-x={leg*.007}>
        <Block size={[.002,.014,.004]} at={[0,.007,side*.004]} color="#423b3b"/>
        <Block size={[.002,.025,.003]} at={[0,.0125,-side*.006]} color="#51483f"/>
      </group>)}
      <Block size={[.020,.011,.003]} at={[0,.024,side*.010]} color="#a48257"/>
    </group>)}
    <Mug name={`Café mug ${cafeGuests[index*2+1].name}`} at={[-.009,.028,.007]} color={index===1 ? '#b9736d' : '#f2dfbe'}/>
    <Mug name={`Café mug ${cafeGuests[index*2].name}`} at={[.009,.028,-.006]} color="#dddccb"/>
    <mesh position-y={.0278}>
      <cylinderGeometry args={[.0074,.0074,.0013,14]}/><meshStandardMaterial color="#e8d8bf" roughness={.37}/>
    </mesh>
    <Block size={[.009,.004,.006]} at={[0,.031,0]} color={index===1 ? '#6f4635' : '#c49058'}/>
  </group>;
}

const strings = [
  [[.427,.103,1.343],[.423,.081,1.453],[.426,.095,1.558]],
  [[.426,.095,1.558],[.514,.082,1.558],[.610,.095,1.558]],
  [[.610,.095,1.558],[.611,.082,1.451],[.613,.103,1.343]],
];

function TerraceLights() {
  const cords=useMemo(()=>strings.map(points=>new CatmullRomCurve3(points.map(point=>new Vector3(...point)))),[]);
  return <group position-y={STREET} name="Café Christmas lights">
    {[.426,.610].map(x=><Block key={x} size={[.003,.087,.003]} at={[x,.052,1.558]} color="#3d4140" metalness={.44}/>)}
    {cords.map((cord,index)=><group key={index}>
      <mesh><tubeGeometry args={[cord,12,.00065,4,false]}/><meshStandardMaterial color="#4a4341"/></mesh>
      {Array.from({length:8},(_,i)=>{
        const at=cord.getPoint((i+.4)/8);
        return <mesh key={i} position={[at.x,at.y-.002,at.z]}>
          <sphereGeometry args={[.0022,8,6]}/>
          <meshStandardMaterial color="#ffd5a3" emissive={i%3===0 ? '#e5a763' : '#ffc780'} emissiveIntensity={.44}
            userData={{nightLight:2.75}}/>
        </mesh>;
      })}
    </group>)}
  </group>;
}

const guestSize=streetCharacterHeight*.98;
const terraceFloor=STREET+.019;

function SeatedGuest({ person, index, explorer, reducedMotion }) {
  const model=useRef(null);
  const rig=useRef(null);
  const {scene}=useThree();
  const clock=useRef(0);
  const cupColor=index%2 ? (index===3 ? '#b9736d' : '#f2dfbe') : '#dddccb';

  useFrame((_,dt)=>{
    if (!rig.current) {
      const outfit=model.current.getObjectByName('Detailed outfit');
      const sleeves=[];
      outfit.traverse(part=>{if(part.name==='sleeve')sleeves.push(part);});
      const [left,right]=sleeves;
      rig.current={left,right,arm:right.getObjectByName('forearm'),head:outfit.getObjectByName('Head motion'),
        mouth:outfit.getObjectByName('Speaking mouth'),cup:outfit.getObjectByName('Cup in hand'),
        fork:outfit.getObjectByName('Fork in hand'),tableCup:scene.getObjectByName(`Café mug ${person.name}`)};
    }
    const {left,right,arm,head,mouth,cup,fork,tableCup}=rig.current;
    clock.current+=Math.min(dt,.085);
    const time=(clock.current+Math.floor(index/2)*3.7)%19;
    const together=index%2 ? time : (time+8)%19;
    const speakingToPlayer=explorer.current.talkingTo===person.talkIndex;
    const gestures=reducedMotion ? 0 : 1;
    const speaking=gestures*Number(speakingToPlayer || together<3.6);
    const sip=gestures*MathUtils.smoothstep(together,5.0,5.9)*(1-MathUtils.smoothstep(together,7.2,8.1));
    const bite=gestures*MathUtils.smoothstep(together,11.4,12.4)*(1-MathUtils.smoothstep(together,13.45,14.4));
    const lifting=Math.max(sip,bite);
    const voice=Math.abs(Math.sin(clock.current*10+index));
    const gesture=speaking*Math.sin(clock.current*2.7+index);
    right.rotation.x=.53+.11*gesture+lifting*.89;
    right.rotation.z=.115-lifting*.11;
    arm.rotation.x=.69+.10*gesture+lifting*.39;
    left.rotation.x=.52+.095*gesture;
    mouth.scale.y=.005*(1+2.25*speaking*voice);
    head.rotation.x=gestures*.048*Math.sin(clock.current*2+index)+.12*bite-.11*sip;
    let turns=gestures*.11*Math.sin(clock.current*.8+index);
    if (speakingToPlayer) {
      const {x,z}=explorer.current.outdoor;
      const bearing=Math.atan2(person.at[0]-x,person.at[1]-z)-person.yaw;
      turns=MathUtils.clamp(Math.atan2(Math.sin(bearing),Math.cos(bearing)),-.88,.88);
    }
    head.rotation.y=MathUtils.damp(head.rotation.y,turns,9,dt);
    cup.visible=sip>.27;
    cup.rotation.x=-(right.rotation.x+arm.rotation.x)+sip*.28;
    fork.visible=bite>.30;
    if (tableCup) tableCup.visible=!cup.visible;
  });

  return <StreetPerson person={person} personRef={model} seated size={guestSize}
    position={[person.at[0],STREET+.010,person.at[1]]} yaw={person.yaw}
    rightHand={<>
      <group name="Cup in hand" visible={false} scale={1/guestSize}><Mug at={[0,0,0]} color={cupColor}/></group>
      <group name="Fork in hand" visible={false} rotation-x={-.6}>
        <Block at={[0,0,-.067]} size={[.016,.015,.13]} color="#d3cbd0" metalness={.65}/>
        <Block at={[0,0,-.136]} size={[.033,.032,.032]} color="#b58052"/>
      </group>
    </>}/>;
}

const server = {
  name:'Intermezzo server', gender:'woman', outfit:'server', coat:'#374c49', skin:'#b68362',
  hair:'#372829', hat:'#ead6b8', pants:'#737d88',
};
const aisleX=.596;
const aisleStart=1.369;
const aisleEnd=1.536;

function CafeServer({ explorer, reducedMotion }) {
  const model=useRef(null);
  const shadow=useRef(null);
  const sole=useRef(new Vector3());
  const motion=useRef({clock:0, z:aisleStart, stride:0, yaw:0});
  useEffect(()=>()=>{explorer.current.cafeServer=null;},[explorer]);
  useFrame((_,delta)=>{
    const state=motion.current,root=model.current;
    if (!state.legs) {
      const outfit=root.getObjectByName('Detailed outfit');
      state.legs=[]; state.arms=[];
      outfit.traverse(part=>{
        if (part.name==='leg') {
          const knee=part.getObjectByName('knee');
          state.legs.push({ hip:part, knee, shoe:knee.getObjectByName('shoe') });
        }
        if (part.name==='sleeve') state.arms.push(part);
      });
      root.visible=true;
    }
    const dt=Math.min(delta,.085);
    const next=state.clock+dt;
    const phase=next%12;
    const towardTerrace=phase<6;
    const progress=MathUtils.smoothstep(phase%6,0,4.3);
    const z=MathUtils.lerp(aisleStart,aisleEnd,towardTerrace ? progress : 1-progress);
    const { outdoor,cityMap }=explorer.current;
    const clearOfPlayer=Math.hypot(outdoor.x-aisleX,outdoor.z-z)>.033;
    const clearPath=cityMap?.map.canCross([aisleX,state.z],[aisleX,z]);
    let travel=0;
    if (!reducedMotion && clearOfPlayer && clearPath) {
      travel=Math.abs(z-state.z);
      state.stride=advanceStride(state.stride,travel,guestSize,dt);
      state.z=z;
      state.clock=next;
    }
    const speed=dt ? travel/dt : 0;
    state.effort=MathUtils.damp(state.effort??0,MathUtils.smoothstep(speed,.003,.04),10,dt);
    const facing=reducedMotion || towardTerrace ? Math.PI : 0;
    const turn=facing-state.yaw;
    state.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*8));
    root.position.set(aisleX,terraceFloor,state.z);
    root.rotation.y=state.yaw;
    let lowestSole=Infinity;
    state.legs.forEach(({hip,knee,shoe},i)=>{
      const cycle=state.stride+i*.5;
      const step=footPose(cycle,state.effort,.02*state.effort);
      hip.position.y=step.height;
      hip.rotation.x=step.hip;
      knee.rotation.x=step.knee;
      shoe.rotation.x=step.boot;
      shoe.updateWorldMatrix(true,false);
      for (const z of [-.0865,.0265]) {
        lowestSole=Math.min(lowestSole,sole.current.set(0,-.0485,z).applyMatrix4(shoe.matrixWorld).y);
      }
      state.arms[i].rotation.x=i ? .56 : armPose(cycle,state.effort).shoulder;
    });
    root.position.y+=terraceFloor-lowestSole;
    shadow.current.position.z=state.z;
    explorer.current.cafeServer=[aisleX,state.z,.014];
  });
  return <group userData={{skipWalkingSolids:true}}>
    <mesh ref={shadow} position={[aisleX,terraceFloor+.0003,aisleStart]} rotation-x={-Math.PI/2}>
      <circleGeometry args={[guestSize*.17,24]}/>
      <meshBasicMaterial color="#30251e" opacity={.22} transparent depthWrite={false}/>
    </mesh>
    <StreetPerson person={server} personRef={model} size={guestSize}
      position={[aisleX,terraceFloor,aisleStart]}
      rightHand={<group position={[-.08,0,-.03]} rotation-x={-.74} scale={1/guestSize}>
        <mesh><cylinderGeometry args={[.012,.012,.0017,16]}/><meshStandardMaterial color="#8b765a"/></mesh>
        <Mug at={[.004,.001,0]} color="#f2dfbe"/>
        <Mug at={[-.004,.001,0]} color="#b9736d"/>
      </group>}/>
  </group>;
}

export default function CafeIntermezzo({ explorer, reducedMotion }) {
  return <group name="Café Intermezzo">
    <Block walkSurface size={[.2,.016,.239]} at={[.514,STREET+.011,1.4455]} color="#9b7765" finish="brick"/>
    <Block walkSurface size={[.015,.009,.239]} at={[.407,STREET+.0075,1.4455]} color="#a78d76" finish="stone"/>
    <object3D name="Walking entrance view" position={[.514,STREET+.056,1.415]}/>
    <CafeFront/>
    <TerraceLights/>
    {cafeTables.map((at,index)=><BistroTable key={at.join(',')} at={at} index={index}/>)}
    <group name="Seated café guests" userData={{skipWalkingSolids:true}}>
      {cafeGuests.map((person,index)=><SeatedGuest key={person.name} person={person} index={index}
        explorer={explorer} reducedMotion={reducedMotion}/>)}
    </group>
    <CafeServer explorer={explorer} reducedMotion={reducedMotion}/>
  </group>;
}
