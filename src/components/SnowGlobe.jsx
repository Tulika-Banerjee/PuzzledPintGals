import React, { useEffect, useRef } from 'react';
import { Canvas } from '@react-three/fiber';
import * as THREE from 'three';
import AtlantaWorld from './atlanta/AtlantaWorld';
import HighMuseum from './atlanta/HighMuseum';
import StadiumInterior from './atlanta/StadiumInterior';
import { stopTrail } from './atlanta/streetPlan';
import { playAdventSound } from '../adventAudio';

const clamp = THREE.MathUtils.clamp;
const walkKeys = { w:'forward', ArrowUp:'forward', s:'backward', ArrowDown:'backward', a:'left', d:'right', ArrowLeft:'lookLeft', ArrowRight:'lookRight', Shift:'boost' };
const overviewKeys = { ArrowLeft:[-.14,0], ArrowRight:[.14,0], ArrowUp:[0,-.055], ArrowDown:[0,.055] };
const overviewPitch = pitch=>clamp(pitch,.08,.60);

export default function SnowGlobe({phase, daylight, reducedMotion, onReady, onArrive, explorer, destination, walkDay, onWalkStatus, galleries, onNearby, onMuseumRoom, onMuseumExit, aerial, onAerial, friend, board, bulletinStatus}) {
  const input=useRef({yaw:-.60,pitch:.10,parallaxX:0,parallaxY:0,shakeUntil:0,drag:null,lastTap:null});
  const requestFrame=useRef(()=>{});
  const element=useRef(null);
  const interactive=phase==='globe';
  const roaming=phase==='walk'||phase==='museum'||phase==='stadium';
  const overview=phase==='walk' && aerial;
  const sceneReady=()=>onReady(true);

  useEffect(()=>{
    if(!roaming)return;
    const held=new Map();
    const keys=explorer.current.keys;
    function press(event){
      if(event.altKey||event.ctrlKey||event.metaKey||event.target.closest?.('dialog, input, select, textarea, [contenteditable], [role=combobox]'))return;
      const rotation=overview && overviewKeys[event.key];
      if (rotation) {
        event.preventDefault();
        const view=explorer.current.aerialView;
        view.yaw+=rotation[0];
        view.pitch=overviewPitch(view.pitch+rotation[1]);
        return;
      }
      const intent=walkKeys[event.key]??walkKeys[event.key.toLowerCase()];
      if(!intent)return;
      event.preventDefault();
      held.set(event.code,intent);
      if (intent==='lookLeft'||intent==='lookRight') explorer.current.freeLook=true;
      else if(intent!=='boost') explorer.current.follow=false;
      keys.add(intent);
    }
    function release(event){
      const intent=held.get(event.code);
      held.delete(event.code);
      if(intent&&![...held.values()].includes(intent))keys.delete(intent);
    }
    function reset(){keys.clear();held.clear();}
    window.addEventListener('keydown',press);
    window.addEventListener('keyup',release);
    window.addEventListener('blur',reset);
    return ()=>{
      reset();input.current.drag=null;input.current.lastTap=null;
      window.removeEventListener('keydown',press);
      window.removeEventListener('keyup',release);
      window.removeEventListener('blur',reset);
    };
  },[roaming,phase,explorer,overview]);

  useEffect(()=>{
    const view = element.current;
    if (phase !== 'walk') return;
    function zoom(event) {
      if (event.ctrlKey || Math.abs(event.deltaY) < Math.abs(event.deltaX) || event.deltaY === 0) return;
      event.preventDefault();
      onAerial(event.deltaY > 0);
    }
    view.addEventListener('wheel',zoom,{passive:false});
    return ()=>view.removeEventListener('wheel',zoom);
  },[phase,onAerial]);

  function startDrag(event){
    if(event.button!==0||input.current.drag)return;
    const {yaw,pitch}=roaming?explorer.current[overview?'aerialView':phase==='walk'?'outdoor':'indoor']:input.current;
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
        if (overview) {
          const view=explorer.current.aerialView;
          view.yaw=drag.yaw-dx*.006;
          view.pitch=overviewPitch(drag.pitch+dy*.003);
        }else if(roaming){
          explorer.current.freeLook=true;
          const walk=explorer.current[phase==='walk'?'outdoor':'indoor'];
          walk.yaw=drag.yaw+dx*.004;
          walk.pitch=clamp(drag.pitch-dy*.003,-.65,.82);
        }else{
          state.yaw=drag.yaw-dx*.0075;
          state.pitch=clamp(drag.pitch+dy*.0026,.006,.51);
        }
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
    if (event.type!=='pointerup' || drag.travel>5) {
      input.current.lastTap=null;
      return;
    }
    if (interactive) shake();
    if (phase!=='walk') return;
    const now=performance.now();
    const last=input.current.lastTap;
    if (last && now-last.time<350 && Math.hypot(event.clientX-last.x,event.clientY-last.y)<25) {
      stopTrail(explorer.current);
      input.current.lastTap=null;
    } else input.current.lastTap={time:now,x:event.clientX,y:event.clientY};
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
    <div className={`atlanta-canvas ${interactive||roaming?'is-interactive':''}`}
      ref={element}
      role={interactive||roaming?'region':undefined}
      aria-label={overview?'Bird’s-eye view of Atlanta. Drag or use the arrow keys to rotate and tilt.':roaming?(phase==='walk'?'Walking view of Atlanta':phase==='museum'?'Walking view of the High Museum':'Walking view of Mercedes-Benz Stadium'):
        interactive?'Atlanta snow globe. Drag or use the arrow keys to rotate. Tap or press Space to shake.':undefined}
      aria-hidden={interactive||roaming?undefined:true}
      tabIndex={interactive||roaming?0:undefined}
      onPointerDown={interactive||roaming?startDrag:undefined}
      onPointerMove={interactive||roaming?move:undefined}
      onPointerUp={interactive||roaming?finishDrag:undefined}
      onPointerCancel={interactive||roaming?finishDrag:undefined}
      onLostPointerCapture={interactive||roaming?finishDrag:undefined}
      onPointerLeave={()=>{
        input.current.parallaxX=0;
        input.current.parallaxY=0;
      }}
      onKeyDown={interactive?onKeyDown:undefined}>
      <Canvas dpr={[1,1.35]} frameloop={reducedMotion&&!roaming?'demand':'always'} shadows
        camera={{position:[-5.3,1.7,12.4],fov:35,near:.025,far:110}}
        gl={{antialias:true,alpha:false,powerPreference:'high-performance'}}
        onCreated={({gl,invalidate})=>{
          gl.transmissionResolutionScale=.84;
          requestFrame.current=invalidate;
        }}>
        {phase==='museum' ? <HighMuseum explorer={explorer} galleries={galleries} onNearby={onNearby} onRoom={onMuseumRoom}
          onReady={sceneReady} onExit={onMuseumExit} friend={friend}/>
          : phase==='stadium' ? <StadiumInterior explorer={explorer} onReady={sceneReady} friend={friend}/>
          : <AtlantaWorld phase={phase} daylight={daylight} reducedMotion={reducedMotion} input={input}
            explorer={explorer} destination={destination} day={walkDay} onWalkStatus={onWalkStatus} board={board} bulletinStatus={bulletinStatus}
            aerial={aerial} friend={friend}
            onReady={sceneReady} onArrive={onArrive}/>}
      </Canvas>
    </div>
  );
}
