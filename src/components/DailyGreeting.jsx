import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { dailyGreetingFor, readGreetingPreviewDate } from '../data/dailyGreetings';

const MINUTE = 60_000;

export default function DailyGreeting({ friend, testing, headingRef }) {
  const previewValue = testing ? new URLSearchParams(location.search).get('greetingDate') : null;
  const [greeting, setGreeting] = useState(() => dailyGreetingFor(friend, readGreetingPreviewDate(previewValue)));
  const wrapper = useRef(null);
  const copy = useRef(null);

  useLayoutEffect(() => {
    const container = wrapper.current;
    const text = copy.current;
    let active = true;
    function fit() {
      if (!active || !container.clientWidth) return;
      const preferred = parseFloat(getComputedStyle(container).fontSize);
      const available = container.clientWidth - 2;
      function measure(size) {
        text.style.fontSize = `${size}px`;
        return text.offsetWidth;
      }
      if (measure(preferred) <= available) return;
      let low = 0;
      let high = preferred;
      while (high - low > 0.1) {
        const size = (low + high) / 2;
        if (measure(size) <= available) low = size;
        else high = size;
      }
      text.style.fontSize = `${low}px`;
    }
    fit();
    let width = container.clientWidth;
    const resize = new ResizeObserver(() => {
      if (container.clientWidth === width) return;
      width = container.clientWidth;
      fit();
    });
    resize.observe(container);
    document.fonts?.ready.then(fit);
    return () => { active = false; resize.disconnect(); };
  }, [greeting]);

  useEffect(() => {
    const previewDate = readGreetingPreviewDate(previewValue);
    let timer;

    function refresh() {
      const now = previewDate ?? new Date();
      setGreeting(dailyGreetingFor(friend, now));
      clearTimeout(timer);
      // Eastern midnight falls on a UTC minute boundary, including across DST.
      if (!previewDate) timer = setTimeout(refresh, MINUTE - now.getTime() % MINUTE);
    }

    refresh();
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', refresh);
    };
  }, [friend, previewValue]);

  return (
    <div className="calendar-greeting" ref={wrapper}>
      <h1 ref={headingRef} tabIndex={-1} aria-live="polite">
        <span ref={copy} key={greeting} className="calendar-greeting-copy">{greeting}</span>
      </h1>
    </div>
  );
}
