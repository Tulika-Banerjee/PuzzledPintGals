import React, { useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import AtlantaWorld from './atlanta/AtlantaWorld';
import { playAdventSound } from '../adventAudio';

const clamp = THREE.MathUtils.clamp;

export default function SnowGlobe({phase, daylight, reducedMotion, onReady, onArrive}) {
  const input=useRef({yaw:-.60,pitch:.10,parallaxX:0,parallaxY:0,shakeUntil:0,drag:null});
  const requestFrame=useRef(()=>{});
  const interactive=phase==='globe';
  const sceneReady=()=>onReady(true);

  function startDrag(event){
    if(event.button!==0||input.current.drag)return;
    const {yaw,pitch}=input.current;
    input.current.drag={pointer:event.pointerId,x:event.clientX,y:event.clientY,yaw,pitch,travel:0};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function move(event){
    const state=input.current;
    const drag=state.drag;
    if(drag?.pointer===event.pointerId){
      const dx=event.clientX-drag.x;
      const dy=event.clientY-drag.y;
      drag.travel=Math.max(drag.travel,Math.hypot(dx,dy));
      if(drag.travel>5){
        state.yaw=drag.yaw-dx*.0075;
        state.pitch=clamp(drag.pitch+dy*.0026,.006,.51);
      }
    }else if(event.pointerType==='mouse'){
      const box=event.currentTarget.getBoundingClientRect();
      state.parallaxX=(event.clientX-box.left)/box.width-.5;
      state.parallaxY=(event.clientY-box.top)/box.height-.5;
    }
    requestFrame.current();
  }

  function shake(){
    playAdventSound('shake');
    if(!reducedMotion)input.current.shakeUntil=performance.now()+1350;
  }

  function finishDrag(event){
    const drag=input.current.drag;
    if(drag?.pointer!==event.pointerId)return;
    input.current.drag=null;
    if(event.type==='pointerup'&&drag.travel<=5)shake();
  }

  function onKeyDown(event){
    const directions={ArrowLeft:[-.13,0],ArrowRight:[.13,0],ArrowUp:[0,.045],ArrowDown:[0,-.045]};
    const direction=directions[event.key];
    if(direction){
      event.preventDefault();
      const state=input.current;
      state.yaw+=direction[0];
      state.pitch=clamp(state.pitch+direction[1],.006,.51);
      requestFrame.current();
    }else if(event.key==='Enter'||event.key===' '){
      event.preventDefault();
      shake();
    }
  }

  return (
    <div className={`atlanta-canvas ${interactive?'is-interactive':''}`}
      role={interactive?'region':undefined}
      aria-label={interactive?'Atlanta snow globe. Drag or use the arrow keys to rotate. Tap or press Space to shake.':undefined}
      aria-hidden={interactive?undefined:true}
      tabIndex={interactive?0:undefined}
      onPointerDown={interactive?startDrag:undefined}
      onPointerMove={interactive?move:undefined}
      onPointerUp={interactive?finishDrag:undefined}
      onPointerCancel={interactive?finishDrag:undefined}
      onLostPointerCapture={interactive?finishDrag:undefined}
      onPointerLeave={()=>{
        input.current.parallaxX=0;
        input.current.parallaxY=0;
      }}
      onKeyDown={interactive?onKeyDown:undefined}>
      <Canvas dpr={[1,1.35]} frameloop={reducedMotion?'demand':'always'} shadows
        camera={{position:[-5.3,1.7,12.4],fov:35,near:.025,far:110}}
        gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}
        onCreated={({gl,invalidate})=>{
          gl.transmissionResolutionScale=.84;
          requestFrame.current=invalidate;
        }}>
        <AtlantaWorld phase={phase} daylight={daylight} reducedMotion={reducedMotion} input={input}
          onReady={sceneReady} onArrive={onArrive}/>
      </Canvas>
    </div>
  );
}
