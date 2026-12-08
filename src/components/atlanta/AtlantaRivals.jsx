import React, { useEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { DetectiveArm, DetectiveLeg, DetectiveTorso } from './DetectiveOutfit';
import { detectiveAppearance } from './detectiveAppearance';
import PriyaBeagle from './PriyaBeagle';
import { advanceStride, armPose, footPose, streetCharacterHeight } from './walkingMotion';

const rivals = [
  { slug:'shreya', route:[[.045,-1.888],[.17,-1.888]], lines:[
    'Careful. I’m saving my best solve for the final stretch.',
    'Go ahead, take the scenic route. I’ll be at the top of the Pint Board.',
    'You call it a detour. I call it scouting the competition.',
    'I climb for fun. Moving up the standings should feel familiar.',
    'If this comes down to a tiebreak, I’m bringing climbing chalk.',
  ] },
  { slug:'priya', route:[[.530,.813],[.755,.817]], lines:[
    'Ollie thinks I’m going to win. We take predictions very seriously.',
    'You can pet Ollie. You still have to earn your points.',
    'Ollie has a flawless record of picking winners. Please ignore the squirrel incident.',
    'I see you’re catching up. Ollie, deploy the puppy eyes.',
    'Ollie and I go over the standings on our walks. Mostly I talk and he sniffs.',
  ] },
  { slug:'ramyani', route:[[-1.28,1.056],[-1.102,1.056]], lines:[
    'Stocking up on coffee. You should be concerned.',
    'I came for groceries and left with a game plan. Watch out.',
    'One espresso for me, one decaf for the competition.',
    'If you hear me ordering a double, check the scoreboard.',
    'I’d show you my notes, but they’re mostly coffee orders and threats.',
  ] },
  { slug:'upasana', route:[[.387,1.38],[.388,1.52]], lines:[
    'I’ve ordered dessert and a comeback. One of them is coming out hot.',
    'I’ll race you to the next solve. After I finish this slice.',
    'I’m making a victory cake. Please don’t make me change the icing.',
    'The recipe says a pinch of salt. It’s for whoever comes second.',
    'I baked extra cookies in case I have to apologize for winning.',
  ] },
  { slug:'savani', route:[[-.923,1.533],[-.81,1.592]], lines:[
    'I came to see the sharks. Turns out I’m the one circling the leaderboard.',
    'The aquarium has a giant brain coral. I’m taking it as a sign.',
    'I’m here for the fish. Studying how schools coordinate is purely incidental.',
    'The jellyfish have survived without brains for millions of years. I’d still bet on mine.',
    'I told the penguins my strategy. So far, nobody has talked.',
  ] },
];

function Rival({ rival, index, survey, explorer }) {
  const body=useRef(null);
  const rig=useRef([-1,1].map(side=>({
    side, arm:null, leg:null, elbow:{current:null}, knee:{current:null}, boot:{current:null},
  })));
  const motion=useRef({ elapsed:index*.63, stride:0, yaw:0, x:0, z:0 });
  const appearance=detectiveAppearance(rival.slug);
  const key=`rival-${rival.slug}`;
  useEffect(()=>()=>{ delete explorer.current.rivals?.[key]; },[explorer,key]);
  useFrame((_,delta)=>{
    if (!survey.current) return;
    const { map, groundAt }=survey.current;
    const state=motion.current;
    if (!state.legs) {
      const [a,b]=rival.route.map(([x,z])=>map.snap(x,z));
      const path=map.canCross(a,b) ? [a,b] : map.pedestrianRoute(a,b);
      state.legs=path.slice(1).map((end,i)=>({start:path[i],end,length:Math.hypot(end[0]-path[i][0],end[1]-path[i][1])}))
        .filter(leg=>leg.length>.001);
      state.length=state.legs.reduce((sum,leg)=>sum+leg.length,0);
      [state.x,state.z]=a;
    }
    const dt=Math.min(delta,.085);
    const speaking=explorer.current.talkingTo===key;
    const { x,z }=explorer.current.outdoor;
    const oldX=state.x, oldZ=state.z;
    const duration=state.length/.052;
    if (duration && !speaking) {
      const next=state.elapsed+dt;
      const cycle=next/(duration+1.1);
      const reverse=Math.floor(cycle)%2===1;
      const fraction=Math.min(1,(cycle%1)*(duration+1.1)/duration);
      let remaining=(reverse ? 1-fraction : fraction)*state.length;
      for (const leg of state.legs) {
        if (remaining<=leg.length+1e-8) {
          const progress=Math.min(1,remaining/leg.length);
          const nx=MathUtils.lerp(leg.start[0],leg.end[0],progress), nz=MathUtils.lerp(leg.start[1],leg.end[1],progress);
          if (Math.hypot(nx-x,nz-z)>.037 || Math.hypot(nx-x,nz-z)>=Math.hypot(state.x-x,state.z-z)) {
            state.x=nx; state.z=nz; state.elapsed=next;
          }
          break;
        }
        remaining-=leg.length;
      }
    }
    const distance=Math.hypot(state.x-oldX,state.z-oldZ);
    if (distance>.0001) state.stride=advanceStride(state.stride,distance,streetCharacterHeight,dt,0);
    const moving=distance>.0001 && distance<.025;
    const heading=speaking ? Math.atan2(x-state.x,state.z-z) :
      moving ? Math.atan2(state.x-oldX,oldZ-state.z) : state.yaw;
    const turn=heading-state.yaw;
    state.yaw+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*9));
    state.effort=MathUtils.damp(state.effort??0,Number(moving),12,dt);
    body.current.visible=true;
    body.current.position.set(state.x,groundAt(state.x,state.z),state.z);
    body.current.rotation.y=-state.yaw;
    for (let i=0;i<2;i++) {
      const phase=state.stride+i*.5;
      const foot=footPose(phase,state.effort,0,0);
      const arm=armPose(phase,state.effort,0);
      const parts=rig.current[i];
      parts.leg.position.y=foot.height;
      parts.leg.rotation.x=foot.hip;
      parts.knee.current.rotation.x=foot.knee;
      parts.boot.current.rotation.x=foot.boot;
      parts.arm.rotation.x=arm.shoulder;
      parts.elbow.current.rotation.x=arm.elbow;
    }
    explorer.current.rivals ??= {};
    explorer.current.rivals[key]={ name:appearance.name,index:key,lines:rival.lines,x:state.x,z:state.z };
  });
  const groundAt=(x,z)=>survey.current?.groundAt(x,z) ?? 0;
  const canSee=(x,z)=>Boolean(survey.current?.map.canCross([motion.current.x,motion.current.z],[x,z]));
  return <>
    <group ref={body} name={appearance.name+' rival'} scale={streetCharacterHeight} visible={false}>
      <DetectiveTorso appearance={appearance}/>
      {rig.current.map(parts=><group key={parts.side}>
        <group position={[parts.side*.119,.661,0]} ref={part=>{parts.arm=part;}}>
          <DetectiveArm side={parts.side} appearance={appearance} elbow={parts.elbow}/>
        </group>
        <group position={[parts.side*.058,.40,0]} ref={part=>{parts.leg=part;}}>
          <DetectiveLeg appearance={appearance} knee={parts.knee} boot={parts.boot}/>
        </group>
      </group>)}
    </group>
    {rival.slug==='priya' && <PriyaBeagle explorer={explorer} npc walker={motion.current} groundAt={groundAt}
      height={streetCharacterHeight} canSee={canSee}/>}
  </>;
}

export default function AtlantaRivals({ friend, survey, explorer }) {
  return rivals.map((rival,index)=>rival.slug!==friend && <Rival key={rival.slug} {...{rival,index,survey,explorer}}/>);
}
