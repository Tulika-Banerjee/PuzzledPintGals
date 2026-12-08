import React, { useEffect, useRef } from 'react';
import { Footprints } from 'lucide-react';
import { stopTrail } from './streetPlan';

export default function WalkThumbstick({ explorer, outside }) {
  const control=useRef(null);
  const gesture=useRef(null);

  function release(event) {
    if (event && event.pointerId!==gesture.current?.id) return;
    if (gesture.current) gesture.current.walker.touch=null;
    gesture.current=null;
    control.current?.style.setProperty('--stick-x','0px');
    control.current?.style.setProperty('--stick-y','0px');
  }

  useEffect(()=>{
    const reset=()=>release();
    window.addEventListener('blur',reset);
    document.addEventListener('visibilitychange',reset);
    return ()=>{
      reset();
      window.removeEventListener('blur',reset);
      document.removeEventListener('visibilitychange',reset);
    };
  },[outside]);

  function move(event) {
    const active=gesture.current;
    if (event.pointerId!==active?.id) return;
    const dx=event.clientX-active.x, dy=event.clientY-active.y;
    const length=Math.hypot(dx,dy);
    const travel=Math.min(length,active.radius);
    const scale=length ? travel/length : 0;
    const power=Math.max(0,(travel-4)/(active.radius-4));
    active.walker.touch=length ? [dx/length*power,-dy/length*power] : null;
    const { style }=event.currentTarget;
    style.setProperty('--stick-x',`${dx*scale}px`);
    style.setProperty('--stick-y',`${dy*scale}px`);
  }

  function grab(event) {
    if (event.button!==0 || gesture.current) return;
    event.preventDefault();
    const state=explorer.current;
    const walker=outside ? state.outdoor : state.indoor;
    if (!walker) return;
    stopTrail(state);
    const control=event.currentTarget;
    const { left,top,width,height }=control.getBoundingClientRect();
    gesture.current={ id:event.pointerId, x:left+width/2, y:top+height/2, radius:width*.32, walker };
    control.setPointerCapture(event.pointerId);
    move(event);
  }

  return <div className="walk-thumbstick" ref={control} role="group" aria-label="Movement thumbstick"
    onPointerDown={grab} onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}>
    <span className="walk-thumbstick-knob" aria-hidden="true"><Footprints size={19}/></span>
  </div>;
}
