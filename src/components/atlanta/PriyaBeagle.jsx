import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { StreetDog } from './StreetPeople';

export default function PriyaBeagle({ explorer, npc, walker, ground, groundAt, height, canSee }) {
  const model = useRef(null);
  const leash = useRef(null);
  const pose = useRef({ initialized:false, stride:0 });
  useEffect(()=>()=>{ if (explorer) explorer.current[npc ? "nearbyRivalDog" : "companionDog"]=null; },[explorer,npc]);
  useFrame((_,delta)=>{
    const dog=model.current;
    if (!dog || !leash.current) return;
    const state=pose.current;
    const dt=Math.min(delta,.075);
    const {x,z,yaw} = walker;
    const sin=Math.sin(yaw), cos=Math.cos(yaw);
    const leftSide=height*.56, behind=height*.59;
    const preferred=[
      [x-cos*leftSide-sin*behind,z-sin*leftSide+cos*behind],
      [x+cos*leftSide-sin*behind,z+sin*leftSide+cos*behind],
      [x-sin*height*.48,z+cos*height*.48],
    ];
    const [targetX,targetZ]=preferred.find(([px,pz])=>canSee(px,pz)) ?? [x,z];
    const distant=Math.hypot(dog.position.x-targetX,dog.position.z-targetZ)>height*2.6;
    const nextX=state.initialized && !distant ? MathUtils.damp(dog.position.x,targetX,12,dt) : targetX;
    const nextZ=state.initialized && !distant ? MathUtils.damp(dog.position.z,targetZ,12,dt) : targetZ;
    const safe=canSee(nextX,nextZ);
    const px=safe ? nextX : targetX, pz=safe ? nextZ : targetZ;
    const step=Math.hypot(px-dog.position.x,pz-dog.position.z);
    const moved=state.initialized && step>height*.001 && !distant;
    state.initialized=true;
    if (!state.legs) {
      state.legs=[];
      dog.traverse(part=>{if(part.name==='dog leg') state.legs.push(part);});
      state.tail=dog.getObjectByName('tail');
      dog.visible=true;
    }
    if (moved) state.stride+=step/height*16;
    const wave=moved ? Math.sin(state.stride) : 0;
    const player=explorer?.current.outdoor ?? walker;
    const label='Ollie';
    const petting = explorer?.current.animalAction?.id === label && performance.now() < explorer.current.animalAction.until;
    if (explorer) {
      const {map}=explorer.current.cityMap ?? {};
      const close=Math.hypot(px-player.x,pz-player.z)<height*1.25;
      explorer.current[npc ? 'nearbyRivalDog' : 'companionDog']=close &&
        map?.canCross([player.x,player.z],[px,pz]) ? label : null;
    }
    const turn=petting ? Math.atan2(px-player.x,pz-player.z) : moved ? Math.atan2(dog.position.x-px,dog.position.z-pz) : -yaw;
    const angle=turn-dog.rotation.y;
    dog.rotation.y+=Math.atan2(Math.sin(angle),Math.cos(angle))*(1-Math.exp(-dt*11));
    const floor=groundAt ? groundAt(px,pz) : ground;
    dog.position.set(px,floor+height*.017*Math.abs(wave),pz);
    state.tail.rotation.y=petting ? Math.sin(performance.now()*.025)*.61 : Math.sin(state.stride+(moved ? 0 : .45))*.30;
    for(const [i,leg] of state.legs.entries()) leg.rotation.x=wave*(i===0||i===3 ? .38 : -.38);
    leash.current.setXYZ(0,x-cos*height*.126, (groundAt ? groundAt(x,z) : ground)+height*.45,z-sin*height*.126);
    leash.current.setXYZ(1,px-Math.sin(dog.rotation.y)*height*.105,dog.position.y+height*.177,pz-Math.cos(dog.rotation.y)*height*.105);
    leash.current.needsUpdate=true;
  });
  return <group name="Priya’s trail companion">
    <StreetDog explorer={explorer} config={{ name:'Ollie', fur:'#bd8b61', chest:'#efe2cd', ear:'#875943',
      saddle:'#333036', leash:'#a66e77', size:height*.54 }} dogRef={model} leashRef={leash}/>
  </group>;
}
