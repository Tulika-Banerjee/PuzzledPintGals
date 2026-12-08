const east = [[.416,.334],[.808,.334],[.808,.916],[.416,.916]];
const west = [[-1.465,.965],[-.106,.965],[-.106,1.408],[-1.465,1.408]];

function blend(a,b,t) {
  return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
}

function approach(a,b,length) {
  return blend(a,b,length/Math.hypot(a[0]-b[0],a[1]-b[1]));
}

function lane(points) {
  const curve = points.flatMap((point,i)=>{
    const enter = approach(point,points.at(i-1),.030);
    const exit = approach(point,points[(i+1)%points.length],.030);
    return Array.from({length:7},(_,j)=>{
      const t=j/6;
      return blend(blend(enter,point,t),blend(point,exit,t),t);
    });
  });
  let length=0;
  const segments=curve.map((start,i)=>{
    const end=curve[(i+1)%curve.length];
    const width=Math.hypot(end[0]-start[0],end[1]-start[1]);
    const begin=length;
    length+=width;
    return {start,end,begin,width};
  });
  return { segments, length };
}

const eastbound=lane(east);
const westbound=lane(west);
export const traffic = [
  { name:'Waymo Spring Street', type:'car', lane:eastbound, start:.03, pace:.145 },
  { name:'Waymo West Peachtree', type:'car', lane:eastbound, start:.53, pace:.138 },
  { name:'Waymo Baker Street', type:'car', lane:westbound, start:.34, pace:.151 },
  { name:'Campus cyclist', type:'bike', lane:eastbound, start:.76, pace:.103, color:'#835045' },
  { name:'Midtown cyclist', type:'bike', lane:westbound, start:.82, pace:.101, color:'#547e73' },
];

export function sampleLane(route,distance) {
  const offset = ((distance % route.length) + route.length) % route.length;
  const portion = route.segments.find(segment=>offset < segment.begin+segment.width) ?? route.segments.at(-1);
  const [x,z] = blend(portion.start,portion.end,(offset-portion.begin)/portion.width);
  return { x,z, dx:(portion.end[0]-portion.start[0])/portion.width, dz:(portion.end[1]-portion.start[1])/portion.width };
}

export function laneBlocked(route,distance,obstacles,lookAhead,width) {
  const start=sampleLane(route,distance);
  const relevant=obstacles.filter(([x,z,r])=>
    Math.hypot(x-start.x,z-start.z) <= lookAhead+width+r &&
    (x-start.x)*start.dx+(z-start.z)*start.dz >= -.014);
  if (!relevant.length) return false;
  for (let advance=.012;advance<=lookAhead+.012;advance+=.014) {
    const {x,z}=sampleLane(route,distance+advance);
    if (relevant.some(([ox,oz,r])=>Math.hypot(x-ox,z-oz)<width+r)) return true;
  }
  return false;
}

export function trafficPace(agent,blocked,dt) {
  agent.hold = blocked ? .36 : Math.max(0,agent.hold-dt);
  const target = agent.hold ? 0 : agent.config.pace;
  agent.speed += (target-agent.speed)*(1-Math.exp(-dt*(agent.hold ? 15 : 3.4)));
  if (agent.hold && agent.speed < .003) agent.speed=0;
  return agent.speed*dt;
}
