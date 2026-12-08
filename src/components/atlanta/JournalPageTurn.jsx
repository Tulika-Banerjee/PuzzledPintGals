import React, { useLayoutEffect, useRef } from 'react';
import $ from 'jquery';
import '../../vendor/turn-v3';

const duration = 640;

export default function JournalPageTurn({ forward, onFinished }) {
  const overlay = useRef(null);
  const finish = useRef(onFinished);
  useLayoutEffect(() => { finish.current = onFinished; }, [onFinished]);

  useLayoutEffect(() => {
    const layer = overlay.current;
    const previous = layer.parentElement.querySelector('[data-turn-source]');
    const current = layer.parentElement.querySelector('.hunt-book-pages[aria-hidden="false"]');
    const single = window.matchMedia('(max-width: 620px)').matches;
    const book = document.createElement('div');
    const ordered = forward ? [previous, current] : [current, previous];

    // Turn.js moves its pages between wrappers. Give it decorative copies and keep React's pages intact.
    if (!single) book.append(document.createElement('div'));
    for (const spread of ordered) {
      const pages = single ? [spread] : Array.from(spread.children);
      pages.forEach((page, side) => {
        const copy = page.cloneNode(true);
        copy.removeAttribute('hidden');
        copy.removeAttribute('aria-hidden');
        copy.removeAttribute('data-turn-source');
        if (!single && side === 1) copy.setAttribute('data-right-leaf', '');
        book.append(copy);
      });
    }

    layer.inert = true;
    layer.append(book);
    const instance = $(book);
    const firstSpread = single ? 1 : 2;
    const secondSpread = single ? 2 : 4;
    const start = forward ? firstSpread : secondSpread;
    const target = forward ? secondSpread : firstSpread;
    let frame, timeout;
    try {
      instance.turn({
        display: single ? 'single' : 'double',
        page: start,
        width: layer.clientWidth,
        height: layer.clientHeight,
        gradients: true,
        elevation: 26,
        duration,
        programmatic: true,
      });
      layer.dataset.ready = '';
      instance.on('turned.journal', () => finish.current());
      frame = requestAnimationFrame(() => instance.turn('page', target));
      timeout = setTimeout(() => finish.current(), duration + 550);
    } catch {
      frame = requestAnimationFrame(() => finish.current());
    }
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timeout);
      instance.off('.journal');
      if (instance.data('done')) instance.turn('stop');
      instance.remove();
      delete layer.dataset.ready;
    };
  }, [forward]);

  return <div className="hunt-book-motion" ref={overlay} aria-hidden="true"/>;
}
