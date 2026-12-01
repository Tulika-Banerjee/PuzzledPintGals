import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowRight } from 'lucide-react';

const displacement = 36;

function makeBevelMap(width, height) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const pixels = ctx.createImageData(width, height);
  const radius = height / 2;
  const halfRun = Math.max(0, width / 2 - radius);
  const bevel = Math.min(13, radius / 2);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + .5 - width / 2;
      const dy = y + .5 - radius;
      const normalX = dx - Math.max(-halfRun, Math.min(halfRun, dx));
      const distance = Math.hypot(normalX, dy);
      const depth = Math.max(0, radius - distance);
      const bend = Math.max(0, 1 - depth / bevel) ** 1.45;
      const shift = distance ? 255 * .45 * bend / distance : 0;
      const index = 4 * (y * width + x);
      pixels.data[index] = 127.5 + normalX * shift;
      pixels.data[index + 1] = 127.5 + dy * shift;
      pixels.data[index + 3] = 255;
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

export default function EntryGlassButton({ ready, onEnter }) {
  const button = useRef(null);
  const filterId = useId();
  const [map, setMap] = useState(null);

  useEffect(() => {
    // Chromium can apply an SVG displacement filter to the live backdrop.
    if (!CSS.supports('-webkit-app-region', 'drag')) return;
    const element = button.current;
    let width = 0;
    let height = 0;
    const observer = new ResizeObserver(() => {
      if (width === element.offsetWidth && height === element.offsetHeight) return;
      width = element.offsetWidth;
      height = element.offsetHeight;
      if (!width || !height) return;
      const image = makeBevelMap(width, height);
      if (image) setMap({ width, height, image });
    });
    observer.observe(element, { box:'border-box' });
    return () => observer.disconnect();
  }, []);

  function moveHighlight(event) {
    const element = event.currentTarget;
    const rect = element.getBoundingClientRect();
    element.style.setProperty('--glass-x', `${(event.clientX - rect.left) / rect.width * 100}%`);
    element.style.setProperty('--glass-y', `${(event.clientY - rect.top) / rect.height * 100}%`);
  }

  return (
    <button ref={button} className="atlanta-enter" type="button" data-advent-cue="none" onClick={onEnter} disabled={!ready}
      onPointerEnter={moveHighlight} onPointerMove={moveHighlight} onPointerDown={moveHighlight}
      style={map ? { '--glass-refraction': `url("#${filterId}")` } : undefined}>
      {map && (
        <svg className="atlanta-glass-definitions" width="0" height="0" aria-hidden="true">
          <defs>
            <filter id={filterId} x="0%" y="0%" width="100%" height="100%" colorInterpolationFilters="sRGB">
              <feImage href={map.image} x="0" y="0" width={map.width} height={map.height} result="bevel"/>
              <feDisplacementMap in="SourceGraphic" in2="bevel" scale={displacement} xChannelSelector="R" yChannelSelector="G"/>
            </filter>
          </defs>
        </svg>
      )}
      <span className="atlanta-enter-lens" data-refracts={map ? '' : undefined} aria-hidden="true"/>
      <span className="atlanta-enter-label">
        {ready ? 'Enter the Magic' : 'Loading the snow globe…'}
        {ready && <ArrowRight size={18} aria-hidden="true"/>}
      </span>
    </button>
  );
}
