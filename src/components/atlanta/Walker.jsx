import React, { useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

import { advanceStride, armPose, cameraBoom, footPose } from './walkingMotion';
import { DetectiveArm, DetectiveLeg, DetectiveTorso } from './DetectiveOutfit';
import LimeScooter from './LimeScooter';
import { detectiveAppearance } from './detectiveAppearance';
import PriyaBeagle from './PriyaBeagle';

export default function Walker({ explorer, walker, ground, groundAt, height, cameraScale = height, canSee, canRide = false, aerial = false, reducedMotion = false, friend }) {
  const { camera, scene } = useThree();
  const appearance = detectiveAppearance(friend);
  const body = useRef(null);
  const upper = useRef(null);
  const legs = [useRef(null), useRef(null)];
  const arms = [useRef(null), useRef(null)];
  const knees = [useRef(null), useRef(null)];
  const boots = [useRef(null), useRef(null)];
  const elbows = [useRef(null), useRef(null)];
  const scooter = useRef(null);
  const wheels = [useRef(null), useRef(null)];
  const pose = useRef({ x: walker.x, z: walker.z, step: 0, effort: 0, facing: walker.yaw, target: new Vector3(), hip: new Vector3() });
  const petTarget = useRef(new Vector3());
  const sole = useRef(new Vector3());
  const cameraPose = useRef({ zoom:0, position:new Vector3(), rotation:new Quaternion(), look:new Matrix4() });

  useFrame((_, delta) => {
    const previous = pose.current;
    const dx = walker.x - previous.x, dz = walker.z - previous.z;
    const travel = Math.hypot(dx, dz);
    const dt = Math.min(Math.max(delta,0),.085);
    const moving = travel > height * .00015 && travel < height;
    const riding = canRide && Boolean(walker.riding);
    const speed = moving && dt > 0 ? travel / (dt * height) : 0;
    const run = previous.run = MathUtils.damp(previous.run || 0, walker.running ? MathUtils.smoothstep(speed,.95,2.4) : 0, 7, dt);
    previous.x = walker.x;
    previous.z = walker.z;
    if (moving) {
      const turn = Math.atan2(dx,-dz)-previous.facing;
      previous.facing += Math.atan2(Math.sin(turn),Math.cos(turn)) * (1-Math.exp(-dt*10));
      if (!riding) previous.step = advanceStride(previous.step,travel,height,dt,run);
      else for (const wheel of wheels) wheel.current.rotation.x -= travel / (height * .070);
    }
    const action=explorer?.current.animalAction;
    const now=performance.now();
    const petting=!moving && !riding && action && action.id!=='geese' && now<action.until;
    const dog=petting ? scene.getObjectByName(action.id) : null;
    const reach=previous.reach=MathUtils.damp(previous.reach??0,Number(Boolean(dog)),10,dt);
    if (dog) {
      dog.getWorldPosition(petTarget.current);
      const heading=Math.atan2(petTarget.current.x-walker.x,walker.z-petTarget.current.z);
      const turn=heading-previous.facing;
      previous.facing+=Math.atan2(Math.sin(turn),Math.cos(turn))*(1-Math.exp(-dt*12));
    }
    const petStroke=(dog && !reducedMotion ? Math.sin((now-action.started)*.012) : 0)*reach;
    const effort = MathUtils.smoothstep(speed,.035,.60);
    previous.effort = MathUtils.damp(previous.effort,effort,11,dt);
    const cycle = previous.step*Math.PI*2;
    const bob = riding ? .111 : -(.009 + .007 * run) * Math.cos(cycle*2) * previous.effort - .02 * run;
    const swing = Math.cos(cycle)*previous.effort;
    upper.current.rotation.z = riding ? 0 : Math.sin(cycle)*previous.effort*.022;
    upper.current.rotation.y = riding ? 0 : -swing*(.064 + .054 * run);
    upper.current.rotation.x = riding ? .055 : -.028*previous.effort - .115 * run - .62*reach;
    // Lean around the hips so the coat stays connected as the chest tilts.
    const hip = previous.hip.set(0,.40,0).applyQuaternion(upper.current.quaternion);
    upper.current.position.set(-hip.x,.40 + bob - hip.y - .034*reach,-hip.z);
    const floor = groundAt ? groundAt(walker.x,walker.z) : ground;
    previous.cameraFloor = MathUtils.damp(previous.cameraFloor ?? floor,floor,14,dt);
    body.current.position.set(walker.x,floor,walker.z);
    body.current.rotation.y = -previous.facing;
    if (scooter.current) scooter.current.visible = riding;
    for (let side = 0; side < 2; side++) {
      const phase = previous.step + side*.5;
      const stance = footPose(phase,previous.effort,bob + .02 * run,run);
      const spread = riding ? .038 : .058;
      legs[side].current.position.set(side ? spread : -spread, riding ? .523 : stance.height, riding ? (side ? .096 : -.095) : 0);
      legs[side].current.rotation.x = riding ? .17 : stance.hip;
      knees[side].current.rotation.x = riding ? -.21 : stance.knee;
      const boot=boots[side].current;
      boot.rotation.x = riding ? .04 : stance.boot;
      if (!riding) {
        boot.updateWorldMatrix(true,false);
        const heel=sole.current.set(0,-.036,.008).applyMatrix4(boot.matrixWorld);
        const heelClearance=(groundAt ? groundAt(heel.x,heel.z) : floor)-heel.y;
        const toe=sole.current.set(0,-.034,-.078).applyMatrix4(boot.matrixWorld);
        const toeClearance=(groundAt ? groundAt(toe.x,toe.z) : floor)-toe.y;
        legs[side].current.position.y+=MathUtils.clamp(Math.max(heelClearance,toeClearance)/height,0,.27);
      }
      const arm = armPose(phase,previous.effort,run);
      // The bag sits on the right hip, so that side clears it with a
      // slightly wider, shorter swing.
      arms[side].current.rotation.x = riding ? 1.09 : arm.shoulder*(side ? .91 : 1) + reach*(side ? 1.02 : .24) + (side ? .15*petStroke : 0);
      arms[side].current.rotation.z = riding ? 0 : (side ? 1.27 : -1)*arm.roll;
      elbows[side].current.rotation.x = riding ? .18 : arm.elbow + (side ? .34*reach : 0);
    }

    const sx=Math.sin(walker.yaw), cz=Math.cos(walker.yaw);
    const pitch=MathUtils.clamp(walker.pitch-.29,-1.03,.56);
    const boom=cameraBoom(previous.boom,cameraScale*2.45,
      distance=>canSee(walker.x-sx*distance,walker.z+cz*distance),dt);
    previous.boom=boom;
    const lift=height*1.09-Math.tan(pitch)*(boom+cameraScale*.42);
    const shot = cameraPose.current;
    const goal = Number(aerial);
    shot.zoom = reducedMotion ? goal : MathUtils.damp(shot.zoom,goal,4.7,dt);
    if (Math.abs(shot.zoom-goal)<.001) shot.zoom = goal;
    const zoom = MathUtils.smoothstep(shot.zoom,0,1);
    shot.position.set(walker.x-sx*boom,previous.cameraFloor+lift,walker.z+cz*boom);
    const horizontal=Math.cos(pitch);
    previous.target.set(sx*horizontal,Math.sin(pitch),-cz*horizontal).add(shot.position);
    if (zoom > 0) {
      // Fit the complete city even when the device is held vertically.
      const vertical = Math.max(5.65,3.16/(Math.tan(MathUtils.degToRad(camera.fov / 2))*Math.min(1,camera.aspect)));
      const {yaw:orbit,pitch:tilt}=explorer.current.aerialView;
      const radius=vertical*Math.tan(tilt);
      shot.position.set(
        MathUtils.lerp(shot.position.x,Math.sin(orbit)*radius,zoom),
        MathUtils.lerp(shot.position.y,ground+vertical,zoom),
        MathUtils.lerp(shot.position.z,Math.cos(orbit)*radius,zoom)
      );
      previous.target.lerp(previous.hip.set(0,ground+.05,0),zoom);
    }
    camera.position.copy(shot.position);
    camera.quaternion.copy(shot.rotation.setFromRotationMatrix(shot.look.lookAt(shot.position,previous.target,camera.up)));
  });

  return <>
    {friend === 'priya' && <PriyaBeagle explorer={explorer} walker={walker} ground={ground} groundAt={groundAt} height={height} canSee={canSee}/>}
    <group ref={body} scale={height} name="Walking character">
    {canRide && <group ref={scooter} visible={false}><LimeScooter wheels={wheels}/></group>}
    <mesh rotation={[-Math.PI/2,0,0]} position={[0,.006,0]}>
      <circleGeometry args={[.185,24]}/><meshBasicMaterial color="#263445" transparent opacity={.19} depthWrite={false}/>
    </mesh>
    <group ref={upper} name={appearance.name + ' outfit'}>
      <DetectiveTorso appearance={appearance}/>
      {[-1,1].map((side,i) => <group key={side} ref={arms[i]} position={[side*.119,.661,0]}>
        <DetectiveArm side={side} elbow={elbows[i]} appearance={appearance}/>
      </group>)}
    </group>
    {[-1,1].map((side,i) => <group key={side} ref={legs[i]} position={[side*.058,.40,0]}>
      <DetectiveLeg knee={knees[i]} boot={boots[i]} appearance={appearance}/>
    </group>)}
    </group>
  </>;
}
