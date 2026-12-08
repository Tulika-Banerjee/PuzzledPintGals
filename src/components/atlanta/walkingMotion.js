export const detectiveMeters = 1.62;
// The city is condensed, with people and street-level fittings sharing a scale.
export const streetMeters = .035;
export const streetCharacterHeight = detectiveMeters * streetMeters;
export const streetWalkingPace = 2.18 * streetMeters;
export const guidedWalkingPace = 2.82 * streetMeters;
export const indoorWalkingPace = 1.66;
export const stadiumScale = [48.77 / 24, 1.55, 109.728 / 43];

const thigh = .205;
const shin = .193;
const stance = .54;
export const strideLength = .70;
export const legLength = { thigh, shin };

const smooth = x => x * x * (3 - 2 * x);
const clamp = (x,a,b) => Math.max(a,Math.min(b,x));

export function advanceStride(phase, travel, height, dt, run = 0) {
  // Guidance moves briskly through compressed city blocks. Bound cadence so
  // the faster camera travel does not turn into tiny, rapid footsteps.
  return (phase + Math.min(travel/(height*(strideLength + .61 * run)),dt*(1.86 + .30 * run))) % 1;
}

export function armPose(phase, effort, run = 0) {
  const shoulder = -Math.cos((phase-.025)*Math.PI*2);
  return {
    shoulder: shoulder * effort * (shoulder>0 ? .38 + .11 * run : .29 + .16 * run) - .09 * run,
    elbow: .14 + effort*(.075 + .22*Math.max(0,shoulder)) + .77 * run,
    roll: .046 + effort*(.025 + .016*Math.max(0,-shoulder)),
  };
}

export function footPose(phase, effort, pelvisOffset = 0, run = 0) {
  const step = ((phase % 1) + 1) % 1;
  const contact = stance - .14 * run;
  const planted = step < contact;
  const swing = planted ? 0 : (step-contact) / (1-contact);
  const halfReach = (strideLength + .61 * run) * contact / 2;
  const forward = effort * (halfReach * (planted ? 1-2*step/contact : 2*smooth(swing)-1) - .019 * run);
  const lift = (.052 + .073 * run) * effort * Math.sin(Math.PI*(swing + .15 * run * Math.sin(Math.PI*swing)));
  const reach = Math.sqrt(Math.max(0,(thigh+shin-.002)**2 - forward**2));
  const down = Math.min(.394 - .051 * effort - .010 * run + pelvisOffset - lift,reach);
  const distance = clamp(Math.hypot(forward,down),.05,thigh+shin-.0001);
  const knee = -(Math.PI - Math.acos(clamp((thigh**2+shin**2-distance**2)/(2*thigh*shin),-1,1)));
  const hip = Math.atan2(forward,down) +
    Math.acos(clamp((thigh**2+distance**2-shin**2)/(2*thigh*distance),-1,1));
  const roll = planted ? .18 * run * smooth(clamp((step / contact - .68) / .32,0,1)) : .18 * run * (1 - swing) + lift * .64;
  return { height: down + .05 + lift, hip, knee, boot: -hip-knee + roll };
}

export function moveWalker(walker, keys, dt, pace, canMove, canCross, boost = 1.86) {
  const forward = Number(keys.has('forward')) - Number(keys.has('backward')) + (walker.touch?.[1] ?? 0);
  const sideways = Number(keys.has('right')) - Number(keys.has('left')) + (walker.touch?.[0] ?? 0);
  const commanded = Boolean(forward || sideways);
  const speed = commanded ? pace * (keys.has('boost') ? boost : 1) / Math.max(1,Math.hypot(forward,sideways)) : 0;
  const x = (Math.sin(walker.yaw) * forward + Math.cos(walker.yaw) * sideways) * speed;
  const z = (-Math.cos(walker.yaw) * forward + Math.sin(walker.yaw) * sideways) * speed;
  const blend = 1 - Math.exp(-dt * (commanded ? 10 : 14));
  walker.vx = (walker.vx || 0) + (x-(walker.vx || 0))*blend;
  walker.vz = (walker.vz || 0) + (z-(walker.vz || 0))*blend;
  if (!commanded && Math.hypot(walker.vx,walker.vz) < pace*.035) {
    walker.vx = 0;
    walker.vz = 0;
  }
  const nx = walker.x + walker.vx * dt;
  const nz = walker.z + walker.vz * dt;
  if (canMove(nx,walker.z) && (!canCross || canCross([walker.x,walker.z],[nx,walker.z]))) walker.x = nx;
  else walker.vx = 0;
  if (canMove(walker.x,nz) && (!canCross || canCross([walker.x,walker.z],[walker.x,nz]))) walker.z = nz;
  else walker.vz = 0;
  return commanded;
}

export function clearOfPedestrians(a, b, pedestrians, radius) {
  const dx = b[0] - a[0], dz = b[1] - a[1];
  const length = dx*dx + dz*dz;
  if (length === 0) return true;
  for (const [x,z,otherRadius] of pedestrians) {
    const ox = a[0]-x, oz = a[1]-z;
    const clearance = radius + otherRadius;
    const projection = ox*dx + oz*dz;
    // Allow a step away if someone just walked into the same space.
    if (ox*ox + oz*oz < clearance*clearance && projection >= 0) continue;
    const closest = clamp(-projection / length,0,1);
    if ((ox+dx*closest)**2 + (oz+dz*closest)**2 < clearance*clearance) return false;
  }
  return true;
}

export function cameraBoom(previous, maximum, clearAt, dt) {
  let allowed=maximum;
  if(!clearAt(maximum)) {
    let clear=0, blocked=maximum;
    for(let i=0;i<9;i++) {
      const probe=(clear+blocked)/2;
      if(clearAt(probe)) clear=probe;
      else blocked=probe;
    }
    allowed=clear;
  }
  if(previous === undefined || previous >= allowed) return allowed;
  return allowed+(previous-allowed)*Math.exp(-dt*6);
}

export function trailLookAhead(x,z,points,index,reach) {
  let ax=x, az=z;
  for(let i=index;i<points.length;i++) {
    const [bx,bz]=points[i];
    const length=Math.hypot(bx-ax,bz-az);
    if(length>=reach && length>0) return [ax+(bx-ax)*reach/length,az+(bz-az)*reach/length];
    reach-=length;
    ax=bx; az=bz;
  }
  return [ax,az];
}
