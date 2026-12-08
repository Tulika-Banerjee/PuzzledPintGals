import React, { Suspense, useState } from 'react';
import { Canvas } from '@react-three/fiber';
import SceneFallback from '../SceneFallback';
import { giftSolutions } from './cityBonus';
import TechTowerAsset from './TechTowerAsset';

const faces=[
  {code:'N',label:'North',windows:2,arch:true},
  {code:'E',label:'East',windows:2,arch:false},
  {code:'S',label:'South',windows:1,arch:false},
  {code:'W',label:'West',windows:3,arch:true},
];
const witnesses=[
  'One of the faces next to the missing T has the same number of tall windows.',
  'The face across from the missing T has more tall windows.',
];

function TowerElevation({ side, restored }) {
  return <div className="missing-t-elevation" aria-hidden="true">
    <div className="missing-t-roof"/>
    <div className="missing-t-elevation-body">
      <span className="missing-t-elevation-sign">{restored ? 'TECH' : ''}</span>
      {side.arch && <span className="missing-t-elevation-arch"/>}
      <div className="missing-t-elevation-windows">
        {Array.from({length:side.windows},(_,index)=><span key={index}/>)}
      </div>
    </div>
  </div>;
}

export function MissingTowerView({ side=faces[1], restored=false }) {
  const reducedMotion=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fallback=<TowerElevation side={side} restored={restored}/>;
  return <div className="missing-t-view" aria-hidden="true">
    <SceneFallback fallback={fallback}>
      <Suspense fallback={fallback}>
        <Canvas dpr={[1,1.3]} camera={{position:[0,.49,.82],fov:29,near:.05,far:5}}
          onCreated={({camera})=>camera.lookAt(0,.342,0)}>
          <hemisphereLight args={['#e5ecff','#716172',1.6]}/>
          <directionalLight position={[.6,1.3,.7]} color="#ffdaad" intensity={2.35}/>
          <directionalLight position={[-.65,.75,-.35]} color="#a4c0ff" intensity={1.1}/>
          <TechTowerAsset face={side.code} investigating={!restored} restored={restored} reducedMotion={reducedMotion}/>
        </Canvas>
      </Suspense>
    </SceneFallback>
  </div>;
}

export default function MissingTechT({ busy,onSubmit,onEdit }) {
  const [side,setSide]=useState(faces[0]);
  const [feedback,setFeedback]=useState('');

  function returnLetter() {
    if (busy) return;
    const index=faces.indexOf(side);
    const left=faces[(index+3)%faces.length];
    const right=faces[(index+1)%faces.length];
    const opposite=faces[(index+2)%faces.length];
    const matchingNeighbor=left.windows===side.windows || right.windows===side.windows;
    if (!matchingNeighbor || opposite.windows<=side.windows) {
      setFeedback('The T doesn’t fit this face. Check both witness notes.');
      return;
    }
    setFeedback('');
    // The deployed hunt RPC still uses the original second-stop answer keys.
    onSubmit(giftSolutions[1]);
  }

  return <div className="missing-t-puzzle">
    <p>Read the witness notes, turn the tower, and return the T to the matching face.</p>
    <div className="missing-t-layout">
      <blockquote className="missing-t-note">{witnesses[0]}</blockquote>
      <div className="missing-t-model" onDragOver={event=>event.preventDefault()} onDrop={event=>{
        event.preventDefault();
        if (event.dataTransfer.getData('text/plain')==='tower-letter-t') returnLetter();
      }}>
        <MissingTowerView side={side}/>
        <p className="visually-hidden" role="status">
          {side.label} face, {side.windows} tall {side.windows===1 ? 'window' : 'windows'}. {side.arch ? 'An extra stone arch above.' : 'No extra stone arch above.'}
        </p>
      </div>
      <blockquote className="missing-t-note">{witnesses[1]}</blockquote>
    </div>
    <div className="missing-t-compass" role="group" aria-label="Tower faces">
      {faces.map(face=><button className="walk-button" key={face.code} type="button" aria-label={face.label}
        aria-pressed={face===side} disabled={busy} onClick={()=>{setSide(face);setFeedback('');onEdit();}}>
        {face.code}
      </button>)}
    </div>
    <button className="walk-button missing-t-return" type="button" draggable={!busy} disabled={busy}
      onClick={returnLetter} onDragStart={event=>event.dataTransfer.setData('text/plain','tower-letter-t')}>
      <span aria-hidden="true">T</span>{busy ? 'Saving…' : 'Return the T'}
    </button>
    <p className="walk-bonus-feedback" role="status">{feedback}</p>
  </div>;
}
