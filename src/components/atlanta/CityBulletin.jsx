import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { bulletinEdition } from './cityBulletinData';
import { createBroadcastCanvas, drawNewsBroadcast } from './newsBroadcast';
import { Block, STREET } from './AtlantaSkyline';

export default function CityBulletin({ board, status, reducedMotion }) {
  const edition = useMemo(()=>bulletinEdition(board),[board]);
  const screen=useMemo(()=>{
    const ctx=createBroadcastCanvas();
    const texture=new CanvasTexture(ctx.canvas);
    texture.colorSpace=SRGBColorSpace; texture.anisotropy=8;
    return {ctx,texture};
  },[]);
  const panel=useRef({ cycle:0, last:-1 });
  useEffect(()=>()=>screen.texture.dispose(),[screen]);
  useEffect(()=>{panel.current.last=-1;},[edition,status,reducedMotion]);
  useFrame((_,dt)=>{
    const state=panel.current;
    state.cycle+=dt;
    const tick=reducedMotion ? 0 : Math.floor(state.cycle*10);
    if (state.last===tick) return;
    state.last=tick;
    drawNewsBroadcast(screen.ctx,{edition,status,board,time:reducedMotion?0:state.cycle,moving:!reducedMotion});
    screen.texture.needsUpdate=true;
  });
  return <group name="CNN Pint Games billboard" position={[.222,STREET,1.248]} rotation-y={-.18}>
    <Block walkSurface at={[0,.008,0]} size={[.317,.016,.049]} color="#6d6b65" finish="stone"/>
    {[-.116,.116].map(x=><Block key={x} at={[x,.06825,0]} size={[.013,.1045,.019]} color="#48515e" finish="metal"/>)}
    <Block at={[0,.220,0]} size={[.370,.199,.020]} color="#384455" metalness={.76}/>
    <Block at={[0,.321,0]} size={[.376,.008,.024]} color="#e1e6e3" snow/>
    {[-1,1].map(side=><mesh key={side} name="CNN broadcast screen"
      position={[0,.220,side*.014]} rotation-y={side<0 ? Math.PI : 0}>
      <planeGeometry args={[.354,.177]}/><meshBasicMaterial map={screen.texture} toneMapped={false}/>
    </mesh>)}
  </group>;
}
