import { segmentRange } from './atlantaWalk.js';

export const museumGalleries = [
  { slug:'upasana', friend:'Upasana', name:'The Proof Is in the Pudding', accent:'#a95851', side:-1, z:-3.65 },
  { slug:'ramyani', friend:'Ramyani', name:'The Espresso Archive', accent:'#94634a', side:1, z:-3.65 },
  { slug:'priya', friend:'Priya', name:'A Beagle’s-Eye View', accent:'#587586', side:-1, z:-11.55 },
  { slug:'savani', friend:'Savani', name:'The Grey Matter Gallery', accent:'#856388', side:1, z:-11.55 },
  { slug:'shreya', friend:'Shreya', name:'Between a Rock and a Good Memory', accent:'#477467', side:-1, z:-19.45 },
];

export const corridorHalf = 1.91;
export const corridorEnds = [-23.45,2.75];
export const museumExitZ = corridorEnds[1] + .42;
export const roomHalf = 3.46;
export const roomOuter = 8.69;
export const portalHalf = 1.24;
export const wallHeight = 4.15;
export const roomCenter = (roomOuter+corridorHalf)/2;
export const benches = [
  { x:-1.04, z:.31, yaw:Math.PI/2, long:1.60, short:.44 },
  { x:1.13, z:-22.43, yaw:Math.PI, long:1.60, short:.44 },
  ...museumGalleries.map(({side,z})=>({ x:side*5.16,z,yaw:-side*Math.PI/2,long:1.60,short:.44 })),
];
export const plants = [
  [-1.42,1.68],[1.38,1.73],[-1.43,-22.49],
  ...museumGalleries.flatMap(({side,z})=>[[side*2.59,z+2.80],[side*2.59,z-2.80]]),
];

function includesPoint([left,right,front,back],x,z) {
  return x>=left && x<=right && z>=front && z<=back;
}

const interior=[[-corridorHalf+.18,corridorHalf-.18,corridorEnds[0]+.20,corridorEnds[1]-.10],
  [-.86,.86,corridorEnds[1]-.24,museumExitZ+.15],
  ...museumGalleries.flatMap(({side,z})=>{
    const x1=Math.min(side*(corridorHalf+.05),side*(roomOuter-.21));
    const x2=Math.max(side*(corridorHalf+.05),side*(roomOuter-.21));
    const doorX1=Math.min(side*(corridorHalf-.22),side*(corridorHalf+.10));
    const doorX2=Math.max(side*(corridorHalf-.22),side*(corridorHalf+.10));
    return [[x1,x2,z-roomHalf+.22,z+roomHalf-.22],
      [doorX1,doorX2,z-portalHalf+.19,z+portalHalf-.19]];
  }),
];
const furniture=[
  ...benches.map(({x,z,yaw,long,short})=>{
    const sideways=Math.abs(Math.sin(yaw))>.9;
    const dx=(sideways?short:long)/2+.16, dz=(sideways?long:short)/2+.16;
    return [x-dx,x+dx,z-dz,z+dz];
  }),
  ...plants.map(([x,z])=>[x-.34,x+.34,z-.34,z+.34]),
];

export function museumWalkable(x,z,includeFurniture = true) {
  return interior.some(box=>includesPoint(box,x,z)) &&
    (!includeFurniture || !furniture.some(box=>includesPoint(box,x,z)));
}

export function museumCanCross(a,b,includeFurniture = true) {
  if (includeFurniture && furniture.some(box=>segmentRange(a,b,box))) return false;
  const covered=interior.map(box=>segmentRange(a,b,box)).filter(Boolean).sort((first,next)=>first[0]-next[0]);
  let end=0;
  for(const [from,to] of covered) {
    if (from>end+1e-8) return false;
    end=Math.max(end,to);
    if(end>=1-1e-8) return true;
  }
  return false;
}

export function museumRoomAt(x,z) {
  return museumGalleries.find(room=>room.side*x>corridorHalf && Math.abs(room.z-z)<roomHalf) ?? null;
}

export function museumExhibitSlots(room) {
  const {side,z}=room;
  const offsets=[-2.53,-.844,.844,2.53];
  return [1.42,2.84].flatMap(y=>[
    ...offsets.map(offset=>({ at:[side*(roomOuter-.13),y,z+offset], rotation:-side*Math.PI/2 })),
    ...offsets.map(offset=>({ at:[side*roomCenter+offset,y,z-roomHalf+.12], rotation:0 })),
    ...offsets.map(offset=>({ at:[side*roomCenter+offset,y,z+roomHalf-.12], rotation:Math.PI })),
  ]).concat({ at:[side*(corridorHalf+.12),1.54,z+2.58], rotation:side*Math.PI/2 });
}

export function unlockedMuseumPhotos(entries, assets, localLayout, base, crops) {
  const unique=new Map();
  if (!Array.isArray(entries)) return [];
  for(const row of entries){
    const {day,sourceDay}=row ?? {};
    if (!Number.isInteger(day) || day<1 || day>24 || unique.has(day)) continue;
    const slot=sourceDay ?? localLayout?.order?.[day-1] ?? day;
    if (!Number.isInteger(slot) || slot<1 || slot>24) continue;
    const path=assets?.[slot];
    if (typeof path!=='string' || !path) continue;
    unique.set(day,{day,sourceDay:slot,url:base+path,crop:crops[path]});
  }
  return [...unique.values()].sort((a,b)=>a.day-b.day);
}
