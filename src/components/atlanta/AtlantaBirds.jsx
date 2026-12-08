import { playStreetBirdSound } from '../../adventAudio';
import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Vector3 } from 'three';

function Oval({ at, size, color, rotation }) {
  return <mesh position={at} scale={size} rotation={rotation}>
    <sphereGeometry args={[1,10,7]}/><meshStandardMaterial color={color} roughness={.78}/>
  </mesh>;
}

function Pigeon({ bird, colors, scale }) {
  return <group ref={bird} scale={scale} name="Pigeon">
    <Oval at={[0,.39,.05]} size={[.22,.24,.38]} color={colors[0]}/>
    <Oval at={[0,.59,-.22]} size={[.133,.17,.143]} color={colors[1]}/>
    <Oval at={[0,.73,-.31]} size={[.123,.11,.123]} color="#646a72"/>
    <Oval at={[0,.702,-.442]} size={[.043,.027,.069]} color="#b9a98c"/>
    <Oval at={[0,.37,.39]} size={[.135,.042,.225]} color="#535967" rotation={[-.16,0,0]}/>
    {[-1,1].map(side => <group key={side}>
      <Oval at={[side*.101,.747,-.357]} size={[.024,.022,.019]} color="#b57b4c"/>
      <Oval at={[side*.118,.747,-.362]} size={[.011,.012,.012]} color="#292334"/>
      <Oval at={[side*.072,.13,.016]} size={[.031,.133,.031]} color="#b5777a"/>
      <Oval at={[side*.075,.020,-.012]} size={[.055,.025,.074]} color="#a6656a"/>
      <group name="pigeon wing" position={[side*.15,.43,.03]} rotation-z={-side*1.2}>
        <Oval at={[side*.255,0,.099]} size={[.30,.042,.236]} color={colors[0]} rotation={[0,side*.31,0]}/>
        <Oval at={[side*.385,.005,.16]} size={[.19,.025,.145]} color="#535868" rotation={[0,side*.31,0]}/>
      </group>
    </group>)}
  </group>;
}

const flocks = [
  { a:[-.22,-1.88], b:[.17,-1.998], ground:.010 },
  { a:[-.07,1.31], b:[.28,1.64], ground:.009 },
  { a:[1.67,.803], b:[2.05,.88], ground:.010 },
  { a:[.87,1.60], b:[.66,1.76], ground:.016 },
];
const pigeonColors = [['#a2a7b0','#4a6e69'],['#878d9c','#676080'],['#b6b8ba','#6e8780'],['#92919d','#567476']];
const pigeonOffsets = [[0,0],[.030,.013],[-.022,.022],[.015,-.031]];

function PigeonFlock({ flock, explorer, ground }) {
  const models = useRef([]);
  const flight = useRef(pigeonOffsets.map((_,i) => ({ perch:0, time:0, cool:0, yaw:.68+i*1.1 })));
  const clock = useRef(0);
  const nextFlutter = useRef(0);
  useFrame((_, delta) => {
    const dt=Math.min(delta,.075);
    clock.current+=dt;
    const { x,z }=explorer.current.outdoor;
    for (const [i,model] of models.current.entries()) {
      const data=flight.current[i];
      const [ox,oz]=pigeonOffsets[i];
      const from=data.perch ? flock.b : flock.a;
      const to=data.perch ? flock.a : flock.b;
      const atX=from[0]+ox, atZ=from[1]+oz;
      data.cool=Math.max(0,data.cool-dt);
      if (!data.time && !data.cool && Math.hypot(atX-x,atZ-z)<.108-i*.009 &&
        Math.hypot(to[0]-x,to[1]-z)>.18) {
        data.time=dt+.001;
        if (clock.current>=nextFlutter.current) {
          playStreetBirdSound('pigeon');
          nextFlutter.current=clock.current+1.05;
        }
      }
      const airborne=data.time>0;
      if (airborne) data.time+=dt;
      const duration=1.12+i*.12;
      const t=Math.min(1,data.time/duration);
      const across=MathUtils.smootherstep(t,0,1);
      const rise=airborne ? Math.sin(Math.PI*t)**1.18*(.14+i*.026) : 0;
      const wander=airborne ? 0 : Math.sin(clock.current*1.17+i*2)*.006;
      model.position.set(atX+(to[0]-from[0])*across+wander,ground+flock.ground+rise,atZ+(to[1]-from[1])*across);
      const heading=airborne ? Math.atan2(from[0]-to[0],from[1]-to[1]) : data.yaw+.12*Math.sin(clock.current+i);
      const diff=heading-model.rotation.y;
      model.rotation.y+=Math.atan2(Math.sin(diff),Math.cos(diff))*(1-Math.exp(-dt*12));
      model.rotation.x=airborne ? Math.sin(t*Math.PI*2)*.24 : Math.sin(clock.current*5+i)*.04;
      for (const [side,wing] of data.wings.entries()) {
        wing.rotation.z=(side ? -1 : 1)*(airborne ? .86*Math.sin(data.time*46+i*.8) : 1.20);
      }
      if (t===1) { data.perch=1-data.perch; data.time=0; data.cool=.7+i*.08; }
    }
  });
  return <group name="Street pigeons">
    {pigeonOffsets.map((_,i) => <Pigeon key={i} scale={.014+i*.00035} colors={pigeonColors[i]} bird={model=>{
        models.current[i]=model;
        if (model) {
          const state=flight.current[i];
          state.wings=[];
          model.traverse(part=>{ if (part.name === 'pigeon wing') state.wings.push(part); });
        }
      }}/>)}
  </group>;
}

export function StreetPigeons({ explorer, ground }) {
  return flocks.map((flock,i)=><PigeonFlock key={i} flock={flock} explorer={explorer} ground={ground}/>);
}

const goosePhases=[0,-.66,-1.32];
function Goose({ at, model }) {
  return <group position={at} ref={model} name="Canada goose">
    <group scale={.023} name="Goose body">
      <Oval at={[0,.118,.06]} size={[.222,.145,.381]} color="#8c7966"/>
      <Oval at={[0,.123,-.183]} size={[.185,.125,.196]} color="#c5b29e"/>
      <Oval at={[0,.329,-.239]} size={[.063,.235,.062]} color="#303432" rotation={[-.18,0,0]}/>
      <Oval at={[0,.55,-.282]} size={[.089,.076,.101]} color="#2a2d2c"/>
      <Oval at={[0,.534,-.387]} size={[.044,.023,.066]} color="#353734"/>
      {[-1,1].map(side=><group key={side}>
        <Oval at={[side*.074,.522,-.284]} size={[.013,.042,.062]} color="#e5decf"/>
        <Oval at={[side*.071,.569,-.326]} size={[.017,.014,.014]} color="#17191a"/>
        <Oval at={[side*.132,.202,.097]} size={[.097,.060,.267]} color="#686052" rotation={[0,-side*.10,0]}/>
      </group>)}
    </group>
    <mesh position={[0,.001,.011]} rotation={[-Math.PI/2,0,0]} scale={[.65,.47,1]}>
      <ringGeometry args={[.018,.019,24,1,0,Math.PI*.93]}/>
      <meshBasicMaterial color="#d0e4e0" transparent opacity={.38} depthWrite={false}/>
    </mesh>
  </group>;
}

export function LakeGeese({ explorer }) {
  const lake=useRef(null);
  const grains=useRef(null);
  const feeding=useRef({ at:new Vector3(), amount:0, target:new Vector3() });
  const birds=useRef([]);
  const time=useRef(0);
  useFrame((_,delta)=>{
    const dt=Math.min(delta,.075);
    time.current+=dt;
    const state=feeding.current;
    const action=explorer?.current.animalAction;
    if (action?.id==='geese' && state.action!==action) {
      state.action=action;
      playStreetBirdSound('goose');
      const [x,z]=action.shore;
      lake.current.worldToLocal(state.at.set(x,0,z));
      state.at.x=MathUtils.lerp(state.at.x,-.015,.30);
      state.at.z=MathUtils.lerp(state.at.z,.010,.30);
      state.at.y=.029;
      grains.current.position.copy(state.at);
    }
    const eating=state.action && performance.now()<state.action.until;
    state.amount=MathUtils.damp(state.amount,eating?1:0,2.7,dt);
    grains.current.visible=Boolean(eating);
    for(const [i,bird] of birds.current.entries()){
      const angle=time.current*.34+goosePhases[i];
      state.target.set(-.015+Math.sin(angle)*.077,.027+Math.sin(angle*6+i)*.0012,.010+Math.cos(angle)*.066);
      const turn=Math.atan2(-.077*Math.cos(angle),.066*Math.sin(angle));
      bird.position.copy(state.target.lerp(state.at,state.amount*.90));
      bird.position.x+=(i-1)*.023*state.amount;
      const heading=Math.atan2(bird.position.x-state.at.x,bird.position.z-state.at.z);
      bird.rotation.y=turn+Math.atan2(Math.sin(heading-turn),Math.cos(heading-turn))*state.amount;
      bird.children[0].rotation.x=-state.amount*(.25+.25*Math.sin(time.current*6+i));
    }
  });
  return <group ref={lake} name="Geese on Lake Clara Meer">
    <group ref={grains} visible={false} name="Goose feed">
      {[-1,0,1].map(i => <mesh key={i} position={[i*.007,0,i*i*.009]}>
        <sphereGeometry args={[.0024,5,4]}/><meshStandardMaterial color="#d9ae62"/>
      </mesh>)}
    </group>
    {goosePhases.map((phase,i)=><Goose key={phase} at={[-.015+Math.sin(phase)*.077,.027,.010+Math.cos(phase)*.066]}
      model={model=>{birds.current[i]=model;}}/>)}
  </group>;
}
