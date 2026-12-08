import React, { useEffect, useMemo } from 'react';
import { CanvasTexture, DoubleSide, SRGBColorSpace, Vector3 } from 'three';
import { STREET, noise } from './AtlantaSkyline';
import { finishMaterial } from './SurfaceFinish';
import { crossingWidth, footwayWidth, footways, litterBins, plazas, roadEnds, roadSigns, shelters, sidewalkWidth, streetCorners,
  streetFixtures, streetNameWidth, streetPoint, streets, trafficSigns } from './streetPlan';

function piece(street, start, end, across, width, y, depth) {
  const [x,z]=streetPoint(street,(start+end)/2,across);
  return [[x,STREET+y,z],street.axis==='x' ? [end-start,depth,width] : [width,depth,end-start]];
}

function strip(street, across, ramps) {
  const holes=streets.filter(other=>other.axis!==street.axis && across>=other.from && across<=other.to)
    .map(other=>[other.center-other.width/2,other.center+other.width/2]);
  if (ramps) for (const along of street.crossings) holes.push([along-crossingWidth*.51,along+crossingWidth*.51]);
  let from=street.from;
  const spans=[];
  for (const [left,right] of holes.sort((a,b)=>a[0]-b[0])) {
    if (right<=from || left>=street.to) continue;
    if (left>from) spans.push([from,left]);
    from=Math.max(from,right);
  }
  if (from<street.to) spans.push([from,street.to]);
  return spans;
}

const roadPieces=streets.map((street,i)=>piece(street,street.from,street.to,street.center,street.width,.0015+i*.000025,.006));
const sidewalks=streets.flatMap(street=>[-1,1].flatMap(side=>{
  const across=street.center+side*(street.width+sidewalkWidth)/2;
  return strip(street,across,false).map(([a,b])=>piece(street,a,b,across,sidewalkWidth,.005,.008));
}));
const curbs=streets.flatMap(street=>[-1,1].flatMap(side=>{
  const across=street.center+side*(street.width/2+.0023);
  return strip(street,across,true).map(([a,b])=>piece(street,a,b,across,.005,.006,.009));
}));
const crossings=streets.flatMap(street=>street.crossings.flatMap(along=>Array.from({length:6},(_,i)=>{
  const start=along-crossingWidth/2+(i+.22)*crossingWidth/6;
  return piece(street,start,start+.007,street.center,street.width*.91,.00482,.00030);
})));
const tactile=streets.flatMap(street=>street.crossings.flatMap(along=>[-1,1].map(side=>
  piece(street,along-.024,along+.024,street.center+side*(street.width/2+.009),.016,.010,.002))));
const centerLines=streets.flatMap(street=>strip(street,street.center,true).flatMap(([a,b])=> {
  const lines=[];
  for(let along=a+.027; along+.043<b-.015; along+=.109) {
    for (const side of [-1,1]) lines.push(piece(street,along,along+.050,street.center+side*.0034,.0023,.00478,.00028));
  }
  return lines;
}));
const sidewalkJoints=streets.flatMap(street=>[-1,1].flatMap(side=>{
  const across=street.center+side*(street.width+sidewalkWidth)/2;
  return strip(street,across,false).flatMap(([a,b])=>Array.from({length:Math.floor((b-a)/.062)},(_,i)=>
    piece(street,a+i*.062+.023,a+i*.062+.024,across,sidewalkWidth*.96,.0094,.0009)));
}));
const apron=plazas.map(([a,b,c,d])=>[[(a+b)/2,STREET+.00163,(c+d)/2],[b-a,.005,d-c]]);
const endPaving=roadEnds.map(({rect:[a,b,c,d]})=>[[(a+b)/2,STREET+.005,(c+d)/2],[b-a,.008,d-c]]);
const endCurbs=roadEnds.map(({street,end,bollards})=>
  piece(street,end-.002,end+.002,street.center,street.width,bollards.length ? .006 : .004,.009));
const stopBars=trafficSigns.filter(sign=>sign.type==='stop').map(({road,line})=>{
  const street=streets.find(item=>item.id===road);
  return piece(street,line-.003,line+.003,street.center-street.width*.24,street.width*.43,.005,.0004);
});
const pavedArms=footways.map(([[x,z],[endX,endZ]])=>[
  [(x+endX)/2,STREET+.0014,(z+endZ)/2],
  [Math.hypot(endX-x,endZ-z),.005,footwayWidth],
  Math.atan2(z-endZ,endX-x),
]);
const paveJunctions=[...new Map(footways.flat().map(point=>[point.join(','),point])).values()]
  .map(([x,z])=>[[x,STREET+.0024,z],[footwayWidth/2,.0015,footwayWidth/2]]);
const plazaJoints=plazas.flatMap(([left,right,front,back])=>{
  const joints=[];
  for(let x=left+.088;x<right-.022;x+=.088) {
    joints.push([[x,STREET+.00426,(front+back)/2],[.0010,.00018,back-front]]);
  }
  for(let z=front+.080;z<back-.022;z+=.080) {
    joints.push([[(left+right)/2,STREET+.00428,z],[right-left,.00018,.0010]]);
  }
  return joints;
});
const drains=streets.filter((_,i)=>i%2===0).flatMap(street=>[-1,1].map((side,i)=>{
  const along=street.from+(street.to-street.from)*(.31+.4*i);
  return { at:streetPoint(street,along,street.center+side*(street.width/2-.008)), rotation:street.axis==='x'?0:Math.PI/2 };
}));
const snow=streets.flatMap((street,k)=>[-1,1].flatMap(side=>strip(street,street.center+side*(street.width/2+.013),true).flatMap(([a,b],j)=>{
  const patches=[];
  for (let along=a+.044; along<b-.035; along+=.13) {
    const [x,z]=streetPoint(street,along,street.center+side*(street.width/2+.013+noise(j+along+k)*.008));
    patches.push([[x,STREET+.009,z],[street.axis==='x'?.032:.011,.006,street.axis==='x'?.011:.032]]);
  }
  return patches;
})));

function Batch({ pieces, color, finish, shape='box', walkSurface=false }) {
  if (!pieces.length) return null;
  return <instancedMesh userData={{walkSurface}} args={[undefined,undefined,pieces.length]} receiveShadow ref={mesh=>{
    if (!mesh) return;
    const matrix=mesh.matrix.clone();
    pieces.forEach(([at,size,turn=0],i)=>{
      matrix.makeRotationY(turn).scale(new Vector3(...size)).setPosition(...at);
      mesh.setMatrixAt(i,matrix);
    });
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
  }}>
    {shape==='box' ? <boxGeometry/> : <sphereGeometry args={[1,9,6]}/>}
    <meshStandardMaterial color={color} roughness={.79} {...finishMaterial(finish)}/>
  </instancedMesh>;
}

function Part({ at, size, color, metalness=0, finish }) {
  return <mesh position={at} castShadow receiveShadow>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} metalness={metalness} roughness={.62} {...finishMaterial(finish)}/>
  </mesh>;
}

export function Board({ label, height=.017, width=.121, color='#22594a', back=true }) {
  const map=useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=512; canvas.height=80;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=color; ctx.fillRect(0,0,512,80);
    ctx.strokeStyle='#e2eadb'; ctx.lineWidth=3; ctx.strokeRect(6,6,500,68);
    ctx.fillStyle='#fff9e8'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='700 42px sans-serif'; ctx.fillText(label,256,42,474);
    const texture=new CanvasTexture(canvas);
    texture.colorSpace=SRGBColorSpace; texture.anisotropy=6;
    return texture;
  },[label,color]);
  useEffect(()=>()=>map.dispose(),[map]);
  return <group name={label}>
    <Part at={[0,0,0]} size={[width,height,.003]} color={color} metalness={.37}/>
    {(back?[0,Math.PI]:[0]).map(turn=><group key={turn} rotation-y={turn}>
      <mesh position-z={.0018}><planeGeometry args={[width,height]}/><meshBasicMaterial map={map}/></mesh>
    </group>)}
  </group>;
}

function Pole({ height, at=[0,0,0], color='#474c48' }) {
  return <mesh position={[at[0],at[1]+height/2,at[2]]} castShadow>
    <cylinderGeometry args={[.0027,.0036,height,9]}/>
    <meshStandardMaterial color={color} metalness={.48} roughness={.52}/>
  </mesh>;
}

function StreetBlade({ label, y, rotation=0, width, height=.017, color }) {
  return <group position-y={y} rotation-y={rotation}>
    <Part at={[0,-height/2-.002,0]} size={[.013,.004,.007]} color="#606d67" metalness={.6}/>
    <Board label={label} width={width} height={height} color={color}/>
  </group>;
}

function Intersection({ corner }) {
  const {at:[x,z],signs,signal}=corner;
  return <group position={[x,STREET+.010,z]}>
    <Pole height={.114}/>
    {signs.map((label,i)=><StreetBlade key={label} label={label} y={.126+i*.032}
      rotation={i*Math.PI/2} width={streetNameWidth(label,true)}/>)}
    <Pole height={.012} at={[0,.1345,0]}/>
    {signal && <group position={[.023,0,.012]}>
      <Pole height={.128}/>
      <Part at={[.012,.123,0]} size={[.030,.004,.004]} color="#454747" metalness={.44}/>
      <Part at={[.027,.105,0]} size={[.015,.034,.009]} color="#695937" metalness={.24}/>
      {['#462929','#554831','#a1e2a0'].map((color,i)=><mesh key={color} position={[.027,.115-i*.010,.005]}>
        <circleGeometry args={[.0042,12]}/><meshBasicMaterial color={color}/>
      </mesh>)}
      <Part at={[0,.059,0]} size={[.011,.013,.008]} color="#ad9c70"/>
    </group>}
  </group>;
}

function useTrafficFace(type) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 160;
    const ctx = canvas.getContext('2d');
    const stop = type === 'stop';
    const sides = stop ? 8 : 4;
    const offset = stop ? Math.PI/8 : 0;
    ctx.beginPath();
    for (let i=0; i<sides; i++) {
      const angle = offset + i*Math.PI*2/sides;
      ctx.lineTo(80+74*Math.cos(angle),80+74*Math.sin(angle));
    }
    ctx.closePath();
    ctx.fillStyle = stop ? '#ad292d' : '#e5b948';
    ctx.fill();
    ctx.strokeStyle = stop ? '#fff4dd' : '#373025';
    ctx.lineWidth = 4;
    ctx.stroke();
    if (stop) {
      ctx.fillStyle = '#fff4dd';
      ctx.font = '800 40px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('STOP',80,82,113);
    } else {
      ctx.fillStyle = '#373025';
      ctx.beginPath();
      ctx.arc(85,54,8,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle = '#373025';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(62,88);ctx.lineTo(70,72);ctx.lineTo(81,68);ctx.lineTo(91,83);ctx.lineTo(104,88);
      ctx.moveTo(81,68);ctx.lineTo(78,94);ctx.lineTo(63,115);
      ctx.moveTo(78,94);ctx.lineTo(91,101);ctx.lineTo(95,115);
      ctx.stroke();
    }
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    return texture;
  },[type]);
  useEffect(() => () => map.dispose(),[map]);
  return map;
}

function TrafficSign({ sign }) {
  const { type, at:[x,z], rotation } = sign;
  const stop = type === 'stop';
  const map = useTrafficFace(type);
  const size = stop ? .045 : .049;
  return <group name={stop ? 'Stop sign' : 'Pedestrian crossing sign'} position={[x,STREET+.009,z]} rotation-y={rotation}>
    <Pole height={.134} at={[0,0,-.004]}/>
    <Part at={[0,.115,-.005]} size={[.012,.005,.004]} color="#858d7e" metalness={.6}/>
    <mesh position={[0,.116,.001]}>
      <planeGeometry args={[size,size]}/>
      <meshBasicMaterial map={map} transparent alphaTest={.32}/>
    </mesh>
    <mesh position={[0,.116,-.0012]} rotation-y={Math.PI}>
      <circleGeometry args={[size*.463,stop?8:4,stop?Math.PI/8:0]}/>
      <meshStandardMaterial color="#818b83" metalness={.55} roughness={.59}/>
    </mesh>
    {!stop && <Part at={[0,.083,0]} size={[.025,.009,.003]} color="#dfb54b"/>}
  </group>;
}

function RoadEnd({ bollards }) {
  return <group name="Closed road end">
    {bollards.map(([x,z]) => (
      <group key={x+','+z} position={[x,STREET+.009,z]}>
        <Pole height={.033} color="#545d54"/>
        <Part at={[0,.027,0]} size={[.008,.005,.008]} color="#deb875" metalness={.30}/>
      </group>
    ))}
  </group>;
}
function Bin({ at:[x,z] }) {
  return <group name="Street litter bin" position={[x,STREET+.010,z]}>
    <mesh position-y={.017} castShadow>
      <cylinderGeometry args={[.013,.011,.034,18]}/>
      <meshStandardMaterial color="#40534b" metalness={.42} roughness={.53}/>
    </mesh>
    {[.003,.030,.036].map(y=><mesh key={y} position-y={y}>
      <cylinderGeometry args={[.014,.014,.004,18]}/>
      <meshStandardMaterial color="#25382f" metalness={.52}/>
    </mesh>)}
    <mesh position={[0,.0381,0]} rotation-x={-Math.PI/2}>
      <circleGeometry args={[.010,18]}/><meshBasicMaterial color="#1a2220"/>
    </mesh>
  </group>;
}

function StreetFixture({ fixture }) {
  const { type, at:[x,z], size:[width,depth] } = fixture;
  const roadwork = type === 'cone' || type === 'barrier';
  const ground = STREET + (roadwork ? .0048 : .009);
  if (type === 'cone') return <group name="Traffic cone" position={[x,ground,z]}>
    <Part at={[0,.0017,0]} size={[width,.0034,depth]} color="#31363a"/>
    <mesh position-y={.013}>
      <cylinderGeometry args={[.002,.0062,.020,12]}/><meshStandardMaterial color="#de7949" roughness={.63}/>
    </mesh>
    <mesh position-y={.0142}>
      <cylinderGeometry args={[.0036,.0045,.0051,12,1,true]}/><meshStandardMaterial color="#f4e7d7"/>
    </mesh>
  </group>;
  if (type === 'barrier') return <group name="Roadworks barricade" position={[x,ground,z]}>
    {[-1,1].map(side=><group key={side} position-x={side*width*.38}>
      <Part at={[0,.016,0]} size={[.005,.032,.006]} color="#514846"/>
      <Part at={[0,.002,0]} size={[.010,.004,depth]} color="#3d4046"/>
    </group>)}
    <Part at={[0,.025,0]} size={[width,.012,.004]} color="#e9dac2"/>
    {[-.027,-.009,.009,.027].map(offset=><Part key={offset} at={[offset,.025,.0028]} size={[.006,.013,.001]}
      rotation={[0,0,-.45]} color="#d6754a"/>)}
  </group>;
  if (type === 'hydrant') return <group name="Fire hydrant" position={[x,ground,z]}>
    <mesh position-y={.015}><cylinderGeometry args={[.006,.0065,.027,14]}/><meshStandardMaterial color="#ac644d" metalness={.21}/></mesh>
    <mesh position-y={.029}><sphereGeometry args={[.0065,12,8]}/><meshStandardMaterial color="#c27852" metalness={.26}/></mesh>
    {[-1,1].map(side=><mesh key={side} position={[side*.006,.017,0]} rotation-z={Math.PI/2}>
      <cylinderGeometry args={[.0045,.0045,.008,9]}/><meshStandardMaterial color="#8e4842" metalness={.29}/>
    </mesh>)}
  </group>;
  return <group name="Roadside utility cabinet" position={[x,ground,z]}>
    <Part at={[0,.001,0]} size={[width,.003,depth]} color="#89867b" finish="stone"/>
    <Part at={[0,.024,0]} size={[width*.91,.046,depth*.90]} color="#687870" metalness={.34}/>
    <Part at={[.010,.024,.010]} size={[.003,.014,.003]} color="#a9b0a2" metalness={.57}/>
    {[.025,.029,.033,.037].map(y=><Part key={y} at={[-.005,y,.010]} size={[.011,.001,.001]} color="#414d48"/>)}
  </group>;
}

function Shelter({ site }) {
  const {at:[x,z],street,toward}=site;
  return <group name={street+' bus shelter'} position={[x,STREET+.007,z]}>
    <Part at={[0,0,0]} size={[.155,.009,.059]} color="#a4a299" finish="stone"/>
    <Part at={[0,.103,0]} size={[.152,.006,.054]} color="#424d4e" metalness={.49}/>
    <Part at={[0,.107,0]} size={[.153,.003,.055]} color="#cfd9d8" finish="snow"/>
    {[-.068,.068].flatMap(a=>[-.022,.022].map(b=><Part key={a+','+b}
      at={[a,.052,b]} size={[.004,.103,.004]} color="#455152" metalness={.47}/>))}
    <mesh position={[0,.052,-.021]}>
      <planeGeometry args={[.132,.092]}/><meshPhysicalMaterial color="#9cc1c6" roughness={.24}
        metalness={.31} side={DoubleSide} transparent opacity={.32} depthWrite={false}/>
    </mesh>
    <Part at={[0,.032,-.010]} size={[.110,.004,.020]} color="#88674b" finish="stone"/>
    {[-.042,.042].map(a=><Part key={a} at={[a,.016,-.011]} size={[.004,.029,.007]} color="#404e4c"/>)}
    <group position={[0,.096,.029]}>
      <Board label={'BUS STOP · '+toward} width={.135} height={.014} color="#29546b" back={false}/>
    </group>
    <group position={[.091,0,.009]}>
      <Pole height={.103}/>
      <StreetBlade label="BUS STOP" y={.113} width={.041} height={.013} color="#29546b"/>
    </group>
  </group>;
}

export default function StreetNetwork() {
  return <group name="Atlanta sidewalk network">
    <Batch walkSurface pieces={pavedArms} color="#a5a096" finish="stone"/>
    <Batch walkSurface pieces={paveJunctions} color="#a5a096" finish="stone" shape="sphere"/>
    <Batch walkSurface pieces={roadPieces} color="#505e65" finish="asphalt"/>
    <Batch walkSurface pieces={apron} color="#9e9b91" finish="stone"/>
    <Batch walkSurface pieces={endPaving} color="#9f9b92" finish="stone"/>
    <Batch walkSurface pieces={sidewalks} color="#9f9b92" finish="stone"/>
    <Batch walkSurface pieces={curbs} color="#c2bca9" finish="stone"/>
    <Batch walkSurface pieces={endCurbs} color="#c2bca9" finish="stone"/>
    <Batch pieces={sidewalkJoints} color="#858279"/>
    <Batch pieces={plazaJoints} color="#817e76"/>
    <Batch pieces={crossings} color="#e6e1d1"/>
    <Batch pieces={stopBars} color="#e6e1d1"/>
    <Batch walkSurface pieces={tactile} color="#b89458" finish="stone"/>
    <Batch pieces={centerLines} color="#d1ac59"/>
    <Batch pieces={snow} color="#e2eaed" finish="snow" shape="sphere"/>
    {drains.map(({at:[x,z],rotation})=><group key={x+','+z} position={[x,STREET+.0058,z]} rotation-y={rotation}>
      <Part at={[0,0,0]} size={[.022,.0011,.009]} color="#29373a" metalness={.56}/>
      {Array.from({length:5},(_,i)=><Part key={i} at={[(i-2)*.0035,.0007,0]}
        size={[.001,.001,.007]} color="#778582" metalness={.50}/>)}
    </group>)}
    {roadSigns.map(({at:[x,z],label,rotation})=><group key={x+','+z} position={[x,STREET+.008,z]} rotation-y={rotation}>
      <Pole height={.095}/>
      <StreetBlade label={label} y={.107} width={streetNameWidth(label)}/>
    </group>)}
    {trafficSigns.map(site=><TrafficSign key={site.at.join(',')} sign={site}/>)}
    {roadEnds.filter(end=>end.bollards.length).map(end=><RoadEnd key={end.street.id+end.side} bollards={end.bollards}/>)}
    {streetCorners.map(corner=><Intersection key={corner.signs[0]+corner.signs[1]} corner={corner}/>)}
    {litterBins.map(at=><Bin key={at.join(',')} at={at}/>)}
    {streetFixtures.map(fixture=><StreetFixture key={fixture.at.join(',')} fixture={fixture}/>)}
    {shelters.map(site=><Shelter key={site.street} site={site}/>)}
  </group>;
}
