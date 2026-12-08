import React, { lazy, Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Gift, RotateCcw, X } from 'lucide-react';
import { playAdventSound } from '../../adventAudio';
import CalendarDialog from '../CalendarDialog';
import { bonusPoints, giftHuntRules, giftPenguins, giftStops, penguinClues, solvesCityBonus } from './cityBonus';
import { HuntNotebookRecap, LandmarkYearsPuzzle } from './CityHuntPuzzles';
import { ParchmentClue } from './ScrapbookPages';

const emptyOrder = () => giftPenguins.map(() => null);
const MissingTechT=lazy(()=>import('./MissingTechT'));
const MissingTowerView=lazy(()=>import('./MissingTechT').then(module=>({default:module.MissingTowerView})));

function Penguin({ item }) {
  return <span className="walk-penguin" aria-hidden="true" style={{'--penguin-scarf':item.scarf}}>
    <span className="walk-penguin-body"/><span className="walk-penguin-scarf"/>
  </span>;
}

function PenguinPuzzle({ busy, onSubmit, onEdit }) {
  const [order,setOrder] = useState(emptyOrder);
  const [drag,setDrag] = useState(null);
  const [selected,setSelected] = useState(null);
  const row=useRef(null);
  const swap=useRef(null);
  const pointer=useRef(null);
  const suppressClick=useRef(false);
  const ready=order.every(Boolean);

  useLayoutEffect(()=>{
    const positions=swap.current;
    swap.current=null;
    if (!positions || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const animations=positions.map((from,index)=>{
      const to=positions[1-index];
      const slots=row.current.children;
      const dx=slots[from].getBoundingClientRect().left-slots[to].getBoundingClientRect().left;
      const character=slots[to].querySelector('.walk-penguin-character');
      const side=index===0 ? -1 : 1;
      return character.animate([
        { transform:`translateX(${dx}px)` },
        { transform:`translate(${dx*.83}px,${side*8-4}px) rotate(-12deg)` },
        { transform:`translate(${dx*.64}px,${side*16}px) rotate(12deg)` },
        { transform:`translate(${dx*.48}px,${side*22}px) rotate(-13deg)` },
        { transform:`translate(${dx*.26}px,${side*12}px) rotate(12deg)` },
        { transform:`translate(${dx*.08}px,${side*5-3}px) rotate(-8deg)` },
        { transform:'none' },
      ],{duration:650,easing:'ease-in-out'});
    });
    return ()=>animations.forEach(animation=>animation.cancel());
  },[order]);

  function placeTile(id, destination) {
    const source=order.indexOf(id);
    const target=destination==='first' ? order.indexOf(null) : destination;
    setSelected(null);
    if (source===target) return;
    const next=[...order];
    if (source>=0) next[source]=next[target] ?? null;
    if (target>=0) next[target]=id;
    if (source>=0 && target>=0 && order[target]) swap.current=[source,target];
    setOrder(next);
    onEdit();
  }

  function tapSlot(index) {
    if (selected===null) setSelected(index);
    else placeTile(order[selected],selected===index ? -1 : index);
  }

  function grab(event, item) {
    if (event.button!==0 || pointer.current) return;
    suppressClick.current=false;
    pointer.current={id:event.pointerId,item,x:event.clientX,y:event.clientY,dragging:false};
    event.currentTarget.setPointerCapture(event.pointerId);
  }

  function dropTarget(event) {
    const target=document.elementFromPoint(event.clientX,event.clientY)?.closest('[data-bonus-slot], [data-bonus-tray]');
    if (!target || !event.currentTarget.contains(target)) return null;
    return target.hasAttribute('data-bonus-tray') ? -1 : Number(target.dataset.bonusSlot);
  }

  function move(event) {
    const held=pointer.current;
    if (held?.id!==event.pointerId) return;
    if (!held.dragging && Math.hypot(event.clientX-held.x,event.clientY-held.y)<7) return;
    held.dragging=true;
    setDrag({ item:held.item, x:event.clientX, y:event.clientY, target:dropTarget(event) });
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
    if (target!==null) placeTile(held.item.id,target);
  }

  return <>
    <p>
      Use the four clues to line up the penguins from left to right. Drag them onto the ice or tap them in order.
      Tap two ice spots to swap, or tap a placed penguin twice to send it back.
    </p>
    <ul className="walk-bonus-clues">{penguinClues.map(clue=><li key={clue}>{clue}</li>)}</ul>
    <div onPointerMove={move} onPointerUp={release} onPointerCancel={release} onLostPointerCapture={release}
      onClickCapture={event=>{
        if (!suppressClick.current || !event.detail) return;
        suppressClick.current=false;
        event.stopPropagation();
      }}>
      <ol className="walk-bonus-row" ref={row} aria-label="Your order">
        {order.map((id,index)=>{
          const item=giftPenguins.find(choice=>choice.id===id);
          return <li key={index} data-bonus-slot={index} data-over={drag?.target===index}>
            <button type="button" disabled={busy || (!item && selected===null)}
              aria-label={item ? `${item.label}, position ${index+1}` : `Empty position ${index+1}`}
              aria-pressed={item ? selected===index : undefined}
              data-dragging={!!item && drag?.item.id===item.id}
              onPointerDown={item ? event=>grab(event,item) : undefined} onClick={()=>tapSlot(index)}>
              {item ? <span className="walk-penguin-character"><Penguin item={item}/><span>{item.label}</span></span>
                : <span>{index+1}</span>}
            </button>
          </li>;
        })}
      </ol>
      <div className="walk-bonus-tray walk-penguin-pool" role="group" aria-label="Penguins" data-bonus-tray="" data-over={drag?.target===-1}>
        {giftPenguins.map((item,index)=><button key={item.id} type="button" disabled={busy || order.includes(item.id)}
          style={{'--penguin-delay':`${index*-.79}s`}}
          data-dragging={drag?.item.id===item.id} onPointerDown={event=>grab(event,item)}
          onClick={()=>placeTile(item.id,'first')}>
          <Penguin item={item}/><span>{item.label}</span>
        </button>)}
      </div>
      {drag && <div className="walk-bonus-drag" aria-hidden="true" style={{left:drag.x,top:drag.y}}>
        <Penguin item={drag.item}/><span>{drag.item.label}</span>
      </div>}
    </div>
    <div className="walk-bonus-controls">
      <button type="button" onClick={()=>{setOrder(emptyOrder());setSelected(null);onEdit();}} disabled={busy || !order.some(Boolean)}><RotateCcw size={14} aria-hidden="true"/> Reset</button>
      <button type="button" className="walk-bonus-submit" onClick={()=>onSubmit(order)} disabled={busy || !ready}>
        {busy ? 'Saving…' : 'Check order'}
      </button>
    </div>
  </>;
}

const finaleNotes = {
  upasana: 'Upsy, a victory cake is entirely justified.',
  ramyani: 'Ramz, the next espresso is on the North Pole.',
  priya: 'PriPri, Ollie requests a victory lap and a biscuit.',
  savani: 'Savs, the aquarium penguins would like a copy of your strategy.',
  shreya: 'Shreyaaa, you’ve climbed all the way to the top of this hunt.',
};

const discoveryCaptions = {
  1: 'Woohoo, you’ve found the bonus puzzle!',
  2: 'Gift two! Your points boost is getting closer.',
  3: `Last gift! One more solve for your ${bonusPoints}-point boost.`,
};

function GiftDiscovery({ stop, onContinue }) {
  useEffect(()=>{
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      playAdventSound('unlock');
      return;
    }
    playAdventSound('shake');
    const timer=window.setTimeout(()=>playAdventSound('unlock'),620);
    return ()=>window.clearTimeout(timer);
  },[]);

  return <div className="walk-hunt-discovery">
    <div className="walk-discovery-stage" aria-hidden="true">
      <div className="walk-discovery-glow"/>
      {Array.from({length:10},(_,index)=>
        <div key={index} className="walk-discovery-spark" style={{'--ray':`${index*36}deg`}}><span/></div>)}
      <div className="walk-discovery-gift">
        <div className="walk-discovery-box"/>
        <div className="walk-discovery-lid"><span/></div>
      </div>
    </div>
    <div className="walk-discovery-message">
      <h2>{discoveryCaptions[stop]}</h2>
      <button className="walk-button walk-primary" type="button" onClick={onContinue}>Play bonus puzzle</button>
    </div>
  </div>;
}

export default function CityBonusDialog({ stop, solved, testing, client, eligible, friend, onSolve, onClose }) {
  const [feedback,setFeedback]=useState('');
  const [busy,setBusy]=useState(false);
  const [celebrate,setCelebrate]=useState(false);
  const [stage,setStage]=useState('discovery');
  const stageHeading=useRef(null);
  const gift=giftStops[stop-1];
  const title=gift.title;

  useEffect(()=>{
    if (stage!=='discovery') stageHeading.current?.focus();
  },[stage]);

  async function submit(answer) {
    if (busy || (!testing && stop<=solved)) return;
    if (!solvesCityBonus(answer,stop)) {
      setFeedback(stop===3 ? 'That toast doesn’t fit the letters. Give it another go.'
        : 'Something is still out of place. Take another look and try again.');
      return;
    }
    if (!testing && (!client || !eligible)) {
      setFeedback('Sign in to your calendar to save your hunt progress.');
      return;
    }
    setBusy(true);
    try {
      let progress=stop;
      if (!testing) {
        const { data,error }=await client.rpc('solve_city_gift',{ p_stop:stop, p_answer:answer });
        if (error || !Number.isInteger(data) || data<stop || data>giftStops.length) throw new Error('Missing hunt confirmation');
        progress=data;
      }
      setFeedback('');
      setCelebrate(true);
      onSolve(progress);
    } catch {
      setFeedback('You solved it. The gift couldn’t sync. Check your connection and try again.');
    } finally {
      setBusy(false);
    }
  }

  const giftSolved = celebrate || (!testing && stop<=solved);
  const puzzleProps={ busy,onSubmit:submit,onEdit:()=>setFeedback('') };
  if (giftSolved) {
    const finalGift=stop===giftStops.length;
    return <CalendarDialog label={title} className="walk-conversation walk-hunt-reveal" onClose={onClose}>
      <button className="gallery-close" type="button" onClick={onClose} aria-label="Close bonus puzzle"><X aria-hidden="true"/></button>
      <div className={celebrate ? 'walk-hunt-float walk-hunt-float-enter' : 'walk-hunt-float'}>
        {finalGift ? <section className="walk-hunt-finale">
          {celebrate && <div className="walk-finale-burst" aria-hidden="true">
            {Array.from({length:20},(_,index)=><span key={index} style={{
              '--ray':`${index*18}deg`,
              '--delay':`${(index%5)*.065}s`,
              '--distance':`${5+index%6*1.6}rem`,
            }}>✦</span>)}
          </div>}
          <h2>The hunt is complete!</h2>
          <p className="walk-hunt-award" role="status">{testing ? 'Testing mode · practice run complete.' : `${bonusPoints} points added to your standings`}</p>
          <HuntNotebookRecap/>
          <p>{finaleNotes[friend]}</p>
        </section> : <>
          <p className="visually-hidden" role="status">Gift {stop} solved</p>
          {stop===2 ? <div className="missing-t-success">
            <Suspense fallback={null}><MissingTowerView restored/></Suspense>
            <div><h2>The T is back!</h2><ParchmentClue text={giftStops[stop].clue}/></div>
          </div> : <ParchmentClue text={giftStops[stop].clue}/>}
        </>}
        <button className="walk-button" type="button" onClick={onClose}>Back to Atlanta</button>
      </div>
    </CalendarDialog>;
  }

  if (stage==='discovery') {
    return <CalendarDialog label={title} className="walk-conversation walk-hunt-reveal" onClose={onClose}>
      <button className="gallery-close" type="button" onClick={onClose} aria-label="Close bonus puzzle"><X aria-hidden="true"/></button>
      <GiftDiscovery stop={stop} onContinue={()=>setStage(stop===1 ? 'rules' : 'puzzle')}/>
    </CalendarDialog>;
  }

  const puzzleLayout={
    1:'walk-hunt-reveal walk-penguin-overlay',
    2:'walk-hunt-reveal missing-t-overlay',
    3:'walk-hunt-reveal walk-date-overlay',
  };
  const layout=`walk-conversation walk-bonus-dialog ${puzzleLayout[stop] ?? ''}`;
  return <CalendarDialog label={title} className={layout} onClose={()=>{ if (!busy) onClose(); }}>
    <button className="gallery-close" type="button" onClick={onClose} disabled={busy} aria-label="Close bonus puzzle"><X aria-hidden="true"/></button>
    <div className="walk-bonus-title"><Gift size={23} aria-hidden="true"/>
      <h2 tabIndex={-1} ref={stageHeading}>
        {stop===1 ? (stage==='rules' ? 'How the gift hunt works' : 'Penguins on parade') : stop===3 ? 'Sketches in time' : title}
      </h2>
    </div>
    {stop===1 && (stage==='rules' ? <>
      <ol className="walk-bonus-clues">{giftHuntRules.map(rule=><li key={rule}>{rule}</li>)}</ol>
      <button className="walk-button walk-primary" type="button" onClick={()=>setStage('puzzle')}>Meet the penguins</button>
    </> : <PenguinPuzzle {...puzzleProps}/>)}
    {stop===2 && <Suspense fallback={<p role="status">Loading Tech Tower…</p>}><MissingTechT {...puzzleProps}/></Suspense>}
    {stop===3 && <LandmarkYearsPuzzle {...puzzleProps}/>}
    {feedback && <p className="walk-bonus-feedback" role="status">{feedback}</p>}
  </CalendarDialog>;
}
