import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowLeft, Bike, Building2, DoorOpen, CalendarDays, ChevronsRight, Feather, Footprints, Gift, MapPin, Newspaper, PawPrint,
  MessageCircle, Sparkles, Wheat, X } from 'lucide-react';
import CalendarDialog from '../CalendarDialog';
import CalendarPicker from '../CalendarPicker';
import { aquariumSite, cafeSite, dateLabel, destinationForDay, ponceSite } from './atlantaWalk';
import { beginTrail, stopTrail } from './streetPlan';
import { animalNearby } from './cityAnimals';
import { bulletinEdition, bulletinSite } from './cityBulletinData';
import { playAdventSound, setBulletinAudio } from '../../adventAudio';
import { scooterSite, streetInteraction } from './streetLife';
import AtlantaMinimap from './AtlantaMinimap';
import WalkIconButton from './WalkIconButton';
import WalkThumbstick from './WalkThumbstick';
import { createBroadcastCanvas, drawNewsBroadcast } from './newsBroadcast';
import './atlanta-walk.css';

function NearbyAction({ icon:Icon, kind, label, onClick, cue }) {
  return <button className="walk-nearby-action" data-kind={kind} type="button" onClick={onClick}
    data-advent-cue={cue} aria-label={label}>
    <span className="walk-nearby-icon"><Icon size={19} aria-hidden="true"/></span>
    <span>{label}</span>
  </button>;
}

function Arrival({ day, destination, onOpen }) {
  const isStadium = destination.id === 'stadium';
  return <section className="walk-arrival" aria-label="Destination reached">
    <div className="walk-arrival-icon" aria-hidden="true"><Sparkles size={22}/></div>
    <div role="status">
      <p>{day ? `${dateLabel(day)} · Puzzle stop` : 'Destination reached'}</p>
      <h2>{destination.label}</h2>
    </div>
    <div className="walk-arrival-actions">
      <button className="walk-button walk-primary" onClick={() => onOpen(false)} type="button">
        {day ? `Open ${dateLabel(day)} puzzle` : isStadium ? 'Enter stadium' : 'Enter museum'}
      </button>
      {isStadium && day && <button className="walk-button" onClick={() => onOpen(true)} type="button">Enter stadium</button>}
    </div>
  </section>;
}

function StreetHUD({ explorer, onPin, onScooters, onMuseum, guidedMuseum, aerial, onAerial, onBonus, board, bulletinStatus, controls }) {
  function readStreet() {
    const state=explorer.current;
    const { outdoor, cityMap, nearbyNeighbor, rivals } = state;
    const point=[outdoor.x,outdoor.z];
    let neighbor=nearbyNeighbor, nearest=.103;
    for (const rival of Object.values(rivals ?? {})) {
      const distance=Math.hypot(rival.x-outdoor.x,rival.z-outdoor.z);
      if (distance<nearest && cityMap?.map.canCross(point,[rival.x,rival.z])) {
        neighbor=rival; nearest=distance;
      }
    }
    return { x:outdoor.x, z:outdoor.z, yaw:outdoor.yaw, ...cityMap, animal:animalNearby(state),
      interaction:streetInteraction(outdoor,neighbor) };
  }
  const [view, setView] = useState(readStreet);
  const [conversation, setConversation] = useState(null);
  const [news, setNews] = useState(false);
  const [reaction, setReaction] = useState('');
  const rivalLines = useRef({});
  useEffect(()=>{
    if (!reaction) return;
    const timer=setTimeout(()=>setReaction(''),2700);
    return ()=>clearTimeout(timer);
  },[reaction]);
  function openNews() {
    stopTrail(explorer.current);
    explorer.current.keys.clear();
    playAdventSound('bulletin');
    setBulletinAudio(true);
    setNews(true);
  }
  function interactWithAnimal() {
    const state=explorer.current;
    const animal=animalNearby(state);
    if (!animal || (animal.id===state.animalAction?.id && performance.now()<state.animalAction.until)) return;
    stopTrail(state);
    state.keys.clear();
    const feeding=animal.id==='geese';
    const started=performance.now();
    state.animalAction={
      id:animal.id, shore:state.cityMap?.gooseShore, started, until:started+(feeding?4200:2100),
    };
    setReaction(feeding ? 'The geese paddle over for their oats.' :
      `${animal.id} leans in for another scratch.`);
    playAdventSound(feeding?'feed':'pet');
  }
  function close() {
    explorer.current.talkingTo = null;
    setConversation(null);
  }
  useEffect(() => {
    const timer = setInterval(() => {
      const next = readStreet();
      setView(previous => previous.x === next.x && previous.z === next.z && previous.yaw === next.yaw &&
        previous.nearbyMuseum === next.nearbyMuseum && previous.nearbyBonus === next.nearbyBonus &&
        previous.nearbyNews === next.nearbyNews && previous.animal?.id === next.animal?.id &&
        previous.path === next.path && previous.sites === next.sites && previous.interaction?.index === next.interaction?.index &&
        typeof previous.interaction === typeof next.interaction &&
        (typeof next.interaction !== 'string' || previous.interaction === next.interaction) ? previous : next);
    }, 90);
    return () => {
      clearInterval(timer);
      explorer.current.talkingTo = null;
    };
  }, [explorer]);
  useEffect(() => {
    function keyboard(event) {
      if (event.key.toLowerCase() !== 'e' || event.repeat || event.ctrlKey || event.metaKey || event.altKey ||
        event.target.closest?.('dialog, button, input, select, textarea, [contenteditable], [role=combobox]') || conversation || news) return;
      if (explorer.current.cityMap?.nearbyMuseum) onMuseum();
      else if (explorer.current.cityMap?.nearbyBonus) onBonus();
      else if (explorer.current.cityMap?.nearbyNews) openNews();
      else if (readStreet().interaction) activate();
      else interactWithAnimal();
    }
    window.addEventListener('keydown',keyboard);
    return () => window.removeEventListener('keydown',keyboard);
  }, [explorer, conversation, news, onMuseum, onBonus]);
  function activate() {
    const state = explorer.current;
    const { interaction } = readStreet();
    if (!interaction) return;
    stopTrail(state);
    if (typeof interaction === 'string') state.outdoor.riding = interaction === 'rent';
    else {
      state.talkingTo = interaction.index;
      if (interaction.lines) {
        playAdventSound('rivalry');
        const history=rivalLines.current[interaction.index] ??= { last:null, remaining:[] };
        if (!history.remaining.length) history.remaining=[...interaction.lines];
        // A new cycle can start on any line except the one just heard.
        const choices=history.remaining.filter(line=>line!==history.last);
        const greeting=choices[Math.floor(Math.random()*choices.length)];
        history.last=greeting;
        history.remaining=history.remaining.filter(line=>line!==greeting);
        setConversation({...interaction,greeting});
      } else setConversation(interaction);
    }
    setView(readStreet());
  }

  const active = view.interaction;
  return <>
    <AtlantaMinimap explorer={explorer} view={view} onPin={onPin} onScooters={onScooters}
      aerial={aerial} onAerial={onAerial} controls={controls}/>
    <div className="walk-street-action walk-interactions">
      {view.nearbyMuseum && !guidedMuseum && <NearbyAction icon={Building2} kind="museum" label="Enter museum" onClick={onMuseum}/>}
      {Boolean(view.nearbyBonus) && <NearbyAction icon={Gift} kind="gift" label="Inspect gift" onClick={onBonus}/>}
      {view.nearbyNews && <NearbyAction icon={Newspaper} kind="news" label="Watch CNN" onClick={openNews} cue="silent"/>}
      {view.animal && <NearbyAction icon={view.animal.id==='geese'?Wheat:PawPrint}
        kind={view.animal.id==='geese'?'geese':'pet'} label={view.animal.label} onClick={interactWithAnimal} cue="silent"/>}
      {active && <NearbyAction icon={typeof active==='string'?Bike:MessageCircle}
        kind={typeof active==='string'?'scooter':active.lines?'rival':'talk'} onClick={activate}
        cue={typeof active!=='string' && active.lines ? 'silent' : undefined}
        label={active==='rent'?'Rent a Lime scooter':active==='ride'?'End Lime ride':`Talk to ${active.name}`}/>}
      {reaction && <p className="walk-animal-reaction" role="status">{reaction}</p>}
    </div>
    {news && <BulletinDialog board={board} status={bulletinStatus} onClose={()=>setNews(false)}/>}
    {conversation && <CalendarDialog label={`Chat with ${conversation.name}`} className="walk-conversation" onClose={close}>
      <button className="gallery-close" type="button" onClick={close} aria-label="Close conversation"><X aria-hidden="true"/></button>
      <h2>{conversation.name}</h2>
      <p>{conversation.fact ?? conversation.greeting}</p>
      {conversation.source && <a href={conversation.source} target="_blank" rel="noreferrer">More Atlanta history ↗</a>}
    </CalendarDialog>}
  </>;
}

export default function WalkOverlay({ phase, controls, day, days, destination, status, explorer, nearby, photos, board, bulletinStatus,
  onDestination, onPin, onOpen, onCalendar, onExit, onInspect, aerial, onAerial, onMuseum, onBonus, onHunt,
  galleries, museumRoom, museumUnavailable, museumPreview, onMuseumPreview, museumLoading }) {
  const museum = phase === 'museum';
  const stadium = phase === 'stadium';
  const outside = phase === 'walk';
  const following = status === 'following';
  const [fast,setFast] = useState(()=>Boolean(explorer.current.fastTrail));
  const [destinationOpen,setDestinationOpen] = useState(false);
  const destinationId=useId();
  const title = museum ? 'High Museum of Art' : stadium ? 'Mercedes-Benz Stadium' : 'Walk Atlanta';
  const currentGallery = galleries?.find(room=>room.slug===museumRoom);
  const choices = [
    ...days.map(date => ({ value: String(date), label: `${dateLabel(date)} · ${destinationForDay(date).label}` })),
    { value: 'museum', label: 'High Museum of Art' },
    { value: aquariumSite.id, label: aquariumSite.label },
    { value: cafeSite.id, label: cafeSite.label },
    { value: ponceSite.id, label: ponceSite.label },
    { value: bulletinSite.id, label: bulletinSite.label },
    { value: 'stadium', label: 'Mercedes-Benz Stadium tour' },
    { value: scooterSite.id, label: scooterSite.label },
    ...(destination.id === 'pin' ? [{ value: 'pin', label: destination.label }] : []),
  ];
  return <main className="atlanta-walk-ui" aria-label={title}>
    <header className="walk-nav">
      <div className="walk-place">
        <span>{museum ? currentGallery?.name ?? 'The December collection' : stadium ? 'Field level' : 'Inside the snow globe'}</span>
        <h1>{title}</h1>
      </div>
      {museum ? <button type="button" className="walk-button walk-museum-leave" onClick={onExit}>
        <DoorOpen size={17} aria-hidden="true"/> Exit museum
      </button> : <WalkIconButton icon={outside ? CalendarDays : ArrowLeft} label={outside ? 'Calendar' : 'Back to Atlanta'}
        onClick={outside ? onCalendar : onExit}/>}
    </header>
    {outside && <section className="walk-destination" aria-label="Puzzle route">
      <div className="walk-destination-icons">
        <WalkIconButton icon={Feather} label="Journal" onClick={onHunt}/>
        <WalkIconButton icon={MapPin} label="Destination" onClick={()=>setDestinationOpen(value=>!value)}
        aria-expanded={destinationOpen} aria-controls={destinationOpen ? destinationId : undefined}/>
      </div>
      {destinationOpen && <div className="walk-destination-panel" id={destinationId}>
      <CalendarPicker label="Destination" value={day ? String(day) : destination.id} choices={choices} onChange={onDestination}/>
      {(status === 'route' || following) && <div className="walk-route-actions">
        <button className="walk-button" type="button" onClick={() => beginTrail(explorer.current)} disabled={following}>
          <Footprints size={16} aria-hidden="true"/> Follow trail
        </button>
        <button className="walk-button walk-speed" type="button" aria-pressed={fast} onClick={()=>{
          explorer.current.fastTrail = !fast;
          setFast(!fast);
        }}>
          <ChevronsRight size={15} aria-hidden="true"/> Faster
        </button>
      </div>}
      {status === 'off-path' && <p role="status">Walk onto a sidewalk to follow the trail.</p>}
      {status === 'unavailable' && <p role="status">This route is unavailable. Choose another destination or open the calendar.</p>}
      </div>}
    </section>}
    {outside && status === 'arrived' && !destination.point && !destination.outdoorOnly &&
      <Arrival day={day} destination={destination} onOpen={onOpen}/>}
    {outside && status === 'arrived' && destination.outdoorOnly &&
      <p className="walk-pin-arrival" role="status">You’ve reached {destination.label}.</p>}
    {outside && status === 'arrived' && destination.id === 'pin' && <p className="walk-pin-arrival" role="status">You’ve reached your map pin.</p>}
    {outside && <StreetHUD explorer={explorer} onPin={onPin} onScooters={() => onDestination(scooterSite.id)}
      onMuseum={onMuseum} guidedMuseum={destination.id === 'museum' && status === 'arrived'} aerial={aerial} onAerial={onAerial} onBonus={onBonus} board={board} bulletinStatus={bulletinStatus} controls={controls}/>}
    {stadium && day && <button type="button" className="walk-button walk-primary walk-artwork" onClick={() => onOpen(false)}>
      Open {dateLabel(day)} puzzle
    </button>}
    {museum && <div className="walk-museum-guide">
      {onMuseumPreview && <label className="walk-museum-preview">
        <input type="checkbox" checked={museumPreview} onChange={onMuseumPreview}/> Preview all photos
      </label>}
      {museumLoading && <p role="status">Loading the five albums…</p>}
      <details>
      <summary className="walk-button"><Building2 size={16} aria-hidden="true"/> Gallery rooms</summary>
      <ul>{galleries.map(room=><li key={room.slug} data-current={room.slug===museumRoom}>
        <strong>{room.name}</strong>
        <span>{room.friend} · {room.photos.length} {room.photos.length===1?'memory':'memories'}</span>
      </li>)}</ul>
      {museumUnavailable && <p role="status">Shared galleries couldn’t sync.</p>}
      </details>
    </div>}
    {museum && (nearby >= 0 ? <button className="walk-button walk-primary walk-artwork" onClick={() => onInspect(nearby)} type="button">
      View {photos[nearby]?.day ? `${dateLabel(photos[nearby].day)} memory` : 'Christmas drawing'}
    </button> : <p className="walk-museum-note" role="status">{currentGallery
      ? currentGallery.photos.length ? 'Walk up to a frame and face it to see it closer.' : 'This gallery is waiting for its first memory.'
      : 'Follow the atrium to all five galleries.'}</p>)}
    <WalkThumbstick explorer={explorer} outside={outside}/>
    <p className="walk-help">{outside && aerial ? 'Drag to rotate and tilt' : <>
      <span className="walk-help-keys">WASD to move · Shift to run · </span>{following ? 'Drag to look · Double-tap to stop' : 'Drag to look around'}
    </>}</p>
  </main>;
}

export function MuseumArtwork({ photo, onClose }) {
  return <CalendarDialog label={photo.day ? `${dateLabel(photo.day)} memory` : 'Christmas drawing'} className="walk-artwork-dialog" onClose={onClose}>
    <button className="gallery-close" type="button" onClick={onClose} aria-label="Close artwork"><X aria-hidden="true"/></button>
    <figure>
      <img src={photo.url} alt={photo.day ? `Photo from ${dateLabel(photo.day)}` : 'Christmas drawing'}/>
      {photo.caption && <figcaption>{photo.caption}</figcaption>}
    </figure>
  </CalendarDialog>;
}

function BulletinDialog({ board, status, onClose }) {
  const edition=bulletinEdition(board);
  const canvas=useRef(null);

  useEffect(()=>{
    setBulletinAudio(true);
    return ()=>setBulletinAudio(false);
  },[]);

  useEffect(()=>{
    const ctx=createBroadcastCanvas(canvas.current);
    const limited=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start=performance.now();
    function frame() {
      const time=limited ? 0 : (performance.now()-start)/1000;
      drawNewsBroadcast(ctx,{edition,status,board,time,moving:!limited});
    }
    frame();
    if (limited) return;
    const timer=setInterval(frame,85);
    return ()=>clearInterval(timer);
  },[board,status]);

  return <CalendarDialog label="CNN Pint Games bulletin" className="walk-conversation walk-bulletin" onClose={onClose}>
    <button className="gallery-close" type="button" onClick={onClose} aria-label="Close bulletin"><X aria-hidden="true"/></button>
    <h2>CNN Pint Games</h2>
    <canvas ref={canvas} className="walk-bulletin-video" aria-hidden="true"/>
    {status!=='live' && <p role="status">{status==='loading' ? 'Tuning in to the Pint Board…' :
      board ? 'Showing the last loaded standings.' : 'The shared score feed is offline.'}</p>}
    {board && <>
      <p className="walk-bulletin-headline"><strong>{edition.headline}</strong><br/>{edition.chase}</p>
      <ol aria-label="Overall standings">
        {edition.ranked.map(({rank,slug,name,points,completed})=><li key={slug}>
          <span className="walk-bulletin-rank">{completed||points ? rank : '–'}</span>
          <strong>{name}</strong><span>{completed} solved</span><strong>{points} pts</strong>
        </li>)}
      </ol>
      <p>{edition.total} solves across all players{edition.topSolve && <> · Dec {edition.round} round high <strong>{edition.topSolve.name} · {edition.topSolve.points} pts</strong></>}</p>
    </>}
  </CalendarDialog>;
}
