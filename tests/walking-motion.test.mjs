import test from 'node:test';
import assert from 'node:assert/strict';
import { advanceStride, armPose, cameraBoom, clearOfPedestrians, footPose, legLength, moveWalker, strideLength,
  streetCharacterHeight, streetMeters, trailLookAhead } from '../src/components/atlanta/walkingMotion.js';
import { neighborhoodFacade } from '../src/components/atlanta/buildingScale.js';

function ankle({ height, hip, knee }) {
  return {
    forward: legLength.thigh*Math.sin(hip) + legLength.shin*Math.sin(hip+knee),
    elevation: height-legLength.thigh*Math.cos(hip)-legLength.shin*Math.cos(hip+knee),
  };
}

test('the driven foot stays on the ground during stance and lifts during swing', () => {
  const first = ankle(footPose(.08,1));
  const second = ankle(footPose(.45,1));
  const raised = ankle(footPose(.79,1));
  assert.ok(Math.abs(first.elevation-.05) < .001);
  assert.ok(Math.abs(second.elevation-.05) < .001);
  assert.ok(Math.abs(first.forward-second.forward-.37*strideLength) < .001);
  assert.ok(raised.elevation > .09);
  assert.ok(Math.abs(ankle(footPose(.9,0)).forward) < .001);
});

test('walking accelerates, keeps diagonal input at walking pace, and stops at collisions', () => {
  const walker = { x: 0, z: 0, yaw: 0 };
  const keys = new Set(['forward','right']);
  moveWalker(walker,keys,.016,1.3,()=>true);
  assert.ok(Math.hypot(walker.x,walker.z) < 1.3*.016*.25);
  for (let frame=0; frame<60; frame++) moveWalker(walker,keys,.016,1.3,()=>true);
  assert.ok(Math.abs(Math.hypot(walker.vx,walker.vz)-1.3) < .001);
  const wall = walker.x + .05;
  for (let frame=0; frame<40; frame++) moveWalker(walker,keys,.016,1.3,x=>x<=wall);
  assert.ok(walker.x<=wall);
  keys.clear();
  for (let frame=0; frame<40; frame++) moveWalker(walker,keys,.016,1.3,x=>x<=wall);
  assert.equal(walker.vx,0);
  assert.equal(walker.vz,0);
});

test('crowd collisions check the whole step and allow walking away from contact', () => {
  const crowd = [[.05,0,.014]];
  assert.equal(clearOfPedestrians([0,0],[.1,0],crowd,.010),false);
  assert.equal(clearOfPedestrians([0,.026],[.1,.026],crowd,.010),true);
  assert.equal(clearOfPedestrians([.045,0],[.025,0],crowd,.010),true);
});

test('shoulders counter the leading foot and guided travel cannot force rapid footfalls', () => {
  const trailingArm = armPose(0,1);
  const leadingArm = armPose(.5,1);
  assert.ok(trailingArm.shoulder < -.25);
  assert.ok(leadingArm.shoulder > .34);
  assert.ok(leadingArm.elbow > trailingArm.elbow);
  assert.equal(armPose(.5,0).shoulder,0);
  assert.ok(advanceStride(0,streetCharacterHeight,streetCharacterHeight,.05)<.10);
});

test('short and tall background buildings both reserve a human-height doorway', () => {
  for (const height of [.33,1.12]) {
    const facade = neighborhoodFacade(.32,.25,height);
    const door = height*facade.groundRatio*facade.doorRatio;
    assert.ok(Math.abs(door/streetMeters-2.19)<.0001);
    assert.ok(door>streetCharacterHeight*1.3);
    assert.ok(facade.rows>=1);
  }
  assert.ok(neighborhoodFacade(.32,.25,.92).rows>neighborhoodFacade(.32,.25,.37).rows);
});

test('holding boost increases free-walk speed and keeps swept collision checks', () => {
  const walker={x:0,z:0,yaw:0};
  const keys=new Set(['forward','boost']);
  for(let frame=0;frame<80;frame++) moveWalker(walker,keys,.016,1,()=>true);
  assert.ok(walker.vz< -1.80);
  const z=walker.z;
  moveWalker(walker,keys,.08,1,()=>true,(_,end)=>end[1]>=z);
  assert.equal(walker.z,z);
});

test('running lifts the swing leg higher and increases cadence', () => {
  assert.ok(ankle(footPose(.66,1,0,1)).elevation > ankle(footPose(.66,1)).elevation + .07);
  assert.ok(Math.abs(ankle(footPose(.36,1,0,1)).elevation - .05) < .001);
  assert.ok(advanceStride(0,1,1,.016,1) > advanceStride(0,1,1,.016));
});

test('the camera stops just before a wall and eases back as space opens up', () => {
  const constrained=cameraBoom(.23,.23,distance=>distance<.124,.016);
  assert.ok(constrained<.124 && constrained>.123);
  const recovering=cameraBoom(constrained,.23,()=>true,.016);
  assert.ok(recovering>constrained && recovering<.15);
});

test('guided camera lookahead starts turning before the walker rounds a corner', () => {
  const trail=[[0,0],[0,1],[2,1]];
  assert.deepEqual(trailLookAhead(0,.75,trail,1,.5),[.25,1]);
  assert.deepEqual(trailLookAhead(1.75,1,trail,2,.5),[2,1]);
});
