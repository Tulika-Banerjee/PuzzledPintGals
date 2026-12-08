import React, { useId, useLayoutEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import CalendarDialog from '../CalendarDialog';
import { giftStops } from './cityBonus';
import { ArchivePage, GiftTally, HuntJournalRules, ParchmentClue } from './ScrapbookPages';
import JournalPageTurn from './JournalPageTurn';

const bookmarks = [
  { id:'clues', label:'Hunt' },
  { id:'archive', label:'Archive notes' },
];

function CluesPage({ left, solved, testing, onVisit, onRetry, interactive }) {
  if (left) return <div className="hunt-book-copy scrap-hunt-index">
    {Number.isInteger(solved)
      ? <GiftTally solved={solved}/>
      : solved===null ? <p role={interactive ? 'status' : undefined}>Loading your hunt progress…</p>
      : <p>Your hunt progress couldn’t load. {interactive && <button type="button" onClick={onRetry}>Try again</button>}</p>}
    <HuntJournalRules/>
    {testing && interactive && <div className="hunt-book-testing">{giftStops.map(({id})=>
      <button key={id} type="button" className="walk-button" onClick={()=>onVisit(id)}>Test gift {id}</button>
    )}</div>}
  </div>;

  return <div className="hunt-book-copy scrap-hunt-clues">
    {Number.isInteger(solved) && giftStops.slice(0,solved+1).map(({id,clue})=><ParchmentClue key={id} text={clue}/>)}
  </div>;
}

export default function CityHuntJournal({ solved, visited, testing, onVisit, onRetry, onClose }) {
  const id=useId();
  const tabs=useRef([]);
  const pages=useRef(null);
  const paper=useRef(null);
  const [view,setView]=useState({section:'clues',spread:0});
  const [turn,setTurn]=useState(null);
  const spreads=Math.max(1,visited.length);
  const bookPages=[{section:'clues',spread:0},...Array.from({length:spreads},(_,spread)=>({section:'archive',spread}))];

  useLayoutEffect(()=>{
    const reading=pages.current;
    const spread=paper.current;
    const book=reading.parentElement;
    const dialog=book.closest('dialog');
    const bookmarks=reading.previousElementSibling;
    const pagination=reading.nextElementSibling;
    function fitSpread() {
      const frame=getComputedStyle(dialog);
      const footerHeight=pagination ? pagination.offsetHeight+parseFloat(getComputedStyle(pagination).marginTop) : 0;
      const available=parseFloat(frame.maxHeight)-parseFloat(frame.paddingTop)-parseFloat(frame.paddingBottom)
        -bookmarks.offsetHeight-footerHeight-parseFloat(getComputedStyle(reading).paddingBottom);
      const height=spread.offsetHeight;
      const scale=Math.min(1,Math.max(1,available-2)/Math.max(1,height));
      reading.style.setProperty('--journal-fit-height',`${Math.ceil(height*scale)}px`);
      spread.style.setProperty('--journal-fit-scale',scale);
      book.style.setProperty('--journal-fit-inset',`${spread.offsetWidth*(1-scale)/2}px`);
    }
    const observer=new ResizeObserver(fitSpread);
    for (const element of [dialog, spread, bookmarks, pagination]) {
      if (element) observer.observe(element);
    }
    window.addEventListener('resize',fitSpread);
    fitSpread();
    return ()=>{
      observer.disconnect();
      window.removeEventListener('resize',fitSpread);
    };
  },[spreads]);

  function flip(next, forward) {
    if (turn || (next.section===view.section && next.spread===view.spread)) return;
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setTurn({previous:view,forward});
    }
    setView(next);
  }

  function choose(section) {
    if (view.section!==section) flip({section,spread:view.spread},section==='archive');
  }

  function pageContent(page, side, interactive=false) {
    const left=side===0;
    return page.section==='clues'
      ? <CluesPage left={left} {...{solved,testing,onVisit,onRetry,interactive}}/>
      : <ArchivePage visit={visited[page.spread]} left={left}/>;
  }

  return <CalendarDialog label="Gift hunt journal" className="walk-conversation walk-journal-dialog" onClose={onClose}>
    <button className="gallery-close" type="button" onClick={onClose} aria-label="Close gift hunt journal"><X aria-hidden="true"/></button>
    <div className="hunt-book">
      <div className="hunt-bookmarks" role="tablist" aria-label="Journal sections" onKeyDown={event=>{
        const key=event.key;
        if (!['ArrowLeft','ArrowRight','Home','End'].includes(key)) return;
        event.preventDefault();
        if (turn) return;
        const index=key==='Home' ? 0 : key==='End' ? 1 : Number(view.section==='clues');
        tabs.current[index]?.focus();
        choose(bookmarks[index].id);
      }}>
        {bookmarks.map(({id:section,label},index)=><button key={section} type="button" role="tab" id={`${id}-${section}`}
          ref={node=>{tabs.current[index]=node;}} aria-selected={view.section===section}
          data-taped={section==='archive' && view.section==='archive' && view.spread===0 && visited.length>0 ? '' : undefined}
          aria-controls={`${id}-pages`} tabIndex={view.section===section ? 0 : -1} onClick={()=>choose(section)}>{label}</button>)}
      </div>
      <div className="hunt-book-reading" ref={pages} role="tabpanel" id={`${id}-pages`} aria-labelledby={`${id}-${view.section}`}>
        <div className="hunt-book-spread" ref={paper}>
          {bookPages.map(page=>{
            const active=page.section===view.section && (page.section==='clues' || page.spread===view.spread);
            const from=turn?.previous;
            const outgoing=from?.section===page.section && from.spread===page.spread;
            return <div className="hunt-book-pages" key={`${page.section}-${page.spread}`}
              data-turn-source={outgoing ? '' : undefined} hidden={!active} aria-hidden={!active}>
              <div className="hunt-book-leaf">{pageContent(page,0,active)}</div>
              <div className="hunt-book-leaf">{pageContent(page,1,active)}</div>
            </div>;
          })}
          {turn && <JournalPageTurn forward={turn.forward} onFinished={()=>setTurn(null)}/>}
        </div>
      </div>
      {spreads>1 && <nav className="hunt-book-pagination" aria-label="Archive pages" aria-hidden={view.section!=='archive'}>
        <button type="button" disabled={!view.spread} onClick={()=>flip({...view,spread:view.spread-1},false)} aria-label="Previous archive pages"><ChevronLeft aria-hidden="true"/></button>
        <span>Spread {view.spread+1} of {spreads}</span>
        <button type="button" disabled={view.spread===spreads-1} onClick={()=>flip({...view,spread:view.spread+1},true)} aria-label="Next archive pages"><ChevronRight aria-hidden="true"/></button>
      </nav>}
    </div>
  </CalendarDialog>;
}
