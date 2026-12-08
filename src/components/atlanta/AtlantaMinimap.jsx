import React, { useEffect, useId, useRef, useState } from 'react';
import { Bike, Eye, EyeOff, LocateFixed, Map as MapIcon, MapPin, Menu, Minus, Plus } from 'lucide-react';
import { crossingWidth, footways, footwayWidth, pedestrianSurface, plazas, roadEnds, sidewalkWidth, streets } from './streetPlan';
import { aquariumSite, cafeSite, destinations, museumSite, ponceSite } from './atlantaWalk';
import { bulletinSite } from './cityBulletinData';
import WalkIconButton from './WalkIconButton';
import { nearestPavedPoint, scooterSite } from './streetLife';

const siteLabels = Object.fromEntries([...destinations,museumSite,aquariumSite,cafeSite,ponceSite,bulletinSite,scooterSite].map(site => [site.id,site.label]));
const zoomLevels = [1,1.55,2.35,3.4];
const mapSize = 4.96;
const clamp = (value, min, max) => Math.max(min,Math.min(max,value));

function Street({ street }) {
  const { axis, center, from, to, width } = street;
  const horizontal = axis === 'x';
  const shape = padding => horizontal
    ? { x: from, y: center - width / 2 - padding, width: to - from, height: width + padding * 2 }
    : { x: center - width / 2 - padding, y: from, width: width + padding * 2, height: to - from };
  return <g>
    <rect {...shape(sidewalkWidth)} fill="#839080"/>
    <rect {...shape(0)} fill="#425663"/>
    {street.crossings.map(position => <rect key={position} fill="#9eaa9a" {...(horizontal
      ? { x: position - crossingWidth / 2, y: center - width / 2, width: crossingWidth, height: width }
      : { x: center - width / 2, y: position - crossingWidth / 2, width, height: crossingWidth })}/>)}
  </g>;
}

export default function AtlantaMinimap({ explorer, onPin, onScooters, view, aerial, onAerial, controls }) {
  const [expanded, setExpanded] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const panelId = useId();
  const menuId = useId();
  const menuButton = useRef(null);
  const [notice, setNotice] = useState('');
  const [cursor, setCursor] = useState(null);
  const [zoom, setZoom] = useState(0);
  const [center, setCenter] = useState(null);
  const drag = useRef(null);
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(''), 2600);
    return () => clearTimeout(timer);
  }, [notice]);
  const { x, z, yaw, path, target, sites } = view;
  const extent = mapSize / zoomLevels[zoom];
  const edge = (mapSize - extent) / 2;
  const [centerX,centerZ] = (center ?? [x,z]).map(value => clamp(value,-edge,edge));
  function changeZoom(step) {
    setZoom(current => clamp(current + step,0,zoomLevels.length - 1));
  }
  function setPinAt(x, z) {
    const map = explorer.current.cityMap?.map;
    if (!map) return;
    const pin = nearestPavedPoint(x, z, map.walkable, pedestrianSurface);
    if (pin) { onPin(pin); setNotice(''); }
    else setNotice('Pick a spot along a street or sidewalk.');
  }
  function clickMap(event) {
    if (drag.current?.moved) { drag.current = null; return; }
    const matrix = event.currentTarget.getScreenCTM();
    if (!matrix) return;
    const point = new DOMPoint(event.clientX,event.clientY).matrixTransform(matrix.inverse());
    setPinAt(point.x, point.y);
    event.currentTarget.blur();
  }
  function startPan(event) {
    if (!zoom || event.button !== 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    drag.current = { id:event.pointerId, x:event.clientX, y:event.clientY, centerX, centerZ, scale:extent / box.width, moved:false };
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function pan(event) {
    const gesture = drag.current;
    if (!gesture || gesture.id !== event.pointerId || !event.buttons) return;
    const dx = event.clientX - gesture.x, dy = event.clientY - gesture.y;
    if (!gesture.moved && Math.hypot(dx,dy) < 5) return;
    gesture.moved = true;
    setCenter([clamp(gesture.centerX - dx * gesture.scale,-edge,edge),clamp(gesture.centerZ - dy * gesture.scale,-edge,edge)]);
  }
  function moveCursor(event) {
    const offsets = { ArrowUp: [0,-1], ArrowDown: [0,1], ArrowLeft: [-1,0], ArrowRight: [1,0] };
    const direction = offsets[event.key];
    const [cx,cz] = cursor ?? [x,z];
    if (!direction && event.key !== 'Enter') return;
    event.preventDefault();
    event.stopPropagation();
    if (direction) {
      const point = [cx + direction[0] * .085,cz + direction[1] * .085].map(value => clamp(value,-2.41,2.41));
      setCursor(point);
      if (zoom && Math.max(Math.abs(point[0]-centerX),Math.abs(point[1]-centerZ)) > extent*.44) setCenter(point);
    }
    else setPinAt(cx, cz);
  }
  return <section className="atlanta-utility walk-map" aria-label="Atlanta view controls" onKeyDown={event => {
    if (!menuOpen || event.key !== 'Escape' || event.defaultPrevented) return;
    setMenuOpen(false);
    menuButton.current.querySelector('button').focus();
  }}>
    <div className="walk-map-menu-toggle" ref={menuButton}>
      <WalkIconButton icon={Menu} label="View and audio menu" aria-expanded={menuOpen} aria-controls={menuId}
        onClick={() => setMenuOpen(open => !open)}/>
    </div>
    <div id={menuId} className="walk-map-menu" data-open={menuOpen}>
      {expanded && <div id={panelId} className="walk-map-panel">
        <svg viewBox={`${centerX-extent/2} ${centerZ-extent/2} ${extent} ${extent}`} aria-label="Snow globe street layout. Use the arrow keys to move the crosshair and Enter to set a pin."
          tabIndex={0} onFocus={() => setCursor([x,z])} onBlur={() => setCursor(null)}
          onPointerDown={startPan} onPointerMove={pan} onPointerCancel={() => { drag.current = null; }}
          onClick={clickMap} onKeyDown={moveCursor} className={`walk-map-svg${zoom ? ' is-zoomed' : ''}`}>
          <circle r="2.42" fill="#203b42" stroke="#628077" strokeWidth=".025"/>
          <ellipse cx="1.23" cy="1.56" rx=".48" ry=".22" fill="#54767a"/>
          {plazas.map(([left,right,front,back]) => <rect key={left} x={left} y={front} width={right-left} height={back-front} fill="#6b846f"/>)}
          {footways.map(([a,b]) => <line key={a.join(',') + '/' + b.join(',')} x1={a[0]} y1={a[1]} x2={b[0]} y2={b[1]}
            stroke="#6b846f" strokeLinecap="round" strokeWidth={footwayWidth}/>)}
          {streets.map(street => <Street street={street} key={street.id}/>)}
          {roadEnds.map(({street,side,rect:[a,b,c,d]}) => <rect key={street.id+side}
            x={a} y={c} width={b-a} height={d-c} fill="#909b86"/>)}
          {sites && Object.entries(sites).map(([id,{ door }]) => <circle key={id} cx={door[0]} cy={door[1]}
            r={id === 'scooters' ? '.067' : '.045'} fill={id === 'scooters' ? '#b2db6f' : '#e5dbc0'}><title>{siteLabels[id]}</title></circle>)}
          <g fontSize=".18" fill="#f0dab1" paintOrder="stroke" stroke="#203b42" strokeWidth=".03">
            <text x="-.71" y="-1.72">Tech Tower</text>
            <text x="-.19" y=".51">Fox</text>
            <text x="-1.19" y="1.765">Aquarium</text>
            <text x=".26" y="1.40">Café</text>
            <text x="1.64" y=".59">High</text>
            <text x=".77" y="1.85">Piedmont Park</text>
          </g>
          {path?.length > 1 && <polyline points={path.map(point => point.join(',')).join(' ')} fill="none"
            stroke="#ffc77e" strokeWidth=".04" strokeDasharray=".075 .045" strokeLinecap="round" strokeLinejoin="round"/>}
          {target && <circle cx={target[0]} cy={target[1]} r=".086" stroke="#ffe6a8" strokeWidth=".027" fill="none"/>}
          <g transform={`translate(${x} ${z}) rotate(${yaw * 180 / Math.PI})`}>
            <path d="M 0,-.14 L .086,.102 L 0,.063 L -.086,.102 Z" fill="#fff9e8" stroke="#15222f" strokeWidth=".025"/>
          </g>
          <text x={centerX+extent*.34} y={centerZ-extent*.36} fontSize={extent*.042} fill="#f0dab1">N →</text>
          {cursor && <path d={`M ${cursor[0]-.11},${cursor[1]} h .22 M ${cursor[0]},${cursor[1]-.11} v .22`}
            stroke="#fff9e8" strokeWidth=".024"/>}
        </svg>
        <div className="walk-map-caption">
          <span><MapPin size={12} aria-hidden="true"/> Tap a sidewalk</span>
          <button type="button" title={scooterSite.label} aria-label="Route to Lime scooter stand" onClick={onScooters}><Bike size={17}/></button>
        </div>
        <div className="walk-map-zoom" role="group" aria-label="Map zoom">
          <button type="button" aria-label="Zoom out" disabled={!zoom} onClick={() => changeZoom(-1)}><Minus size={15}/></button>
          <button type="button" aria-label="Center map on you" disabled={!center} onClick={() => setCenter(null)}><LocateFixed size={14}/></button>
          <button type="button" aria-label="Zoom in" disabled={zoom === zoomLevels.length-1} onClick={() => changeZoom(1)}><Plus size={15}/></button>
        </div>
        {notice && <p className="walk-map-message" role="status">{notice}</p>}
      </div>}
      <div className="walk-map-controls">
        <WalkIconButton icon={aerial ? EyeOff : Eye} label={aerial ? 'Street view' : 'Bird’s-eye view'}
          aria-pressed={aerial} onClick={() => onAerial(!aerial)}/>
        <WalkIconButton icon={MapIcon} label="Atlanta map" aria-expanded={expanded} aria-controls={expanded ? panelId : undefined}
          onClick={() => setExpanded(!expanded)}/>
      </div>
      {controls}
    </div>
  </section>;
}
