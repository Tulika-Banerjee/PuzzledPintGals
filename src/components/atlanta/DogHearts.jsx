import React, { useMemo, useRef } from 'react';
import { Billboard } from '@react-three/drei';
import { useFrame } from '@react-three/fiber';
import { MathUtils, Shape } from 'three';

const hearts=[
  { x:-.246, delay:0, size:.84, color:'#ff769f' },
  { x:.034, delay:.10, size:1, color:'#f5bfd1' },
  { x:.26, delay:.19, size:.72, color:'#ff9883' },
];
const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');

export default function DogHearts({ explorer, name }) {
  const root=useRef(null);
  const marks=useRef([]);
  const heart=useMemo(()=>{
    const shape=new Shape();
    shape.moveTo(0,-.11);
    shape.bezierCurveTo(-.075,-.042,-.14,.010,-.14,.073);
    shape.bezierCurveTo(-.14,.155,-.043,.167,0,.094);
    shape.bezierCurveTo(.043,.167,.14,.155,.14,.073);
    shape.bezierCurveTo(.14,.010,.075,-.042,0,-.11);
    return shape;
  },[]);
  useFrame(()=>{
    const action=explorer?.current.animalAction;
    const now=performance.now();
    const visible=action?.id===name && now<action.until;
    root.current.visible=visible;
    if (!visible) return;
    const reduced=motionPreference.matches;
    const elapsed=(now-action.started)/(action.until-action.started);
    for (const [index,{x,delay,size}] of hearts.entries()) {
      const mark=marks.current[index];
      const life=reduced ? .48 : MathUtils.clamp((elapsed-delay)/(1-delay),0,1);
      const pop=reduced ? 1 : MathUtils.smoothstep(life,0,.22);
      mark.position.set(x*(.67+.57*life),.01+life*.62,0);
      mark.scale.setScalar(Math.max(.01,pop*size));
      mark.rotation.z=x*1.10;
      mark.material.opacity=pop*(1-MathUtils.smoothstep(life,.61,1));
    }
  });
  return <group ref={root} visible={false} name={`${name} pet hearts`}>
    <Billboard position={[0,.60,-.15]}>
      {hearts.map(({x,color},index)=><mesh key={x} ref={mesh=>{marks.current[index]=mesh;}} renderOrder={4}>
        <shapeGeometry args={[heart,14]}/>
        <meshBasicMaterial color={color} transparent opacity={0} depthWrite={false} toneMapped={false}/>
      </mesh>)}
    </Billboard>
  </group>;
}
