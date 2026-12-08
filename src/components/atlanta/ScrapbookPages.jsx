import React from 'react';
import { giftHuntRules, giftStops } from './cityBonus';
import { ArchiveSketch, HuntSketch } from './HuntArtwork';
import { archivePlaces } from './archivePlaces';

const atlas = `${import.meta.env.BASE_URL}art/journal-ephemera.webp`;
const atlasSize = 1254;
const pieces = {
  paper:[83,4,289,407],
  stamp:[473,65,302,295],
  botanical:[836,39,374,360],
  compass:[29,440,375,364],
  tower:[438,421,386,413],
  letter:[851,428,363,367],
  postmark:[10,927,400,231],
  reeds:[415,843,415,389],
  glass:[827,870,424,325],
};

function Ephemera({ name, className = '' }) {
  const [x,y,width,height]=pieces[name];
  return <span aria-hidden="true" className={`scrap-ephemera ${className}`} style={{
    '--piece-proportion':`${width} / ${height}`,
    backgroundImage:`url("${atlas}")`,
    backgroundSize:`${atlasSize/width*100}% ${atlasSize/height*100}%`,
    backgroundPosition:`${x/(atlasSize-width)*100}% ${y/(atlasSize-height)*100}%`,
  }}/>;
}

function InkArrow() {
  return <svg className="scrap-ink-arrow" aria-hidden="true" viewBox="0 0 72 36" fill="none">
    <path d="M69 28C56 13 27 6 6 22m0 0 16 1M6 22l9-13" stroke="currentColor" strokeWidth="1.35"
      strokeLinecap="round" strokeLinejoin="round"/>
  </svg>;
}

function Tape({ className = '' }) {
  return <span className={`scrap-tape ${className}`} aria-hidden="true"/>;
}

export function ParchmentClue({ text }) {
  return <blockquote className="scrap-clue">
    <span className="scrap-clue-paper" aria-hidden="true"/>
    <Tape className="scrap-clue-tape-start"/>
    <p>{text}</p>
  </blockquote>;
}

export function GiftTally({ solved }) {
  return <div className="scrap-gift-tally" role="img" aria-label={`${solved} of ${giftStops.length} gifts solved`}>
    <svg aria-hidden="true" viewBox="0 0 64 62" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 30l2 21 35 1 3-22M8 22l47-2 1 10-47 2zM28 21l1 30m8-30 1 31" strokeWidth="1.65"/>
      <path d="M32 21C21 18 15 11 20 7c4-3 11 2 12 14 2-12 8-17 13-15 7 4-1 12-13 15z" strokeWidth="1.55"/>
      <path d="M12 28l40-2m-34 9 1 13m3-11 1 10m22-13-1 14m-28 7 31 1m-22-42 5 5m8-4-4 5" opacity=".44"/>
    </svg>
    {Array.from({length:solved},(_,index)=><span className="scrap-tally-mark" key={index} aria-hidden="true"/>)}
  </div>;
}

export function HuntJournalRules() {
  return <section className="scrap-hunt-rules">
    <h3>How to follow the trail</h3>
    <ol>{giftHuntRules.map(rule=><li key={rule}>{rule}</li>)}</ol>
    <div className="scrap-hunt-marks" aria-hidden="true">
      <Ephemera name="postmark"/><Ephemera name="compass"/>
    </div>
  </section>;
}

function ArchivalPhoto({ entry }) {
  return <figure className="scrap-photo">
    <div className="scrap-photo-paper">{entry.plate===undefined
      ? <HuntSketch index={entry.sketch} description={`Charcoal illustration of ${entry.title}`}/>
      : <ArchiveSketch index={entry.plate} description={`Charcoal illustration of ${entry.title}`}/>}</div>
    <Tape className="scrap-tape-start"/><Tape className="scrap-tape-end"/>
  </figure>;
}

function ArchiveEvidence({ entry }) {
  return <article className={`hunt-book-copy scrap-entry scrap-${entry.place}`}>
    <div className="scrap-margins" aria-hidden="true">
      <Ephemera name="stamp" className="scrap-postage"/>
      <Ephemera name="postmark" className="scrap-postmark"/>
      <Ephemera name={entry.place==='tower' ? 'compass' : 'botanical'} className="scrap-footer-art"/>
    </div>
    <h2>{entry.title}</h2>
    <ArchivalPhoto entry={entry}/>
    <ul className="scrap-observations">
      {entry.notes.map(note=><li key={note}>{note}</li>)}
    </ul>
    <p className="scrap-archive-label"><Ephemera name="paper"/>{entry.label}</p>
  </article>;
}

function ArchiveStudies({ entry }) {
  return <section className={`hunt-book-copy scrap-studies scrap-${entry.place}`} aria-label={`${entry.title} field studies`}>
    <div className="scrap-study-collage" aria-hidden="true">
      {entry.study ? <Ephemera name={entry.study} className="scrap-pencil-study"/>
        : <div className="scrap-pencil-study scrap-archive-study"><ArchiveSketch index={entry.plate}/></div>}
      {entry.place==='tower' && <div className="scrap-letter-study">
        <Ephemera name="letter"/><Tape/>
      </div>}
      <InkArrow/>
    </div>
    <p className="scrap-marginalia">{entry.marginNote}</p>
    <div className="scrap-annotation">
      {entry.studyLabel && <span className="scrap-annotation-label">{entry.studyLabel}</span>}
      <p>{entry.annotation}</p>
    </div>
    <div className="scrap-study-footer" aria-hidden="true">
      <Ephemera name="postmark" className="scrap-postmark"/>
      <Ephemera name={entry.place==='lake' ? 'stamp' : 'botanical'} className="scrap-footer-art"/>
    </div>
  </section>;
}

export function ArchivePage({ visit, left }) {
  if (!visit) return left ? <div className="hunt-book-copy scrap-empty">
    <p>Visit a landmark to add its sketch and notes here.</p>
  </div> : null;
  const entry=archivePlaces[visit];
  return left ? <ArchiveEvidence entry={entry}/>
    : <ArchiveStudies entry={entry}/>;
}
