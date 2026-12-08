import React, { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { setStreetAmbience } from '../../adventAudio';
import { Billboard } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { Block, STREET } from './AtlantaSkyline';
import { walkLamps } from './GlobeDetails';
import { aquariumSite, buildWalkingMap, cafeSite, createWalker, dateLabel, destinations, museumSite, ponceSite } from './atlantaWalk';
import { clearOfPedestrians, guidedWalkingPace, moveWalker, streetCharacterHeight, streetWalkingPace, trailLookAhead } from './walkingMotion';
import Walker from './Walker';
import AtlantaRivals from './AtlantaRivals';
import AtlantaPedestrians from './AtlantaPedestrians';
import AtlantaTraffic from './AtlantaTraffic';
import { ScooterStand } from './LimeScooter';
import { StreetPigeons } from './AtlantaBirds';
import { activeGiftStop, giftStops } from './cityBonus';
import { cafeTables, scooterRack, scooterRackSize, scooterSite } from './streetLife';
import { nearestShore, shoreDistance } from './cityAnimals';
import { bulletinPoint } from './cityBulletinData';
import { walkingSolid } from './walkingSolids';
import { buildGroundSampler } from './walkingGround';
import { moveBuildingsToLots, museumFrontDoor, walkPines } from './cityLayout';
import { entrancePoints, litterBins, pavedSegment, pedestrianSurface, roadBarriers, roadEnds, roadSigns, shelters, streetCorners,
  streetFixtures, trafficSigns } from './streetPlan';

const eyeHeight = STREET + .082;
const arrivalRadius = .106;
const maxDots = 170;
const golden = '#ffcf86';
const grounds = 'Peachtree corridor and winter plaza';
const emptyTrail = [];

export function surveyCity(city, start) {
  city.updateWorldMatrix(true, true);
  const obstacles = [];
  const solids = [];
  // The lowest bough is almost ground level. Use its projected width so the
  // walker clears the needles and snow as well as the trunk.
  const trees = walkPines.map(([x,z,height]) => [x,z,height*.281+.008]);
  obstacles.push(...walkLamps.map(([x,z]) => [x-.022,x+.022,z-.022,z+.022]));
  obstacles.push(...litterBins.map(([x,z])=>[x-.018,x+.018,z-.018,z+.018]));
  obstacles.push(...cafeTables.map(([x,z])=>[x-.028,x+.028,z-.028,z+.028]));
  obstacles.push(...shelters.map(({at:[x,z]})=>[x-.078,x+.104,z-.027,z+.027]));
  obstacles.push(...streetFixtures.map(({at:[x,z],size:[width,depth]})=>
    [x-width/2-.007,x+width/2+.007,z-depth/2-.007,z+depth/2+.007]));
  const poles = [...roadSigns,...trafficSigns,...streetCorners].map(({at})=>at);
  for (const { at:[x,z], signal } of streetCorners) if (signal) poles.push([x+.023,z+.012]);
  for (const { bollards } of roadEnds) poles.push(...bollards);
  obstacles.push(...poles.map(([x,z])=>[x-.007,x+.007,z-.007,z+.007]));
  const [rackX,rackZ] = scooterRack;
  const [rackWidth,rackDepth] = scooterRackSize;
  obstacles.push([rackX-rackWidth/2,rackX+rackWidth/2,rackZ-rackDepth/2,rackZ+rackDepth/2]);
  const shoreline = [];
  const box = new THREE.Box3();
  const point = new THREE.Vector3();
  const record = (margin = .010) => {
    obstacles.push([box.min.x - margin, box.max.x + margin, box.min.z - margin, box.max.z + margin]);
  };
  for (const block of city.children) {
    if (block.name === grounds) continue;
    block.traverse(object => {
      if (object.userData.benchFootprint) {
        const [width,depth] = object.userData.benchFootprint;
        box.min.set(-width/2,0,-depth/2);
        box.max.set(width/2,0,depth/2);
        box.applyMatrix4(object.matrixWorld);
        record(.008);
      }
      if (object.userData.parkTrees) for (const [treeX,treeZ,height] of object.userData.parkTrees) {
        const {x,z} = object.localToWorld(point.set(treeX,0,treeZ));
        trees.push([x,z,height*.37+.008]);
      }
      if (object.name === 'Piedmont Park Christmas tree') {
        const {x,z} = object.getWorldPosition(point);
        trees.push([x,z,.1]);
      }
      if (!object.isMesh || object.isInstancedMesh) return;
      for (let part=object; part && part!==city; part=part.parent) {
        if (part.userData.skipWalkingSolids) return;
      }
      if (object.name === 'Lake Clara Meer') {
        shoreline.push(object.geometry.parameters.shapes.getPoints().map(({x,y})=>{
          const point=object.localToWorld(new THREE.Vector3(x,y,0));
          return [point.x,point.z];
        }));
        return;
      }
      const solid=walkingSolid(object,STREET+.012,eyeHeight,.011);
      if (solid) solids.push(solid);
    });
  }
  const bridge=city.getObjectByName('Clara Meer footbridge');
  const inverse=bridge?.matrixWorld.clone().invert();
  const localPoint=new THREE.Vector3();
  const lakePassage=bridge && {
    bounds:bridge.userData.lakePassage,
    local:([x,z])=>{
      localPoint.set(x,0,z).applyMatrix4(inverse);
      return [localPoint.x,localPoint.z];
    },
  };
  const map = buildWalkingMap(obstacles,{ pedestrianSurface, roadBarriers, polygons:shoreline, trees, solids, strictSidewalk:true, pavedSegment, lakePassage });
  const origin = map.snap(start.x, start.z);
  const sites = {};
  const center = new THREE.Vector3();
  const marker = new THREE.Vector3();
  const {x,z}=createWalker();
  const plaza=map.snap(x,z);
  for (const site of [museumSite, aquariumSite, cafeSite, ponceSite, ...destinations]) {
    const model=city.getObjectByName(site.object);
    const door=entrancePoints[site.id];
    if (!model || !door || !map.pedestrianRoute(plaza,door).length) continue;
    model.getWorldPosition(center);
    box.setFromObject(model);
    if (site.outdoorOnly) box.getCenter(center);
    const entranceView=model.getObjectByName('Walking entrance view') || (site.id==='tech' && model.getObjectByName('GT entrance plaque'));
    if (entranceView) entranceView.getWorldPosition(marker);
    sites[site.id]={
      door, top:Math.min(2.52,Math.max(STREET+.49,box.max.y+.14)),
      center:[center.x,center.z], face:entranceView ? [marker.x,marker.z] : [center.x,center.z],
    };
  }
  const bridgeBank=bridge?.localToWorld(point.set(bridge.userData.lakePassage[0]-.043,0,.014));
  const gifts=giftStops.map(stop=>stop.point ?? (bridgeBank && map.snap(bridgeBank.x,bridgeBank.z)));
  const archiveAreas=Object.entries(sites).map(([id,site])=>({id,points:[site.door]}));
  archiveAreas.push(
    {id:'aquarium',points:[gifts[0]]},
    {id:'tech',points:[gifts[1]]},
    {id:'lake',points:[gifts[2]]},
  );
  return { map, sites, origin, shoreline, gifts, archiveAreas, groundAt:buildGroundSampler(city,STREET+.002) };
}

function makeBeacon(title, label) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 346;
  const context = canvas.getContext('2d');
  const gradient = context.createLinearGradient(0, 0, 0, 346);
  gradient.addColorStop(0, '#472c21ea');
  gradient.addColorStop(.55, '#16182cef');
  gradient.addColorStop(1, '#472c21ea');
  context.beginPath();
  context.moveTo(384, 17);
  context.bezierCurveTo(442, 86, 555, 113, 733, 173);
  context.bezierCurveTo(560, 223, 440, 253, 384, 329);
  context.bezierCurveTo(323, 255, 212, 220, 35, 173);
  context.bezierCurveTo(214, 114, 324, 88, 384, 17);
  context.closePath();
  context.shadowColor = '#ffb557';
  context.shadowBlur = 24;
  context.fillStyle = gradient;
  context.fill();
  context.strokeStyle = '#ffe0aa';
  context.lineWidth = 5;
  context.stroke();
  context.shadowBlur = 8;
  context.fillStyle = '#fff0ce';
  context.textAlign = 'center';
  context.textBaseline = 'middle';
  context.font = '600 77px Georgia';
  context.fillText(title, 384, 142, 414);
  context.font = '700 33px sans-serif';
  context.fillText(label, 384, 206, 455);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function TrailBeacon({ day, label, sign, beam }) {
  const museum = label === 'High Museum of Art';
  const title = day ? dateLabel(day) : museum ? 'High Museum' : label;
  const detail = day ? label : museum ? 'Memory gallery' : 'Atlanta';
  const texture = useMemo(() => makeBeacon(title, detail), [title, detail]);
  useEffect(() => () => texture.dispose(), [texture]);
  return <>
    <Billboard ref={sign} position={[0,-10,0]} follow>
      <mesh renderOrder={16}>
        <planeGeometry args={[1,.45]}/>
        <meshBasicMaterial map={texture} fog={false} transparent depthWrite={false} depthTest={false} toneMapped={false}/>
      </mesh>
    </Billboard>
    <mesh ref={beam} visible={false} renderOrder={3}>
      <cylinderGeometry args={[.002,.016,1,12,1,true]}/>
      <meshBasicMaterial color={golden} opacity={.23} transparent depthWrite={false} fog={false}/>
    </mesh>
  </>;
}

function setTrail(mesh, points, groundAt) {
  let count = 0;
  let next = .038;
  const matrix = new THREE.Matrix4();
  for (let i = 1; i < points.length && count < maxDots; i++) {
    const a = points[i - 1], b = points[i];
    const length = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (; next < length && count < maxDots; next += .038) {
      const t = next / length;
      if (i === points.length - 1 && length - next < .076) break;
      const x = a[0] + t * (b[0] - a[0]), z = a[1] + t * (b[1] - a[1]);
      matrix.makeRotationX(-Math.PI / 2).setPosition(x,groundAt(x,z)+.003,z);
      mesh.setMatrixAt(count++, matrix);
    }
    next -= length;
  }
  mesh.count = count;
  mesh.instanceMatrix.needsUpdate = true;
}

function pointSite(point) {
  return { door: point, top: STREET + .25, center: point, face: point };
}

function HiddenGift({ stop, survey, explorer }) {
  const ref=useRef(null);
  useFrame(()=>{
    const point=survey.current?.gifts[stop.id-1];
    const gift=ref.current;
    gift.visible=Boolean(point && stop.id===activeGiftStop(explorer.current.huntStep));
    if (!gift.visible) return;
    const [x,z]=point;
    gift.position.set(x,survey.current.groundAt(x,z),z);
  });
  return <group ref={ref} visible={false} name={stop.title} rotation-y={.37}>
    <Billboard position={[0,.016,0]}>
      <mesh name="Gift glow" renderOrder={1}>
        <planeGeometry args={[.088,.088]}/>
        <shaderMaterial transparent depthWrite={false} blending={THREE.AdditiveBlending}
          vertexShader={`varying vec2 glowUv;
            void main() {
              glowUv=uv;
              gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);
            }`}
          fragmentShader={`varying vec2 glowUv;
            void main() {
              float halo=1.0-smoothstep(0.04,0.5,length(glowUv-0.5));
              gl_FragColor=vec4(1.0,0.66,0.30,halo*halo*0.38);
            }`}/>
      </mesh>
    </Billboard>
    <Block size={[.026,.020,.024]} at={[0,.010,0]} color="#664e46" finish="wood"/>
    <Block size={[.027,.005,.025]} at={[0,.021,0]} color="#785b4c" finish="wood"/>
    <Block size={[.005,.026,.026]} at={[0,.012,0]} color="#c3a66d" metalness={.35}/>
    <Block size={[.028,.026,.005]} at={[0,.013,0]} color="#c3a66d" metalness={.35}/>
    {[-1,1].map(side=><mesh key={side} position={[side*.005,.026,0]} rotation={[0,0,side*.33]}>
      <torusGeometry args={[.005,.0013,5,12]}/><meshStandardMaterial color="#cfaf71" metalness={.43}
        emissive="#ec9f45" emissiveIntensity={.40}/>
    </mesh>)}
  </group>;
}

export default function AtlantaWalking({ city, explorer, destination, day, onStatus, aerial, reducedMotion, friend }) {
  const { camera } = useThree();
  const dots = useRef(null);
  const sign = useRef(null);
  const beam = useRef(null);
  const location = useRef(null);
  const survey = useRef(null);
  const previousVisits = useRef({record:null,ids:[]});
  const route = useRef({ id: '', points: [], next: 1, following: false, x: Infinity, z: Infinity, status: '', speed: 0 });
  const base = useMemo(() => new THREE.Vector3(), []);
  const top = useMemo(() => new THREE.Vector3(), []);
  const direction = useMemo(() => new THREE.Vector3(), []);
  const up = useMemo(() => new THREE.Vector3(0,1,0), []);

  useLayoutEffect(() => {
    const walk = explorer.current.outdoor;
    const restoreLayout = moveBuildingsToLots(city.current);
    survey.current = surveyCity(city.current, walk);
    survey.current.sites.scooters = pointSite(scooterSite.point);
    survey.current.sites.news = pointSite(bulletinPoint);
    [walk.x, walk.z] = survey.current.origin;
    camera.near = .005;
    camera.fov = 62;
    camera.updateProjectionMatrix();
    return () => {
      restoreLayout();
      setStreetAmbience(0,0);
      explorer.current.cityMap = null;
      camera.near = .025;
      camera.updateProjectionMatrix();
    };
  }, [camera, city, explorer]);

  useFrame((_, delta) => {
    const { map, sites, groundAt, shoreline, gifts, archiveAreas } = survey.current;
    const { outdoor: walk, keys, streetOccupants = [], streetTraffic = [], rivals = {} } = explorer.current;
    const rivalBodies=Object.values(rivals).map(rival=>[rival.x,rival.z,.011]);
    const distanceToCafe=Math.hypot(walk.x-.514,walk.z-1.4455);
    const distanceToWater=shoreDistance(walk.x,walk.z,shoreline);
    setStreetAmbience(1-THREE.MathUtils.smoothstep(distanceToCafe,.075,.23),
      1-THREE.MathUtils.smoothstep(distanceToWater,.03,.26));
    const bodyRadius = walk.riding ? .014 : .011;
    const clearOfCrowd = (a,b) => clearOfPedestrians(a,b,streetOccupants,bodyRadius) &&
      clearOfPedestrians(a,b,streetTraffic,bodyRadius) && clearOfPedestrians(a,b,rivalBodies,bodyRadius);
    const realSite = destination.point && destination.id === 'pin' ? pointSite(destination.point) : sites[destination.id];
    const state = route.current;
    const dt = Math.max(0, Math.min(delta, .085));
    walk.yaw += (Number(keys.has('lookRight')) - Number(keys.has('lookLeft'))) * dt * 1.5;
    const steering = Boolean(walk.touch?.some(Boolean)) || ['forward','backward','left','right'].some(key => keys.has(key));
    if (steering) explorer.current.follow = false;
    walk.running = steering && keys.has('boost') && !walk.riding;
    if (explorer.current.follow) { walk.vx = 0; walk.vz = 0; }
    else moveWalker(walk,keys,dt,streetWalkingPace * (walk.riding ? 2.95 : 1),map.walkable,
      (a,b) => map.canCross(a,b) && clearOfCrowd(a,b),walk.riding ? 1 : 2.03);
    const routeId = `${destination.id}:${day ?? ''}:${destination.point?.join(',') ?? ''}`;
    const following = explorer.current.follow;
    const surface=pedestrianSurface(walk.x,walk.z);
    const onPavement=surface==='sidewalk'||surface==='crosswalk';
    const moved=Math.hypot(walk.x-state.x,walk.z-state.z)>=.072;
    const changedSurface=onPavement!==state.onPavement;
    if (state.id !== routeId || following !== state.following || (!following && (moved || changedSurface))) {
      if (state.id !== routeId) state.status = '';
      state.id = routeId;
      state.following = following;
      state.onPavement = onPavement;
      state.x = walk.x;
      state.z = walk.z;
      state.points = realSite ? map.pedestrianRoute([walk.x, walk.z], realSite.door) : [];
      state.next = 1;
      state.drawn = null;
    }
    const distance = realSite ? Math.hypot(realSite.door[0] - walk.x, realSite.door[1] - walk.z) : Infinity;
    const stopRadius = destination.point ? .040 : destination.id === 'museum' ? .055 : arrivalRadius;
    const arrived = distance <= stopRadius && map.canCross([walk.x, walk.z], realSite.door);
    if (following && !arrived) {
      const next = state.points[state.next];
      if (next) {
        const heading = Math.atan2(next[0] - walk.x, walk.z - next[1]);
        const [lookX,lookZ]=trailLookAhead(walk.x,walk.z,state.points,state.next,.19);
        const lookHeading=Math.atan2(lookX-walk.x,walk.z-lookZ);
        const towardSite = Math.atan2(realSite.face[0] - walk.x, walk.z - realSite.face[1]);
        const difference = towardSite - lookHeading;
        const facing = lookHeading + Math.atan2(Math.sin(difference), Math.cos(difference))
          * (1 - THREE.MathUtils.smoothstep(distance, stopRadius, .34));
        if (!explorer.current.freeLook) {
          const turn = facing - walk.yaw;
          const shortestTurn = Math.atan2(Math.sin(turn), Math.cos(turn));
          const easedTurn = shortestTurn * (1 - Math.exp(-dt * 6));
          walk.yaw += THREE.MathUtils.clamp(easedTurn, -2.4 * dt, 2.4 * dt);
        }
        const remaining = Math.hypot(next[0] - walk.x, next[1] - walk.z);
        const pace = state.next === state.points.length - 1
          ? guidedWalkingPace * THREE.MathUtils.lerp(.50,1,THREE.MathUtils.smoothstep(distance,stopRadius,.24))
          : guidedWalkingPace;
        state.speed = THREE.MathUtils.damp(state.speed,pace*(walk.riding ? 2.25 : explorer.current.fastTrail ? 1.75 : 1),6,dt);
        const advance = state.speed * dt;
        const reachesNext = remaining <= advance;
        const step = reachesNext ? next : [walk.x+Math.sin(heading)*advance,walk.z-Math.cos(heading)*advance];
        if (map.canCross([walk.x,walk.z],step) && clearOfCrowd([walk.x,walk.z],step)) {
          [walk.x,walk.z] = step;
          if (reachesNext) state.next++;
        } else {
          state.speed = 0;
        }
      }
    }
    const trailChanged = following && Math.hypot(walk.x - state.drawnX, walk.z - state.drawnZ) >= .017;
    if (!state.drawn || state.wasArrived !== arrived || trailChanged) {
      state.drawn = arrived ? emptyTrail : following ? [[walk.x, walk.z], ...state.points.slice(state.next)] : state.points;
      state.wasArrived = arrived;
      state.drawnX = walk.x;
      state.drawnZ = walk.z;
      setTrail(dots.current, state.drawn, groundAt);
    }
    const museum = sites.museum;
    const nearbyMuseum = museum && [museum.door,museumFrontDoor].some(point =>
      Math.hypot(point[0]-walk.x,point[1]-walk.z) < .090 && map.canCross([walk.x,walk.z],point));
    const nearbyNews = Math.hypot(bulletinPoint[0]-walk.x,bulletinPoint[1]-walk.z) < .145 && map.canCross([walk.x,walk.z],bulletinPoint);
    const activeGift=activeGiftStop(explorer.current.huntStep);
    const giftPoint=gifts[activeGift-1];
    const nearbyBonus=giftPoint && Math.hypot(giftPoint[0]-walk.x,giftPoint[1]-walk.z)<.078 &&
      map.canCross([walk.x,walk.z],giftPoint) ? activeGift : 0;
    const near = [];
    for (const {id,points} of archiveAreas) {
      if (!near.includes(id) && points.some(point=>point &&
        Math.hypot(point[0]-walk.x,point[1]-walk.z)<=arrivalRadius && map.canCross([walk.x,walk.z],point))) near.push(id);
    }
    const record=explorer.current.recordHuntVisit;
    for (const id of near) {
      if (record!==previousVisits.current.record || !previousVisits.current.ids.includes(id)) record?.(id);
    }
    previousVisits.current={record,ids:near};
    const gooseShore = nearestShore(walk.x,walk.z,shoreline,map.canCross);
    explorer.current.cityMap = { map, path: state.drawn, sites, target: realSite?.door, nearbyMuseum, nearbyBonus, nearbyNews, gooseShore };
    if (!following || arrived) state.speed = 0;
    if (arrived || !realSite || !state.points.length) explorer.current.follow = false;
    const status = arrived ? 'arrived' : realSite && !onPavement && !following ? 'off-path'
      : !state.points.length ? 'unavailable' : following ? 'following' : 'route';
    if (status !== state.status) { state.status = status; onStatus(status); }

    sign.current.visible = !aerial && Boolean(realSite && !destination.point);
    beam.current.visible = !aerial && Boolean(realSite && distance > .16 && !destination.point);
    location.current.visible = aerial;
    location.current.position.set(walk.x,STREET+.095,walk.z);
    if (realSite) {
      const viewDistance = Math.max(.18, Math.hypot(realSite.center[0] - walk.x, realSite.center[1] - walk.z));
      const visibleSky = eyeHeight + viewDistance * .43;
      const height = THREE.MathUtils.lerp(Math.min(realSite.top, visibleSky + .10), realSite.top, THREE.MathUtils.smoothstep(viewDistance, .38, 1.5));
      const scale = THREE.MathUtils.clamp(viewDistance * .49, .24, .98);
      sign.current.position.set(realSite.center[0], height, realSite.center[1]);
      sign.current.scale.setScalar(scale);
      base.set(realSite.door[0], STREET + .055, realSite.door[1]);
      top.set(realSite.center[0], height - .2 * scale, realSite.center[1]);
      direction.copy(top).sub(base);
      beam.current.position.copy(base).lerp(top, .5);
      beam.current.scale.y = direction.length();
      beam.current.quaternion.setFromUnitVectors(up, direction.normalize());
    }
  });

  const walker = explorer.current.outdoor;
  return <>
    <StreetPigeons explorer={explorer} ground={STREET}/>
    <AtlantaPedestrians survey={survey} explorer={explorer}/>
    <AtlantaRivals friend={friend} survey={survey} explorer={explorer}/>
    <AtlantaTraffic explorer={explorer}/>
    {giftStops.map(stop=><HiddenGift key={stop.id} stop={stop} survey={survey} explorer={explorer}/>)}
    <ScooterStand explorer={explorer}/>
    <Walker explorer={explorer} walker={walker} ground={STREET + .007} height={streetCharacterHeight} cameraScale={.093} canRide
      groundAt={(x,z) => survey.current?.groundAt(x,z) ?? STREET+.002}
      aerial={aerial} reducedMotion={reducedMotion} friend={friend}
      canSee={(x, z) => survey.current?.map.canCross([walker.x, walker.z], [x, z])}/>
    <instancedMesh ref={dots} args={[undefined,undefined,maxDots]} count={0} frustumCulled={false}>
      <circleGeometry args={[.0072,12]}/><meshBasicMaterial color="#ffe2ad" toneMapped={false} fog={false}/>
    </instancedMesh>
    <mesh ref={location} name="Aerial player marker" visible={false} rotation-x={Math.PI}>
      <coneGeometry args={[.044,.073,5]}/><meshBasicMaterial color="#ffebba" toneMapped={false}/>
    </mesh>
    <TrailBeacon day={day} label={destination.label} sign={sign} beam={beam}/>
  </>;
}
