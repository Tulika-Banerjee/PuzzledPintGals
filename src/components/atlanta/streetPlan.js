import { segmentRange } from './atlantaWalk.js';
import { museumRampFoot, museumRampTop } from './cityLayout.js';

// Coordinates are laid out for the globe's compact blocks. Street names
// identify the real landmark approaches, not full-size navigation directions.
export const sidewalkWidth = .048;
export const crossingWidth = .076;
export const streets = [
  { id:'peachtree', label:'Peachtree St NE', axis:'x', center:.936, from:-2.02, to:2.02, width:.146,
    crossings:[-1.73,-1.55,-1.42,-1.15,-.40,-.181,.014,.321,.477,.749,.907,1.325,1.545,1.80] },
  { id:'ponce', label:'Ponce de Leon Ave NE', axis:'z', center:-.085, from:.73, to:1.55, width:.090,
    crossings:[.80,1.07,1.39] },
  { id:'sixteenth', label:'16th St NE', axis:'z', center:1.43, from:.74, to:1.206, width:.087,
    crossings:[.81,1.062,1.147] },
  { id:'fowler', label:'Fowler St NW', axis:'x', center:-.756, from:.39, to:1.55, width:.082,
    crossings:[.47,.87,1.20,1.43] },
  { id:'tenth', label:'10th St NW', axis:'z', center:1.43, from:-1.10, to:-.315, width:.082,
    crossings:[-.916,-.85,-.654,-.40] },
  { id:'northside', label:'Northside Dr NW', axis:'z', center:-1.77, from:-1.58, to:-.34, width:.093,
    crossings:[-1.36,-.98,-.52,-.42] },
  { id:'andrew', label:'Andrew Young Intl Blvd NW', axis:'x', center:-1.066, from:-1.92, to:-.39, width:.082,
    crossings:[-1.65,-1.29,-.94,-.54] },
  { id:'luckie', label:'Luckie St NW', axis:'z', center:-1.486, from:.217, to:1.429, width:.084,
    crossings:[.275,.795,1.059,1.345] },
  { id:'baker', label:'Baker St NW', axis:'x', center:1.429, from:-1.486, to:.28, width:.090,
    crossings:[-1.404,-1.17,-.823,-.439,-.176,.005,.14] },
  { id:'spring', label:'Spring St NW', axis:'z', center:.396, from:-.756, to:.936, width:.092,
    crossings:[-.695,-.48,-.216,.216,.395,.72,.806] },
  { id:'fifth', label:'5th St NW', axis:'x', center:.313, from:.396, to:1.275, width:.085,
    crossings:[.475,.655,.751,.907,1.20] },
  { id:'westpeachtree', label:'West Peachtree St NW', axis:'z', center:.828, from:.313, to:.936, width:.084,
    crossings:[.393,.550,.705,.804] },
];

export const plazas = [
  [-.37,.41,1.04,1.65],  // plaza beside Baker Street
  [-.295,.256,-2.035,-1.77], // Tech Tower forecourt
  [-.018,.295,.647,.865], // Fox Theatre frontage
  [.65,1.28,-.935,-.815], // McCamish forecourt
  [1.52,2.21,.80,1.045], // arts district plaza
  [-1.24,-.39,1.480,1.614], // Georgia Aquarium forecourt
  [.414,.614,1.326,1.565], // Café Intermezzo terrace
];

// These paved approaches join the curb network to the named entrances.
// Their geometry and traversal surface share the same centerlines.
export const footwayWidth=.058;
const approaches={
  museum: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [1.728, 1.056], [1.776, 1.056], [1.776, 1.008], [1.776, 0.816], [1.92, 0.816], museumRampFoot, museumRampTop],
  fox: [[0.14, 1.64], [0, 1.64], [0, 0.768], [0, 0.72], [0, 0.672], [0.1, 0.6]],
  tech: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [0.432, 1.056], [0.48, 1.056], [0.48, 1.008], [0.48, 0.864], [0.48, 0.216], [0.288, 0.216], [0.288, -0.432], [0.288, -0.624], [0.288, -0.72], [0.384, -0.72], [0.288, -1.728], [0.24, -1.776], [0.192, -1.776], [-0.08, -1.82]],
  bank: [[0.14, 1.64], [0.14, 1.392], [-0.048, 1.392], [-0.096, 1.392], [-0.144, 1.392], [-0.144, 1.344], [-0.384, 1.344], [-0.384, 1.008], [-0.384, 0.864], [-0.432, 0.864], [-0.432, 0.828], [-0.624, 0.816], [-0.624, 0.24], [-0.576, 0.24], [-0.576, -0.24]],
  stadium: [[0.14, 1.64], [0.14, 1.392], [-0.048, 1.392], [-0.096, 1.392], [-0.144, 1.392], [-0.144, 1.344], [-0.384, 1.344], [-0.384, 1.008], [-0.384, 0.864], [-0.432, 0.864], [-0.432, 0.828], [-0.624, 0.816], [-0.624, 0.24], [-0.576, 0.24], [-0.576, -0.576], [-0.576, -0.672], [-0.672, -0.672], [-0.672, -0.99], [-0.94, -0.99]],
  atlantic: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [1.92, 1.056], [2.256, 0.48], [2.256, -0.528]],
  mccamish: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [0.432, 1.056], [0.48, 1.056], [0.48, 1.008], [0.48, 0.864], [0.528, 0.864], [0.528, 0.816], [0.816, 0.816], [0.8716, -0.897]],
  peachtree: [[0.14, 1.64], [0.14, 1.392], [-0.048, 1.392], [-0.096, 1.392], [-0.288, 1.392], [-0.288, 1.2], [-0.432, 1.2], [-0.432, 0.864], [-0.432, 0.816], [-0.72, 0.816], [-1.536, 0.816], [-1.56, 0.2]],
  westin: [[0.14, 1.64], [0.14, 1.392], [-0.048, 1.392], [-0.096, 1.392], [-0.288, 1.392], [-0.288, 1.2], [-0.432, 1.2], [-0.432, 0.864], [-0.432, 0.816], [-0.72, 0.816], [-1.92, 0.816], [-1.92, 0], [-1.884, 0], [-1.884, -0.336], [-1.824, -0.336], [-1.824, -0.384], [-1.68, -0.384], [-1.68, -0.48], [-1.68, -0.96], [-1.68, -1.008], [-1.632, -1.008], [-1.44, -1.008], [-1.4, -0.976]],
  market: [[0,.72],[-.19,.72],[-.30,.681],[-.353,.667]],
  park: [[0.14, 1.64], [0.864, 1.632], [0.949, 1.601]],
  aquarium: [[-.823,1.470],[-.823,1.560],[-.80,1.581]],
  cafe: [[.384,1.64],[.388,1.493],[.403,1.493]],
  promenade: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [0.432, 1.056], [0.528, 1.056], [0.528, 0.96], [0.528, 0.864], [0.528, 0.816], [0.816, 0.816], [1.344, 0.816], [1.344, 0.72], [1.392, 0.72], [1.632, 0.72], [1.632, 0.672], [1.632, 0.24], [1.68, 0.24], [1.68, 0.02], [1.78, 0.02]],
  symphony: [[0.14, 1.64], [0.384, 1.64], [0.384, 1.104], [0.384, 1.056], [1.344, 1.056], [1.392, 1.248], [1.488, 1.248], [1.53, 1.26]],
  truist: [[0.14, 1.64], [0.14, 1.392], [-0.048, 1.392], [-0.096, 1.392], [-0.288, 1.392], [-0.288, 1.2], [-0.432, 1.2], [-0.432, 0.864], [-0.432, 0.816], [-0.624, 0.816], [-0.624, 0.48], [-0.624, 0.24], [-0.864, 0.24], [-0.864, -0.18], [-0.92, -0.18]],
};

export const entrancePoints=Object.fromEntries(Object.entries(approaches).map(([id,points])=>[id,points.at(-1)]));
const edges=new Map();
for(const points of Object.values(approaches)) {
  for(let i=1;i<points.length;i++) {
    const a=points[i-1],b=points[i];
    edges.set([a.join(','),b.join(',')].sort().join('|'),[a,b]);
  }
}
export const footways=[...edges.values()];

function alongFootway(x,z) {
  for(const [[ax,az],[bx,bz]] of footways) {
    const dx=bx-ax,dz=bz-az;
    const t=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));
    if(Math.hypot(x-ax-t*dx,z-az-t*dz)<=footwayWidth/2) return true;
  }
  return false;
}

export const streetCorners = [
  { at:[-.16,1.046], signs:['Peachtree St NE','Ponce de Leon Ave NE'], signal:true },
  { at:[1.355,1.04], signs:['Peachtree St NE','16th St NE'], signal:true },
  { at:[1.36,-.844], signs:['Fowler St NW','10th St NW'], signal:true },
  { at:[-1.69,-1.15], signs:['Northside Dr NW','Andrew Young Intl Blvd NW'], signal:true },
  { at:[-1.558,1.033], signs:['Peachtree St NE','Luckie St NW'], signal:false },
  { at:[-.156,1.492], signs:['Baker St NW','Ponce de Leon Ave NE'], signal:false },
  { at:[.478,-.681], signs:['Fowler St NW','Spring St NW'], signal:false },
  { at:[.326,.837], signs:['Peachtree St NE','Spring St NW'], signal:false },
  { at:[.453,.237], signs:['5th St NW','Spring St NW'], signal:false },
  { at:[.898,.410], signs:['5th St NW','West Peachtree St NW'], signal:false },
].filter(({at}) => hasCurbClearance(at));

export const shelters = [
  { at:[-.69,1.086], street:'PEACHTREE ST NE', toward:'MIDTOWN' },
  { at:[.55,-.862], street:'FOWLER ST NW', toward:'GEORGIA TECH' },
];

export const litterBins = [
  [-.86,1.014],[-.43,1.026],[.40,1.033],[1.18,1.024],
  [.62,-.829],[1.25,-.82],[-1.57,-1.127],[1.69,.805],
  [-1.88,1.043],[-1.12,1.046],[.32,.848],[1.02,.852],[1.945,1.035],[-.30,1.23],[-.26,-2.010],
];

export const streetFixtures = [
  { type:'hydrant', at:[-.74,.840], size:[.021,.016] },
  { type:'hydrant', at:[1.026,1.041], size:[.021,.016] },
  { type:'hydrant', at:[1.489,-.561], size:[.021,.016] },
  { type:'utility', at:[-.233,1.505], size:[.036,.022] },
  { type:'utility', at:[-1.189,-1.144], size:[.036,.022] },
  { type:'barrier', at:[-1.430,.894], size:[.072,.017] },
  ...[[-1.510,.894],[-1.478,.894],[-1.383,.894],[-1.350,.894],
    [.641,-.786],[.677,-.786],[.716,-.786],[-1.799,-1.218],[-1.799,-1.262]].map(at =>
    ({ type:'cone', at, size:[.014,.014] })),
];

export function streetPoint(street, along, across) {
  return street.axis==='x' ? [along,across] : [across,along];
}

export function streetNameWidth(label, corner = false) {
  return label.length > 22 ? (corner ? .152 : .143) : (corner ? .114 : .115);
}

export const roadEnds = streets.flatMap(street => [-1,1].flatMap(side => {
  const end = side < 0 ? street.from : street.to;
  if (streets.some(other => other.axis !== street.axis
    && street.center >= other.from && street.center <= other.to
    && Math.abs(end-other.center) <= other.width/2)) return [];
  const cap = end + side * .024;
  const edge = street.width / 2 + sidewalkWidth;
  const [a,b] = [Math.min(end,cap),Math.max(end,cap)];
  const rect = street.axis === 'x' ? [a,b,street.center-edge,street.center+edge]
    : [street.center-edge,street.center+edge,a,b];
  // The west end of Fowler doubles as the link from campus to Midtown.
  // Keep its curb treatment flush and leave the full pedestrian opening.
  const bollards = street.id === 'fowler' && side < 0 ? [] : [-.29,0,.29].map(offset =>
    streetPoint(street,end+side*.009,street.center+offset*street.width));
  return [{ street, end, side, rect, bollards }];
}));

export function onRoadway(x,z) {
  return streets.some(street => {
    const [along,across] = street.axis === 'x' ? [x,z] : [z,x];
    return along >= street.from && along <= street.to && Math.abs(across-street.center) <= street.width/2;
  });
}

function hasCurbClearance([x,z]) {
  return [-.009,.009].every(dx => [-.009,.009].every(dz => !onRoadway(x+dx,z+dz)));
}

export const roadSigns=streets.flatMap(street=>[street.from+.075,street.to-.075].flatMap((along,i)=>{
  const offset=street.center+(i ? -1 : 1)*(street.width/2+.036);
  // Keep the east Baker Street blade clear of the CNN screen.
  const at=streetPoint(street,street.id==='baker' && i ? -.025 : along,offset);
  if(!hasCurbClearance(at) || streetCorners.some(corner =>
    Math.hypot(corner.at[0]-at[0],corner.at[1]-at[1]) < (corner.signs.includes(street.label) ? .14 : .075)
  )) return [];
  return [{ at, label:street.label, rotation:street.axis==='x' ? 0 : Math.PI/2 }];
}));

export const trafficSigns = [
  { type:'stop', at:[-.154,1.151], rotation:0, road:'ponce', line:1.127 },
  { type:'stop', at:[1.493,1.031], rotation:0, road:'sixteenth', line:1.018 },
  { type:'stop', at:[-1.839,-.894], rotation:0, road:'northside', line:-.931 },
  { type:'crossing', at:[-.541,.826], rotation:-Math.PI/2 },
  { type:'crossing', at:[.589,1.027], rotation:Math.PI/2 },
  { type:'crossing', at:[1.673,.826], rotation:Math.PI/2 },
  { type:'crossing', at:[.642,-.690], rotation:-Math.PI/2 },
  { type:'crossing', at:[-1.004,1.369], rotation:Math.PI/2 },
  { type:'stop', at:[.455,.767], rotation:Math.PI, road:'spring', line:.751 },
].filter(({at}) => hasCurbClearance(at));

export const roadBarriers = streets.flatMap(street=>{
  const barriers=[];
  let along=street.from;
  const low=street.center-street.width/2;
  const high=street.center+street.width/2;
  const add=(from,to)=>{
    if(to<=from) return;
    barriers.push(street.axis==='x' ? [from,to,low,high] : [low,high,from,to]);
  };
  for(const crossing of street.crossings) {
    const left=crossing-crossingWidth/2;
    const right=crossing+crossingWidth/2;
    add(along,Math.min(street.to,left));
    along=Math.max(along,right);
  }
  add(along,street.to);
  return barriers;
});

export function pedestrianSurface(x,z) {
  let pavement = hardscape.some(([left,right,front,back]) => x>=left && x<=right && z>=front && z<=back);
  let crossing = false;
  for (const street of streets) {
    const along = street.axis==='x' ? x : z;
    const across = street.axis==='x' ? z : x;
    const offset = Math.abs(across-street.center);
    const half = street.width/2;
    if (along>=street.from && along<=street.to && offset<=half) {
      if (!street.crossings.some(position => Math.abs(along-position)<=crossingWidth/2)) return 'road';
      crossing = true;
    } else if (along>=street.from && along<=street.to && offset<=half+sidewalkWidth) {
      pavement = true;
    }
  }
  return crossing ? 'crosswalk' : pavement || alongFootway(x,z) ? 'sidewalk' : 'open';
}

const hardscape = [...plazas,...roadEnds.map(({rect}) => rect)];
const pavedRects=[...hardscape,...streets.flatMap(street=>{
  const half=street.width/2;
  const rect=(a,b,c,d)=>street.axis==='x' ? [a,b,c,d] : [c,d,a,b];
  return [
    rect(street.from,street.to,street.center-half-sidewalkWidth,street.center-half),
    rect(street.from,street.to,street.center+half,street.center+half+sidewalkWidth),
    ...street.crossings.map(crossing=>rect(
      Math.max(street.from,crossing-crossingWidth/2),Math.min(street.to,crossing+crossingWidth/2),
      street.center-half,street.center+half)),
  ];
})];

function circularRange(a,b,x,z,r) {
  const dx=b[0]-a[0],dz=b[1]-a[1];
  const ox=a[0]-x,oz=a[1]-z;
  const length=dx*dx+dz*dz;
  if(!length) return ox*ox+oz*oz<=r*r ? [0,1] : null;
  const projection=-(ox*dx+oz*dz)/length;
  const reach=(r*r-(ox*ox+oz*oz))/length+projection*projection;
  if(reach<0) return null;
  const span=Math.sqrt(reach), enter=Math.max(0,projection-span), exit=Math.min(1,projection+span);
  return enter<=exit ? [enter,exit] : null;
}

export function pavedSegment(a,b) {
  const intervals=[];
  function collect(range) {
    if (!range) return false;
    intervals.push(range);
    return range[0]===0 && range[1]===1;
  }
  for(const box of pavedRects) if(collect(segmentRange(a,b,box))) return true;
  const radius=footwayWidth/2;
  for(const [[x,z],[nx,nz]] of footways) {
    const envelope=[Math.min(x,nx)-radius,Math.max(x,nx)+radius,Math.min(z,nz)-radius,Math.max(z,nz)+radius];
    if(!segmentRange(a,b,envelope)) continue;
    const dx=nx-x,dz=nz-z;
    const length=Math.hypot(dx,dz), ux=dx/length, uz=dz/length;
    const project=([px,pz])=>[(px-x)*ux+(pz-z)*uz,(pz-z)*ux-(px-x)*uz];
    if(collect(segmentRange(project(a),project(b),[0,length,-radius,radius]))
      || collect(circularRange(a,b,x,z,radius)) || collect(circularRange(a,b,nx,nz,radius))) return true;
  }
  let pavedTo=0;
  for(const [start,end] of intervals.sort((x,y)=>x[0]-y[0])) {
    if(start>pavedTo+1e-8) return false;
    pavedTo=Math.max(pavedTo,end);
    if(pavedTo>=1-1e-8) return true;
  }
  return false;
}

export function stopTrail(explorer) {
  explorer.follow = false;
  explorer.keys.clear();
  for (const walker of [explorer.outdoor,explorer.indoor]) {
    if (walker) { walker.vx = 0; walker.vz = 0; walker.touch = null; }
  }
}

export function beginTrail(explorer) {
  stopTrail(explorer);
  explorer.freeLook = false;
  explorer.follow = true;
}
