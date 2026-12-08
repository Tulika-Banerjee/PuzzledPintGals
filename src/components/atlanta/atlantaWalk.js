import { lastOpenCalendarDay } from '../../../public/calendar-dates.js';
export { canOpenCalendarDay, lastOpenCalendarDay } from '../../../public/calendar-dates.js';

export const destinations = [
  { id: 'fox', label: 'Fox Theatre', object: 'Fox Theatre', approach: [0, 1], distance: .2 },
  { id: 'tech', label: 'Tech Tower', object: 'Georgia Tech Tower', approach: [0, -1], distance: .22 },
  { id: 'bank', label: 'Bank of America Plaza', object: 'Bank of America Plaza', approach: [-1, 0], distance: .37 },
  { id: 'stadium', label: 'Mercedes-Benz Stadium', object: 'Mercedes-Benz Stadium', approach: [0, 1], distance: .61 },
  { id: 'atlantic', label: 'One Atlantic Center', object: 'One Atlantic Center', approach: [1, 0], distance: .26 },
  { id: 'mccamish', label: 'McCamish Pavilion', object: 'McCamish Pavilion', approach: [0, 1], distance: .37 },
  { id: 'peachtree', label: '191 Peachtree', object: '191 Peachtree Tower', approach: [0, 1], distance: .26 },
  { id: 'westin', label: 'Westin Peachtree Plaza', object: 'Westin Peachtree Plaza', approach: [0, -1], distance: .26 },
  { id: 'park', label: 'Piedmont Park', object: 'Clara Meer gazebo', approach: [-1, 0], distance: .09 },
  { id: 'promenade', label: 'Promenade Tower', object: 'Promenade Tower', approach: [-1, 0], distance: .2 },
  { id: 'symphony', label: '1180 Peachtree', object: '1180 Peachtree', approach: [-1, 0], distance: .21 },
  { id: 'truist', label: 'Truist Plaza', object: 'Truist Plaza', approach: [0, 1], distance: .3 },
];

export const stadiumSite = destinations.find(destination => destination.id === 'stadium');
export const museumSite = { id: 'museum', label: 'High Museum of Art', object: 'High Museum of Art', approach: [0, 1], distance: .265 };
export const aquariumSite = { id: 'aquarium', label: 'Georgia Aquarium', object: 'Georgia Aquarium', outdoorOnly: true };
export const ponceSite = { id: 'market', label: 'Ponce City Market', object: 'Ponce City Market', outdoorOnly: true };
export const cafeSite = { id: 'cafe', label: 'Café Intermezzo', object: 'Café Intermezzo', outdoorOnly: true };
export const destinationForDay = day => destinations[(day - 1) % destinations.length];
export const dateLabel = day => `Dec ${day}`;

export function openCalendarDays(now = new Date(), testing = false) {
  return Array.from({ length: testing ? 24 : lastOpenCalendarDay(now) }, (_, index) => index + 1);
}

export function createWalker() {
  return { x: -.115, z: -1.984, yaw: Math.PI, pitch: .18 };
}

const directions = [
  [0, -1], [1, 0], [0, 1], [-1, 0], [1, -1], [1, 1], [-1, 1], [-1, -1],
];

const surfaceCost = { sidewalk: 1, crosswalk: 1.12, open: 3.2 };

function pushEntry(heap, entry) {
  let index = heap.length;
  heap.push(entry);
  while (index>0) {
    const parent = (index-1)>>1;
    if (heap[parent][0]<=entry[0]) break;
    heap[index]=heap[parent];
    index=parent;
  }
  heap[index]=entry;
}

function popEntry(heap) {
  const first = heap[0], last = heap.pop();
  if (!heap.length) return first;
  let index=0;
  while (index*2+1<heap.length) {
    let child=index*2+1;
    if (child+1<heap.length && heap[child+1][0]<heap[child][0]) child++;
    if (heap[child][0]>=last[0]) break;
    heap[index]=heap[child];
    index=child;
  }
  heap[index]=last;
  return first;
}

export function segmentRange(a,b,[left,right,front,back]) {
  const dx=b[0]-a[0], dz=b[1]-a[1];
  if (Math.max(a[0],b[0])<left || Math.min(a[0],b[0])>right
    || Math.max(a[1],b[1])<front || Math.min(a[1],b[1])>back) return null;
  const enterX=dx ? ((dx>0 ? left : right)-a[0])/dx : 0;
  const exitX=dx ? ((dx>0 ? right : left)-a[0])/dx : 1;
  const enterZ=dz ? ((dz>0 ? front : back)-a[1])/dz : 0;
  const exitZ=dz ? ((dz>0 ? back : front)-a[1])/dz : 1;
  const enter=Math.max(0,enterX,enterZ), exit=Math.min(1,exitX,exitZ);
  return enter<=exit ? [enter,exit] : null;
}

function containsPoint(polygon,x,z) {
  let inside=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++) {
    const [ax,az]=polygon[i], [bx,bz]=polygon[j];
    if((az>z)!==(bz>z) && x<(bx-ax)*(z-az)/(bz-az)+ax) inside=!inside;
  }
  return inside;
}

function crossesPolygon(polygon,a,b) {
  if(containsPoint(polygon,...a)||containsPoint(polygon,...b)) return true;
  const dx=b[0]-a[0], dz=b[1]-a[1];
  for(let i=0;i<polygon.length;i++) {
    const [x,z]=polygon[i], [nx,nz]=polygon[(i+1)%polygon.length];
    const ex=nx-x, ez=nz-z, cross=dx*ez-dz*ex;
    if(Math.abs(cross)<1e-10) continue;
    const t=((x-a[0])*ez-(z-a[1])*ex)/cross;
    const u=((x-a[0])*dz-(z-a[1])*dx)/cross;
    if(t>=0 && t<=1 && u>=0 && u<=1) return true;
  }
  return false;
}

export function crossesSolid(a,b,{ planes, bounds }) {
  if (Math.max(a[0],b[0])<bounds[0] || Math.min(a[0],b[0])>bounds[1] ||
    Math.max(a[1],b[1])<bounds[2] || Math.min(a[1],b[1])>bounds[3]) return false;
  let enter=0, exit=1;
  for (const [nx,nz,limit] of planes) {
    const from=nx*a[0]+nz*a[1]-limit;
    const to=nx*b[0]+nz*b[1]-limit;
    if (from>0 && to>0) return false;
    if (from>0) enter=Math.max(enter,from/(from-to));
    else if (to>0) exit=Math.min(exit,from/(from-to));
    if (enter>exit) return false;
  }
  return true;
}

export function buildWalkingMap(obstacles, { step = .048, radius = 2.42, pedestrianSurface, roadBarriers = [], polygons = [],
  trees = [], solids = [], strictSidewalk = false, pavedSegment, lakePassage } = {}) {
  const span = Math.ceil(radius / step);
  const size = span * 2 + 1;
  const cells = new Uint8Array(size * size);
  const point = index => [(index % size - span) * step, (Math.floor(index / size) - span) * step];
  const indexAt = (x, z) => (Math.round(z / step) + span) * size + Math.round(x / step) + span;
  const underCanopy = (x,z) => trees.some(([cx,cz,r]) => (x-cx)**2 + (z-cz)**2 < r*r);
  const crossesWater = (a,b) => {
    const range=lakePassage ? segmentRange(lakePassage.local(a),lakePassage.local(b),lakePassage.bounds) : null;
    if (!range) return polygons.some(polygon=>crossesPolygon(polygon,a,b));
    const [enter,leave]=range;
    const at=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    return polygons.some(polygon=>(enter>0 && crossesPolygon(polygon,a,at(enter))) ||
      (leave<1 && crossesPolygon(polygon,at(leave),b)));
  };
  const walkable = (x, z) => Math.hypot(x, z) <= radius && !solids.some(solid=>crossesSolid([x,z],[x,z],solid)) && !obstacles.some(box =>
    x >= box[0] && x <= box[1] && z >= box[2] && z <= box[3]) && !underCanopy(x,z) &&
    !crossesWater([x,z],[x,z]);
  for (let index = 0; index < cells.length; index++) cells[index] = Number(walkable(...point(index)));

  function canCross(a, b) {
    if (Math.hypot(...a) > radius || Math.hypot(...b) > radius) return false;
    const dx = b[0]-a[0], dz = b[1]-a[1], length = dx*dx+dz*dz;
    const crossesCanopy = trees.some(([x,z,r]) => {
      const ox = a[0]-x, oz = a[1]-z;
      const t = length ? Math.max(0,Math.min(1,-(ox*dx+oz*dz)/length)) : 0;
      return (ox+t*dx)**2+(oz+t*dz)**2 < r*r;
    });
    return !crossesCanopy && !solids.some(solid=>crossesSolid(a,b,solid)) && !obstacles.some(box=>segmentRange(a,b,box)) && !crossesWater(a,b);
  }

  function nearest(target, reachable = false) {
    let best = -1;
    let distance = Infinity;
    for (let index = 0; index < cells.length; index++) {
      if (!cells[index]) continue;
      const [x, z] = point(index);
      const difference = (x - target[0]) ** 2 + (z - target[1]) ** 2;
      if (difference < distance && (!reachable || canCross(target, [x, z]))) {
        distance = difference;
        best = index;
      }
    }
    return best;
  }

  function route(start, destination) {
    if (canCross(start, destination)) return [start, destination];
    const first = nearest(start, true);
    const last = nearest(destination);
    if (first < 0 || last < 0) return [];
    const previous = new Int32Array(cells.length).fill(-1);
    const queue = new Int32Array(cells.length);
    let head = 0, tail = 1;
    queue[0] = first;
    previous[first] = first;
    while (head < tail && previous[last] === -1) {
      const current = queue[head++];
      const col = current % size, row = Math.floor(current / size);
      for (const [dx, dz] of directions) {
        if (col + dx < 0 || col + dx >= size || row + dz < 0 || row + dz >= size) continue;
        const next = current + dx + dz * size;
        if (!cells[next] || previous[next] !== -1) continue;
        if (!canCross(point(current), point(next))) continue;
        previous[next] = current;
        queue[tail++] = next;
      }
    }
    if (previous[last] === -1) return [];
    const path = [];
    if (canCross(point(last), destination)) path.push(destination);
    for (let index = last; index !== first; index = previous[index]) path.push(point(index));
    path.push(point(first));
    path.push(start);
    path.reverse();
    const direct = [path[0]];
    let current = 0;
    while (current < path.length - 1) {
      let next = current + 1;
      for (let i = next + 1; i < path.length; i++) {
        if (canCross(path[current], path[i])) next = i;
      }
      direct.push(path[next]);
      current = next;
    }
    return direct;
  }

  // Sample the same surfaces that are drawn as streets. The collision map
  // still handles facades, trees, the lake, and manually controlled movement.
  function walkingCost(a,b,allowRoadAtStart=false) {
    if (!canCross(a,b) || (strictSidewalk && pavedSegment && !pavedSegment(a,b))) return Infinity;
    const distance = Math.hypot(b[0]-a[0],b[1]-a[1]);
    const segments = Math.max(1,Math.ceil(distance/(strictSidewalk ? .007 : .014)));
    const startedOnRoad = allowRoadAtStart && pedestrianSurface(...a)==='road';
    for (const box of roadBarriers) {
      const range=segmentRange(a,b,box);
      if (range && (!startedOnRoad || range[0]>0 || range[1]*distance>.11)) return Infinity;
    }
    let exitedRoad = false;
    let cost=0;
    for (let i=0;i<=segments;i++) {
      const t=i/segments;
      const kind=pedestrianSurface(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t);
      if (kind==='road') {
        if (!startedOnRoad || exitedRoad || distance*t>.11) return Infinity;
        cost+=5;
      } else {
        if(strictSidewalk && kind==='open') return Infinity;
        exitedRoad=true;
        cost+=surfaceCost[kind];
      }
    }
    return distance*cost/(segments+1);
  }

  const edges = pedestrianSurface ? new Float64Array(cells.length*directions.length).fill(NaN) : null;

  function pedestrianRoute(start,destination) {
    if (!pedestrianSurface) return route(start,destination);
    if (strictSidewalk && [start,destination].some(point=>{
      const kind=pedestrianSurface(...point);
      return kind==='open'||kind==='road';
    })) return [];
    const nodes = [];
    const around = (target,allowRoad) => {
      const nearby = [];
      for (let index=0;index<cells.length;index++) {
        if (!cells[index]) continue;
        const p=point(index);
        const distance=Math.hypot(target[0]-p[0],target[1]-p[1]);
        if (distance>.155 || pedestrianSurface(...p)==='road') continue;
        const cost=allowRoad ? walkingCost(target,p,true) : walkingCost(p,target);
        if (Number.isFinite(cost)) nearby.push([index,cost]);
      }
      return nearby;
    };
    const first = around(start,true);
    for (const entry of around(destination,false)) nodes[entry[0]]=entry[1];
    const goal=cells.length;
    const previous=new Int32Array(cells.length+1).fill(-1);
    const costs=new Float64Array(cells.length+1).fill(Infinity);
    const open=[];
    for (const [index,cost] of first) {
      costs[index]=cost;
      const p=point(index);
      pushEntry(open,[cost+Math.hypot(destination[0]-p[0],destination[1]-p[1]),index,cost]);
    }
    const direct=walkingCost(start,destination,true);
    if (Number.isFinite(direct)) {
      costs[goal]=direct;
      pushEntry(open,[direct,goal,direct]);
    }
    while(open.length) {
      const [,current,cost]=popEntry(open);
      if(cost!==costs[current]) continue;
      if(current===goal) break;
      const p=point(current);
      if(nodes[current]!==undefined && cost+nodes[current]<costs[goal]) {
        costs[goal]=cost+nodes[current];
        previous[goal]=current;
        pushEntry(open,[costs[goal],goal,costs[goal]]);
      }
      const col=current%size,row=Math.floor(current/size);
      for (const [direction,[dx,dz]] of directions.entries()) {
        if (col+dx<0 || col+dx>=size || row+dz<0 || row+dz>=size) continue;
        const next=current+dx+dz*size;
        if (!cells[next]) continue;
        const q=point(next);
        const edge=current*directions.length+direction;
        if (Number.isNaN(edges[edge])) edges[edge]=walkingCost(p,q);
        const score=cost+edges[edge];
        if (score>=costs[next]) continue;
        previous[next]=current;
        costs[next]=score;
        pushEntry(open,[score+Math.hypot(destination[0]-q[0],destination[1]-q[1]),next,score]);
      }
    }
    if (!Number.isFinite(costs[goal])) return [];
    const points=[destination];
    for(let index=previous[goal];index>=0;index=previous[index]) points.push(point(index));
    points.push(start);
    points.reverse();
    const simplified=[start];
    for(let i=0;i<points.length-1;) {
      let furthest=i+1;
      let budget=0;
      for(let j=i+1;j<points.length;j++) {
        budget+=walkingCost(points[j-1],points[j],j===1);
        const shortcut=walkingCost(points[i],points[j],i===0);
        if(Number.isFinite(shortcut) && shortcut<=budget*1.015+.0002) furthest=j;
      }
      simplified.push(points[furthest]);
      i=furthest;
    }
    return simplified;
  }

  return { walkable, route, pedestrianRoute, canCross,
    pedestrianSegment: (a,b) => pedestrianSurface ? Number.isFinite(walkingCost(a,b)) : canCross(a,b),
    snap: (x, z) => {
    const index = indexAt(x, z);
    if (walkable(x, z)) return [x, z];
    const nearby = cells[index] ? index : nearest([x, z]);
    return nearby < 0 ? [x, z] : point(nearby);
  } };
}
