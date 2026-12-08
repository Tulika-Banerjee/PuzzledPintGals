import React, { useLayoutEffect, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { MathUtils } from 'three';
import { cafeGuests, neighbors, pedestrianWalks, streetDogs, walkingPairs } from './streetLife';
import { pedestrianSurface } from './streetPlan';
import { armPose, footPose, streetCharacterHeight } from './walkingMotion';
import { StreetDog, StreetPerson } from './StreetPeople';

function winterRoutes(map) {
  return pedestrianWalks.flatMap((points, index) => {
    if (!points) return [];
    const [first, last] = [points[0], points.at(-1)];
    const direct = points.every((point, i) => !i || map.pedestrianSegment(points[i-1], point));
    const path = direct ? points : map.pedestrianRoute(first, last);
    const legs = path.slice(1).map((end, i) => ({
      start: path[i], end, length: Math.hypot(end[0] - path[i][0], end[1] - path[i][1]),
    })).filter(leg => leg.length > .003);
    const length = legs.reduce((sum, limb) => sum + limb.length, 0);
    if (length < .06 || length > 2 || pedestrianSurface(...first) === 'open') return [];
    return [{ index, legs, length }];
  });
}

function walkDog(route,map,groundAt,x,z,moving,clock,petting,outdoor) {
  const { model, dog, leash, paws, tail } = route;
  const yaw = model.rotation.y;
  const sideX = Math.cos(yaw), sideZ = -Math.sin(yaw);
  const forwardX = -Math.sin(yaw), forwardZ = -Math.cos(yaw);
  const clear = ([px,pz]) => {
    const surface = pedestrianSurface(px,pz);
    return (surface === 'sidewalk' || surface === 'crosswalk') && map.canCross([x,z],[px,pz]);
  };
  const offsets = [[.031,.021],[-.030,.021],[0,-.028]];
  const [dogX,dogZ] = offsets.map(([side,ahead]) => [x+side*sideX+ahead*forwardX,z+side*sideZ+ahead*forwardZ]).find(clear) ?? [x,z];
  dog.position.set(dogX,groundAt(dogX,dogZ)+(moving ? Math.abs(Math.sin(clock*16))*.0012 : 0),dogZ);
  dog.rotation.y = petting ? Math.atan2(dogX-outdoor.x,dogZ-outdoor.z) : yaw;
  const wag = Math.sin(clock * (petting ? 26 : moving ? 12 : 7));
  tail.rotation.y = wag * (petting ? .74 : .32);
  for (let i = 0; i < paws.length; i++) paws[i].rotation.x = (i === 0 || i === 3 ? 1 : -1) * (moving ? wag * .38 : 0);
  leash.setXYZ(0,x+sideX*.010+forwardX*.004,model.position.y+.024,z+sideZ*.010+forwardZ*.004);
  leash.setXYZ(1,dogX+forwardX*.009,dog.position.y+.018,dogZ+forwardZ*.009);
  leash.needsUpdate = true;
}

export default function AtlantaPedestrians({ survey, explorer }) {
  const models = useRef([]);
  const paths = useRef([]);
  const clock = useRef(0);
  const dogs = useRef({});
  const leashes = useRef({});
  useLayoutEffect(() => {
    // The parent populates the survey and assigns the sidewalk routes before the first frame.
    return () => {
      explorer.current.nearbyNeighbor = null;
      explorer.current.nearbyDog = null;
      explorer.current.streetOccupants = [];
    };
  }, [explorer]);

  useFrame(({camera},delta) => {
    if (!survey.current) return;
    if (paths.current.length === 0) {
      function prepare(route) {
        const model = models.current[route.index];
        const limbs = { sleeve: [], leg: [], knee: [], shoe: [] };
        model.traverse(object => { if (limbs[object.name]) limbs[object.name].push(object); });
        model.visible = true;
        const name = neighbors[route.index].name;
        const dog = dogs.current[name];
        const paws = [];
        if (dog) dog.traverse(object => { if (object.name === 'dog leg') paws.push(object); });
        const detailed = model.getObjectByName('Detailed outfit');
        const distant = model.getObjectByName('Distant outfit');
        const distantStride = distant.children.filter(object => object.name === 'Distant stride');
        return { ...route, model, limbs, dog, paws, tail:dog?.getObjectByName('tail'), leash:leashes.current[name],
          detailed, distant, distantStride };
      }
      const walkers = winterRoutes(survey.current.map).map(prepare);
      const companions = walkingPairs.flatMap(([primary,secondary]) => {
        const leader = walkers.find(route => neighbors[route.index].name === primary);
        if (!leader) return [];
        const index = neighbors.findIndex(person=>person.name===secondary);
        leader.companionIndex = index;
        return [prepare({ index, legs:leader.legs, length:leader.length, leader })];
      });
      paths.current = [...walkers,...companions];
    }
    const dt = Math.min(delta,.085);
    clock.current += dt;
    const { outdoor, talkingTo } = explorer.current;
    let nearest = null;
    let nearDistance = .10;
    let nearbyDog = null, dogDistance = .070;
    const { map, groundAt } = survey.current;
    const occupants = [];
    for (const route of paths.current) {
      const { index, model, limbs, legs, length } = route;
      const visitor = neighbors[index];
      const speaking = talkingTo === index;
      const dogName = streetDogs[visitor.name]?.name;
      const petting = dogName && explorer.current.animalAction?.id === dogName && performance.now()<explorer.current.animalAction.until;
      const chatting = petting || speaking || talkingTo === route.companionIndex && route.companionIndex !== undefined ||
        talkingTo === route.leader?.index && Boolean(route.leader);
      if (route.leader) route.elapsed = route.leader.elapsed;
      else if (!chatting || route.elapsed === undefined) route.elapsed = (route.elapsed ?? index * 1.39) + dt;
      const duration = length / (.054 + ((route.leader?.index ?? index) % 3) * .007);
      const cycle = route.elapsed / (duration + 1.3);
      const reverse = Math.floor(cycle) % 2 !== 0;
      const progress = Math.min(1,(cycle % 1) * (duration + 1.3) / duration);
      let distance = (reverse ? 1 - progress : progress) * length;
      let limb = legs.at(-1);
      for (const candidate of legs) {
        limb = candidate;
        if (distance <= candidate.length) break;
        distance -= candidate.length;
      }
      const t = Math.min(1,distance / limb.length);
      let x = MathUtils.lerp(limb.start[0],limb.end[0],t);
      let z = MathUtils.lerp(limb.start[1],limb.end[1],t);
      if (route.leader) {
        const dx=(limb.end[0]-limb.start[0])/limb.length, dz=(limb.end[1]-limb.start[1])/limb.length;
        const spots=[[-dz*.028,dx*.028],[dz*.028,-dx*.028],[-dx*.031,-dz*.031]];
        const side=spots.find(([ox,oz])=>survey.current.map.pedestrianSegment([x,z],[x+ox,z+oz]));
        if (side) { x+=side[0];z+=side[1]; }
      }
      if (!chatting && Math.hypot(outdoor.x-x,outdoor.z-z) < .040) {
        const sideX = (limb.end[1]-limb.start[1])/limb.length;
        const sideZ = (limb.start[0]-limb.end[0])/limb.length;
        for (const side of [1,-1]) {
          const nx = x+side*sideX*.023, nz = z+side*sideZ*.023;
          if (Math.hypot(outdoor.x-nx,outdoor.z-nz) < .025) continue;
          if (!survey.current.map.pedestrianSegment([x,z],[nx,nz])) continue;
          x = MathUtils.damp(model.position.x,nx,19,dt);
          z = MathUtils.damp(model.position.z,nz,19,dt);
          break;
        }
      }
      const moving = !chatting && progress < 1;
      route.stride = (route.stride ?? index * .19) + (moving ? dt * (1.40 + .11 * (index % 3)) : 0);
      route.effort = MathUtils.damp(route.effort ?? 0, Number(moving), 10, dt);
      const bob = -.008 * Math.cos(route.stride * Math.PI * 4) * route.effort;
      model.position.set(x,groundAt(x,z),z);
      const close = camera.position.distanceToSquared(model.position) < .94**2;
      route.detailed.visible = close;
      route.distant.visible = !close;
      const facing = speaking ? Math.atan2(x - outdoor.x,z - outdoor.z)
        : Math.atan2(limb.start[0] - limb.end[0],limb.start[1] - limb.end[1]) + (reverse ? Math.PI : 0);
      const angle = facing - model.rotation.y;
      model.rotation.y += Math.atan2(Math.sin(angle),Math.cos(angle)) * (1 - Math.exp(-dt * 8));
      for (let i = 0; i < 2; i++) {
        const phase = route.stride + i * .5;
        const foot = footPose(phase,route.effort,bob + .031 * route.effort);
        limbs.leg[i].position.y = foot.height;
        limbs.leg[i].rotation.x = foot.hip;
        limbs.knee[i].rotation.x = foot.knee;
        limbs.shoe[i].rotation.x = foot.boot;
        limbs.sleeve[i].rotation.x = armPose(phase,route.effort).shoulder * (route.dog && i === 1 ? .35 : .8);
        route.distantStride[i].rotation.x = Math.sin(phase*Math.PI*2)*.31*route.effort;
      }
      occupants.push([x,z,.011]);
      if (route.dog) {
        walkDog(route,map,groundAt,x,z,moving,clock.current,petting,outdoor);
        const position = route.dog.position;
        const near = Math.hypot(position.x-outdoor.x,position.z-outdoor.z);
        if (near<dogDistance && map.canCross([outdoor.x,outdoor.z],[position.x,position.z])) {
          nearbyDog=dogName;
          dogDistance=near;
        }
        occupants.push([route.dog.position.x,route.dog.position.z,.010]);
      }
      const gap = Math.hypot(outdoor.x - x,outdoor.z - z);
      if (gap < nearDistance && survey.current.map.canCross([outdoor.x,outdoor.z],[x,z])) {
        nearDistance = gap;
        nearest = { ...visitor, index };
      }
    }
    for (const guest of cafeGuests) {
      const [x,z] = guest.at;
      occupants.push([x,z,.016]);
      const gap=Math.hypot(outdoor.x-x,outdoor.z-z);
      if (gap < nearDistance && survey.current.map.canCross([outdoor.x,outdoor.z],[x,z])) {
        nearDistance=gap;
        nearest={...guest,index:guest.talkIndex};
      }
    }
    explorer.current.nearbyNeighbor = nearest;
    explorer.current.nearbyDog = nearbyDog;
    if (explorer.current.cafeServer) occupants.push(explorer.current.cafeServer);
    explorer.current.streetOccupants = occupants;
  });
  return <group name="Atlanta pedestrians">
    {neighbors.map((person,index) => <StreetPerson key={person.name} person={person}
      size={streetCharacterHeight * (.92 + .075 * (index % 3))} personRef={model => { models.current[index] = model; }}/>)}
    {Object.entries(streetDogs).map(([name,config]) => <StreetDog key={name} config={config} explorer={explorer}
      dogRef={model => { dogs.current[name] = model; }} leashRef={attribute => { leashes.current[name] = attribute; }}/>)}

  </group>;
}
