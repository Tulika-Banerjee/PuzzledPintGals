import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useGLTF } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils } from 'three';
import { finishMaterial } from './SurfaceFinish';

const modelUrl = import.meta.env.BASE_URL + 'models/atlanta/tech-tower.glb';
const finishes = {
  'Tower brick':'brick',
  'Tower mortar':'stone',
  'Tower limestone':'stone',
  'Tower foundation':'stone',
  'Tower snow':'snow',
};
const angles = { N:0, E:-Math.PI/2, S:Math.PI, W:Math.PI/2 };

export default function TechTowerAsset({ daylight=.25, face, investigating=false, restored=false, reducedMotion=false, onReady }) {
  const { scene }=useGLTF(modelUrl);
  const { gl, invalidate }=useThree();
  const pivot=useRef(null);
  const progress=useRef(0);
  const asset=useMemo(()=>{
    const model=scene.clone(true);
    const materials=new Map();
    const lights=[];
    const signs=[];
    model.traverse(node=>{
      if (!node.isMesh) return;
      const source=node.material;
      if (!materials.has(source)) {
        const material=source.clone();
        const finish=finishMaterial(finishes[source.name]);
        if (finish) Object.assign(material,finish);
        if (material.emissive.getHex()!==0) lights.push([material,material.emissiveIntensity]);
        materials.set(source,material);
      }
      node.material=materials.get(source);
      if (node.name.startsWith('Letter_T_') || node.name==='TECH_signs') signs.push(node);
      node.castShadow=true;
      node.receiveShadow=true;
    });
    const letter=model.getObjectByName('Letter_T_E');
    return {model,materials,lights,signs,letter,letterHeight:letter?.position.y ?? 0};
  },[scene]);

  useLayoutEffect(()=>{
    gl.shadowMap.needsUpdate=true;
    onReady?.(true);
    return ()=>{
      onReady?.(false);
      gl.shadowMap.needsUpdate=true;
    };
  },[gl,onReady]);
  useLayoutEffect(()=>()=>asset.materials.forEach(material=>material.dispose()),[asset]);

  useLayoutEffect(()=>{
    for (const sign of asset.signs) sign.visible=!investigating || restored;
    if (restored) {
      progress.current=reducedMotion ? 1 : 0;
      if (asset.letter) asset.letter.position.y=asset.letterHeight+(1-progress.current)*7;
    }
    invalidate();
  },[asset,investigating,restored,reducedMotion,invalidate]);

  useFrame((_,delta)=>{
    if (face) {
      const rotation=pivot.current.rotation;
      const offset=Math.atan2(Math.sin(angles[face]-rotation.y),Math.cos(angles[face]-rotation.y));
      rotation.y+=reducedMotion ? offset : offset*(1-Math.exp(-delta*12));
    }
    if (restored && asset.letter) {
      progress.current=reducedMotion ? 1 : Math.min(1,progress.current+delta/.65);
      asset.letter.position.y=asset.letterHeight+(1-progress.current)**3*7;
    }
    for (const [material,intensity] of asset.lights) {
      const light=investigating && material.name==='Tower sign' ? 0
        : restored && material.name==='Tower sign' ? MathUtils.lerp(.14,1.1,progress.current)
        : .12+(1-daylight)*.88;
      material.emissiveIntensity=intensity*light;
    }
  });

  return <group ref={pivot} userData={{skipWalkingSolids:true}}>
    <primitive object={asset.model} scale={.01}/>
  </group>;
}
