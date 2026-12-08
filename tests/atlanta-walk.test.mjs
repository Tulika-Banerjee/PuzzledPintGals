import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, CylinderGeometry, Mesh } from 'three';
import { buildWalkingMap, canOpenCalendarDay, createWalker, dateLabel, destinationForDay, openCalendarDays } from '../src/components/atlanta/atlantaWalk.js';
import { walkingSolid } from '../src/components/atlanta/walkingSolids.js';
import { entrancePoints, onRoadway, pavedSegment, pedestrianSurface, roadBarriers, roadEnds, roadSigns, streetCorners,
  streetNameWidth, trafficSigns } from '../src/components/atlanta/streetPlan.js';
import { walkPines } from '../src/components/atlanta/cityLayout.js';
import { detectiveAppearance } from '../src/components/atlanta/detectiveAppearance.js';
import { laneBlocked, sampleLane, traffic, trafficPace } from '../src/components/atlanta/streetTraffic.js';
import { museumCanCross, museumExitZ, museumExhibitSlots, museumGalleries, unlockedMuseumPhotos } from '../src/components/atlanta/museumPlan.js';
import { nearestPavedPoint, scooterSite, streetInteraction } from '../src/components/atlanta/streetLife.js';

test('the walking view uses calendar dates and offers missed dates alongside the current date', () => {
  assert.deepEqual(openCalendarDays(new Date('2026-12-01T04:59:59Z')), []);
  assert.deepEqual(openCalendarDays(new Date('2026-12-01T05:00:00Z')), [1]);
  assert.deepEqual(openCalendarDays(new Date('2026-12-03T05:00:00Z')), [1, 2, 3]);
  assert.equal(openCalendarDays(new Date('2027-01-01T00:00:00Z')).at(-1), 24);
  assert.equal(openCalendarDays(new Date('2026-11-30T00:00:00Z'), true).length, 24);
  assert.equal(dateLabel(1), 'Dec 1');
  assert.equal(dateLabel(24), 'Dec 24');
  assert.equal(new Set(openCalendarDays(new Date('2026-12-24T05:00:00Z')).map(day => destinationForDay(day).id)).size, 12);
});

test('two dates can share a city landmark without inheriting each other’s access', () => {
  const afterDayFour = new Date('2026-12-04T05:00:00Z');
  assert.equal(destinationForDay(4), destinationForDay(16));
  assert.equal(canOpenCalendarDay(4, false, afterDayFour), true);
  assert.equal(canOpenCalendarDay(16, false, afterDayFour), false);
  assert.equal(canOpenCalendarDay(16, true, afterDayFour), true);
  assert.equal(canOpenCalendarDay(25, true, afterDayFour), false);
});

test('a walking route starts at the player and reaches the entrance around a building', () => {
  const map = buildWalkingMap([[-.22, .22, -.44, .44]]);
  const start = [-.55, .013];
  const entrance = [.501, -.033];
  const route = map.route(start, entrance);
  assert.deepEqual(route[0], start);
  assert.deepEqual(route.at(-1), entrance);
  assert.ok(route.length > 2);
  for (let segment = 1; segment < route.length; segment++) {
    const [x, z] = route[segment - 1];
    const [endX, endZ] = route[segment];
    for (let i = 0; i <= 100; i++) {
      const fraction = i / 100;
      assert.ok(map.walkable(x + fraction * (endX - x), z + fraction * (endZ - z)));
    }
  }
});

test('a closed route does not jump through a barrier or outside the globe', () => {
  const map = buildWalkingMap([[-.25, .25, -3, 3]]);
  assert.deepEqual(map.route([-.63, 0], [.64, 0]), []);
});

test('walking and swept movement clear the full tree canopy', () => {
  const map = buildWalkingMap([], { trees:[[0,0,.124]] });
  assert.equal(map.walkable(.092,0),false);
  assert.equal(map.canCross([-.20,.10],[.20,.10]),false);
  assert.equal(map.canCross([-.20,.128],[.20,.128]),true);
});

test('a low round plinth stops a swept step without blocking its empty corners', () => {
  const plinth = new Mesh(new CylinderGeometry(.18,.19,.045,32));
  plinth.position.y = .0225;
  plinth.updateMatrixWorld();
  const footprint = walkingSolid(plinth,.012,.084,.011);
  const map = buildWalkingMap([], { solids: [footprint] });
  assert.equal(map.canCross([-.25,0],[.25,0]),false);
  assert.equal(map.walkable(.17,.17),true);
  assert.equal(map.walkable(.183,0),false);
  plinth.userData.walkSurface=true;
  assert.equal(walkingSolid(plinth,.012,.084,.011),null);
});

test('raised trim above walking height leaves room underneath', () => {
  const awning = new Mesh(new BoxGeometry(.30,.02,.14));
  awning.position.y=.11;
  awning.updateMatrixWorld();
  assert.equal(walkingSolid(awning,.012,.084,.011),null);
});

test('the lake crossing is limited to the full width and length of the bridge passage', () => {
  const lake = [[-.45,-.5],[.45,-.5],[.45,.5],[-.45,.5]];
  const map = buildWalkingMap([], {
    polygons: [lake],
    lakePassage: { bounds: [-.6,.6,-.06,.06], local: point => point },
  });
  assert.equal(map.canCross([-.72,0],[.72,0]), true);
  assert.equal(map.walkable(0,0), true);
  assert.equal(map.walkable(0,.12), false);
  assert.equal(map.canCross([-.72,0],[.72,.36]), false);
  assert.equal(map.canCross([0,0],[0,.56]), false);
});

test('the museum exit is reachable through the atrium doorway', () => {
  assert.equal(museumCanCross([0,2.16],[0,museumExitZ]), true);
  assert.equal(museumCanCross([1.23,2.16],[1.23,museumExitZ]), false);
});

test('pedestrian guidance crosses a road at its marked crossing', () => {
  const surface = (x,z) => Math.abs(z)<.1
    ? (Math.abs(x-.55)<.06 ? 'crosswalk' : 'road')
    : (Math.abs(z)<.21 || Math.abs(x-.31)<.08 ? 'sidewalk' : 'open');
  const map = buildWalkingMap([], {radius:1.35,step:.033,pedestrianSurface:surface});
  const route = map.pedestrianRoute([0,-.43],[0,.43]);
  assert.ok(route.length>3);
  let crossed = false;
  for (let i=1;i<route.length;i++) {
    const [x,z]=route[i-1], [endX,endZ]=route[i];
    for (let j=0;j<=80;j++) {
      const t=j/80;
      const kind=surface(x+(endX-x)*t,z+(endZ-z)*t);
      assert.notEqual(kind,'road');
      crossed ||= kind==='crosswalk';
    }
  }
  assert.ok(crossed);
});

test('guidance prefers pavement to a slightly shorter cut across open ground', () => {
  const surface = (x,z) => z>=.087 ? 'sidewalk' : 'open';
  const map = buildWalkingMap([], {radius:1.35,step:.033,pedestrianSurface:surface});
  const route = map.pedestrianRoute([-.51,0],[.51,0]);
  assert.ok(route.some(([,z])=>z>=.087));
});

test('the modeled Midtown route keeps its shortcuts off the closed corners of road crossings', () => {
  const map = buildWalkingMap([], { pedestrianSurface, roadBarriers });
  const start=[.14,1.64], destination=[.106,.66];
  const path=map.pedestrianRoute(start,destination);
  assert.deepEqual(path.at(-1),destination);
  for(let segment=1;segment<path.length;segment++) {
    const [a,b]=path.slice(segment-1,segment+1);
    for(let sample=0;sample<=240;sample++) {
      const t=sample/240;
      assert.notEqual(pedestrianSurface(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'road');
    }
  }
});

test('strict routes stay on paving and remain paused when free walking ends on snow', () => {
  const surface=(x,z)=>Math.abs(z-.15)<=.022 || (Math.abs(x)>=.4 && z>=-.022 && z<=.15)
    ? 'sidewalk' : 'open';
  const map=buildWalkingMap([], {step:.02,radius:1,strictSidewalk:true,pedestrianSurface:surface});
  const path=map.pedestrianRoute([-.5,0],[.5,0]);
  assert.ok(path.length>=4);
  for(let i=1;i<path.length;i++) {
    const [a,b]=path.slice(i-1,i+1);
    for(let j=0;j<=250;j++) {
      const t=j/250;
      assert.equal(surface(a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t),'sidewalk');
    }
  }
  assert.deepEqual(map.pedestrianRoute([0,0],[.5,0]),[]);
  assert.equal(map.walkable(0,0),true);
});


test('a guiding line can use the new Spring Street crossing but stays off its lanes', () => {
  const map=buildWalkingMap([], {pedestrianSurface,pavedSegment,roadBarriers,strictSidewalk:true});
  assert.equal(map.pedestrianSegment([.33,-.48],[.46,-.48]),true);
  assert.equal(map.pedestrianSegment([.33,-.37],[.46,-.37]),false);
  assert.equal(pavedSegment([.288,-.624],[.288,-.72]),true);
});

test('the starting point is paved and faces the Tech Tower entrance', () => {
  const {x,z,yaw}=createWalker();
  const [doorX,doorZ]=entrancePoints.tech;
  assert.equal(pedestrianSurface(x,z),'sidewalk');
  assert.equal(pavedSegment([x,z],entrancePoints.tech),true);
  assert.ok(Math.hypot(doorX-x,doorZ-z)<.23);
  assert.ok((doorX-x)*Math.sin(yaw)-(doorZ-z)*Math.cos(yaw)>.15);
});

test('map pins snap to clear pedestrian space and ignore clicks away from pavement', () => {
  const nearCrossing = nearestPavedPoint(.20,.93,()=>true,pedestrianSurface);
  assert.ok(nearCrossing);
  assert.ok(['sidewalk','crosswalk'].includes(pedestrianSurface(...nearCrossing)));
  assert.equal(nearestPavedPoint(0,0,()=>false,pedestrianSurface),null);
});

test('a scooter can only be rented by the stand, and a ride can end anywhere', () => {
  const [x,z]=scooterSite.point;
  assert.equal(streetInteraction({x,z},null),'rent');
  assert.equal(streetInteraction({x:x+.2,z},null),null);
  assert.equal(streetInteraction({x:x+.2,z,riding:true},null),'ride');
});

test('sign supports and road-end bollards are outside driving lanes and crossings', () => {
  const posts = [...roadSigns,...streetCorners,...trafficSigns].map(sign => sign.at);
  for (const corner of streetCorners) if (corner.signal) posts.push([corner.at[0]+.023,corner.at[1]+.012]);
  for (const end of roadEnds) posts.push(...end.bollards);
  for (const point of posts) assert.equal(onRoadway(...point), false, point.join(', '));
});

test('independent street signs leave clearance for neighboring boards', () => {
  const signs=[...trafficSigns,...roadSigns,...streetCorners];
  for (const [i,{at:[x,z]}] of signs.entries()) {
    for (const {at:[otherX,otherZ]} of signs.slice(i+1)) {
      assert.ok(Math.hypot(x-otherX,z-otherZ) >= .09,`Overlapping sign mounts at ${x}, ${z}`);
    }
  }
  const assemblies = [
    ...roadSigns.map(sign=>[{...sign,width:streetNameWidth(sign.label)}]),
    ...streetCorners.map(({at,signs})=>signs.map((label,index)=>({
      at, label, width:streetNameWidth(label,true), rotation:index*Math.PI/2,
    }))),
    ...trafficSigns.map(sign=>[{...sign,label:sign.type,width:.049}]),
  ];
  // Include the sign backing and brackets when projecting each board onto the street.
  const halfSize = ({width,rotation}) => Math.abs(Math.cos(rotation))>.5 ? [width/2,.006] : [.006,width/2];
  for (const [i,assembly] of assemblies.entries()) for (const a of assembly) {
    for (const other of assemblies.slice(i+1)) for (const b of other) {
      const [ax,az]=halfSize(a), [bx,bz]=halfSize(b);
      const xGap=Math.max(0,Math.abs(a.at[0]-b.at[0])-ax-bx);
      const zGap=Math.max(0,Math.abs(a.at[1]-b.at[1])-az-bz);
      assert.ok(Math.hypot(xGap,zGap)>=.025,`${a.label} overlaps ${b.label}`);
    }
  }
});

test('street-name and traffic boards leave clear space around the full pine canopies', () => {
  const blades = [
    ...roadSigns.map(sign => ({ ...sign, width:streetNameWidth(sign.label) })),
    ...streetCorners.flatMap(({at,signs}) => signs.map((label,index) => ({
      at, label, width:streetNameWidth(label,true), rotation:index*Math.PI/2,
    }))),
    ...trafficSigns.map(sign => ({ ...sign, label:sign.type, width:.049 })),
  ];
  for (const {at:[x,z],width,rotation,label} of blades) for (const [px,pz,height] of walkPines) {
    const dx=px-x, dz=pz-z, cosine=Math.cos(rotation), sine=Math.sin(rotation);
    const along=dx*cosine-dz*sine, across=dx*sine+dz*cosine;
    const clearance=Math.hypot(Math.max(0,Math.abs(along)-width/2),across);
    assert.ok(clearance >= height*.30+.012,`${label} near ${px}, ${pz}`);
  }
});

test('traffic stays on roads and brakes for someone on the route ahead', () => {
  for (const {lane} of traffic) for (let distance=0;distance<lane.length;distance+=.009) {
    const {x,z}=sampleLane(lane,distance);
    assert.ok(onRoadway(x,z));
  }
  const config=traffic[0], start=.12;
  const {x,z}=sampleLane(config.lane,start+.09);
  assert.equal(laneBlocked(config.lane,start,[[x,z,.013]],.119,.025),true);
  assert.equal(laneBlocked(config.lane,start,[[x,z+.10,.013]],.119,.025),false);
  const driver={config,speed:config.pace,hold:0};
  for(let i=0;i<40;i++) trafficPace(driver,true,.016);
  assert.equal(driver.speed,0);
  for(let i=0;i<75;i++) trafficPace(driver,false,.016);
  assert.ok(driver.speed>.1);
});

test('each calendar gets its own coat, hat and bag charm', () => {
  const styles=['upasana','ramyani','priya','savani','shreya'].map(detectiveAppearance);
  for(const key of ['coat','style','charm']) assert.equal(new Set(styles.map(style=>style[key])).size,5);
  assert.equal(detectiveAppearance('unknown').name,'Detective');
});

test('museum portals lead to each named room and the walls keep visitors out elsewhere', () => {
  for (const room of museumGalleries) {
    assert.equal(museumCanCross([0,room.z],[room.side*3,room.z]),true);
    assert.equal(museumCanCross([0,room.z+2],[room.side*3,room.z+2]),false);
    assert.equal(museumExhibitSlots(room).length,25);
  }
});

test('shared exhibits map only unlocked days to the friend’s saved photo order', () => {
  const photos=unlockedMuseumPhotos([{day:3,sourceDay:4},{day:1,sourceDay:2},{day:1,sourceDay:1},{day:24,sourceDay:90}],
    {1:'locked.webp',2:'first.webp',4:'third.webp'},{},'/PuzzledPintGals/',{});
  assert.deepEqual(photos.map(({day,url})=>[day,url]),[
    [1,'/PuzzledPintGals/first.webp'],[3,'/PuzzledPintGals/third.webp'],
  ]);
});
