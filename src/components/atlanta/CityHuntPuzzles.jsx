import React, { useId, useRef, useState } from 'react';
import { HuntSketch } from './HuntArtwork';
import { giftStops } from './cityBonus';

const sketches = [
  {
    id:'aquarium', year:'2005', letters:'RE', milestone:'Opened to the public',
    description:'Charcoal sketch of a curved glass façade and sweeping entrance canopy.',
  },
  {
    id:'tech', year:'1888', letters:'SC', milestone:'Original tower completed',
    description:'Charcoal sketch of a brick tower with arched windows and a steep, pointed roof.',
  },
  {
    id:'bridge', year:'1895', letters:'HE', milestone:'hosted the Cotton States and International Exposition',
    description:'Charcoal sketch of an arched wooden footbridge reflected in water, with two geese nearby.',
  },
];
const years=['1888','1895','1956','2002','2005'];

export function HuntNotebookRecap() {
  return <div className="walk-hunt-recap" aria-label="Completed detective notebook">
    {sketches.map(({id,description,year},index)=><figure key={id}>
      <HuntSketch index={index} description={description}/>
      <figcaption>{year}</figcaption>
    </figure>)}
  </div>;
}

export function LandmarkYearsPuzzle({ busy,onSubmit,onEdit }) {
  const [matches,setMatches]=useState({});
  const [selected,setSelected]=useState(null);
  const [drag,setDrag]=useState(null);
  const [answer,setAnswer]=useState('');
  const answerId=useId();
  const pointer=useRef(null);
  const suppressClick=useRef(false);
  const placed=Object.values(matches);
  const ready=sketches.every(({id,year})=>matches[id]===year);

  function assign(year,target) {
    const source=sketches.find(({id})=>matches[id]===year)?.id;
    setSelected(null);
    if (source===target) return;
    const next={...matches};
    if (source) {
      if (next[target]) next[source]=next[target];
      else delete next[source];
    }
    if (target!=='bank') next[target]=year;
    setMatches(next);
    onEdit();
  }

  function grab(event,year) {
    if (event.button!==0 || pointer.current) return;
    pointer.current={id:event.pointerId,year,x:event.clientX,y:event.clientY,dragging:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dropTarget(event) {
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-year-target]');
    return target && event.currentTarget.contains(target) ? target.dataset.yearTarget : null;
  }

  function move(event) {
    const held=pointer.current;
    if (held?.id!==event.pointerId) return;
    if (!held.dragging && Math.hypot(event.clientX-held.x,event.clientY-held.y)<7) return;
    held.dragging=true;
    setDrag({year:held.year,x:event.clientX,y:event.clientY,target:dropTarget(event)});
  }

  function release(event) {
    const held=pointer.current;
    if (held?.id!==event.pointerId) return;
    pointer.current=null;
    if (!held.dragging) return;
    suppressClick.current=true;
    setDrag(null);
    if (event.type!=='pointerup') return;
    const target=dropTarget(event);
    if (target) assign(held.year,target);
  }

  function selectSketch(id) {
    const year=matches[id];
    if (selected) assign(selected,selected===year ? 'bank' : id);
    else if (year) setSelected(year);
  }

  function submit(event) {
    event.preventDefault();
    if (!busy && ready && answer.trim()) {
      onSubmit([...sketches.map(({id})=>id),answer.trim().toLowerCase()]);
    }
  }

  return <form className="walk-date-quiz" onSubmit={submit} onPointerDownCapture={()=>{suppressClick.current=false;}} onPointerMove={move}
    onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
    onClickCapture={event=>{
      if (!suppressClick.current || !event.detail) return;
      suppressClick.current=false;
      event.stopPropagation();
    }}>
    <p>Drag a year onto each sketch, or tap a year and then its slot. Each correct match reveals two letters.</p>
    <div className="walk-year-bank" role="group" aria-label="Years to match" data-year-target="bank" data-over={drag?.target==='bank'}>
      {years.map(year=><div key={year} className="walk-year-bank-slot">
        {!placed.includes(year) && <button type="button" className="walk-year-chip" disabled={busy}
          aria-pressed={selected===year} data-dragging={drag?.year===year}
          onPointerDown={event=>grab(event,year)} onClick={()=>setSelected(selected===year ? null : year)}>{year}</button>}
      </div>)}
    </div>
    <div className="walk-quiz-sketches">
      {sketches.map(({id,year,letters,description,milestone},index)=>{
        const clue=giftStops[index].clue.toLowerCase();
        return <fieldset className="walk-quiz-sketch" key={id} data-year-target={id} data-over={drag?.target===id}>
          <legend>{clue}</legend>
          <HuntSketch index={index} description={description}/>
          <p>{milestone}</p>
          <button type="button" className="walk-year-chip walk-year-slot" disabled={busy}
            aria-label={matches[id] ? `${clue}, ${matches[id]}` : `Assign year to ${clue}`}
            aria-pressed={matches[id] ? selected===matches[id] : undefined}
            data-filled={!!matches[id]} data-dragging={!!matches[id] && drag?.year===matches[id]}
            onPointerDown={matches[id] ? event=>grab(event,matches[id]) : undefined} onClick={()=>selectSketch(id)}>
            {matches[id] ?? 'Match a year'}
          </button>
          <div className="walk-quiz-letters" role="status">
            {matches[id]===year && <span>Letters found <strong>{letters}</strong></span>}
          </div>
        </fieldset>;
      })}
    </div>
    {drag && <span className="walk-year-chip walk-year-drag" aria-hidden="true" style={{left:drag.x,top:drag.y}}>{drag.year}</span>}
    {ready && <fieldset className="walk-quiz-finale">
      <legend>One last toast</legend>
      <label htmlFor={answerId}>What do you say when you raise a pint to friends?</label>
      <p id={`${answerId}-hint`}>Rearrange all six letters to answer.</p>
      <p className="walk-quiz-anagram">{sketches.map(({letters})=>letters).join(' · ')}</p>
      <div className="walk-bonus-controls">
        <input id={answerId} aria-describedby={`${answerId}-hint`} value={answer} disabled={busy} autoComplete="off"
          spellCheck={false} maxLength={12} onChange={event=>{setAnswer(event.target.value);onEdit();}}/>
        <button type="submit" className="walk-bonus-submit" disabled={busy || !answer.trim()}>
          {busy ? 'Saving…' : 'Finish the hunt'}
        </button>
      </div>
    </fieldset>}
  </form>;
}
