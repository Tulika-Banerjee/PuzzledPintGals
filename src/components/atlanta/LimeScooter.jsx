import React, { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, SRGBColorSpace } from 'three';
import { Block, STREET } from './AtlantaSkyline';
import { streetCharacterHeight } from './walkingMotion';
import { scooterRack, scooterRackSize } from './streetLife';

const lime = '#9ed64c';
const frame = '#24342d';
const rubber = '#232b29';
const alloy = '#9bad9b';

function Part({ at, size, color, rotation, metalness = 0 }) {
  return <mesh position={at} rotation={rotation}>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={.53} metalness={metalness}/>
  </mesh>;
}

function Tube({ at, radius, length, color, rotation, metalness = 0 }) {
  return <mesh position={at} rotation={rotation}>
    <cylinderGeometry args={[radius,radius,length,16]}/>
    <meshStandardMaterial color={color} roughness={.57} metalness={metalness}/>
  </mesh>;
}

export default function LimeScooter({ wheels }) {
  return <group name="Lime scooter">
    <Part at={[0,.075,-.023]} size={[.160,.044,.530]} color={frame}/>
    {[-1,1].map(side=><Part key={side} at={[side*.078,.079,-.026]} size={[.012,.023,.450]} color={lime}/>)}
    <Part at={[0,.102,-.022]} size={[.140,.013,.408]} color={rubber}/>
    {[-.170,-.100,-.030,.040,.110].map(z=>
      <Part key={z} at={[0,.109,z]} size={[.110,.001,.013]} color="#49534e"/>)}
    <Part at={[0,.123,-.287]} size={[.111,.070,.078]} rotation={[.17,0,0]} color={frame}/>
    <group position={[0,.323,-.310]} rotation-x={.16}>
      <Tube at={[0,0,0]} radius={.024} length={.438} color="#e0e8dc" metalness={.30}/>
      <Tube at={[0,-.172,0]} radius={.028} length={.116} color={lime}/>
      <Tube at={[0,.150,0]} radius={.025} length={.080} color={lime}/>
    </group>
    <Tube at={[0,.558,-.270]} radius={.015} length={.289} color={alloy} rotation={[0,0,Math.PI/2]} metalness={.5}/>
    {[-1,1].map(side=><Tube key={side} at={[side*.122,.558,-.270]} radius={.019} length={.055}
      color={rubber} rotation={[0,0,Math.PI/2]}/>)}
    <Part at={[.081,.542,-.288]} size={[.034,.014,.027]} color={frame}/>
    <Part at={[0,.556,-.271]} size={[.065,.048,.056]} color={frame}/>
    <Part at={[0,.582,-.270]} size={[.046,.008,.034]} color="#6e9a75"/>
    <Part at={[0,.556,-.301]} size={[.039,.020,.008]} color="#fff4cc"/>
    {[-.35,.244].map((z,index)=><React.Fragment key={z}>
      <Part at={[0,.147,z+.007]} size={[.064,.014,.083]} color={frame}/>
      <group ref={wheels?.[index]} position={[0,.070,z]}>
        <Tube at={[0,0,0]} radius={.070} length={.046} color={rubber} rotation={[0,0,Math.PI/2]}/>
        {[-1,1].map(side=><React.Fragment key={side}>
          <Tube at={[side*.024,0,0]} radius={.044} length={.007} color={alloy} rotation={[0,0,Math.PI/2]} metalness={.6}/>
          <Tube at={[side*.029,0,0]} radius={.024} length={.008} color={lime} rotation={[0,0,Math.PI/2]}/>
          <Part at={[side*.033,.017,0]} size={[.003,.024,.008]} color={frame}/>
        </React.Fragment>)}
      </group>
    </React.Fragment>)}
    <Part at={[0,.147,.288]} size={[.035,.013,.007]} color="#d65b53"/>
  </group>;
}

function RentalSign() {
  const map = useMemo(()=>{
    const canvas=document.createElement('canvas');
    canvas.width=640;
    canvas.height=310;
    const ctx=canvas.getContext('2d');
    ctx.fillStyle='#20352b';
    ctx.fillRect(0,0,640,310);
    ctx.strokeStyle='#7b9e66';
    ctx.lineWidth=4;
    ctx.strokeRect(20,20,600,270);

    ctx.lineWidth=4;
    ctx.strokeStyle='#d5ef88';
    for (let i=0;i<6;i++) {
      const angle=i*Math.PI/3;
      ctx.fillStyle=i%2 ? '#a9d66b' : '#d8ed9f';
      ctx.beginPath();
      ctx.moveTo(145,126);
      ctx.arc(145,126,48,angle+.06,angle+Math.PI/3-.06);
      ctx.closePath();
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(145,126,53,0,Math.PI*2);
    ctx.stroke();
    ctx.fillStyle='#f9f6e7';
    ctx.font='800 103px system-ui, sans-serif';
    ctx.fillText('Lime',224,160);
    ctx.fillStyle='#cce399';
    ctx.fillRect(88,194,464,3);
    ctx.textAlign='center';
    ctx.font='700 35px system-ui, sans-serif';
    ctx.fillText('S C O O T E R   R E N T A L',320,251,482);
    const texture=new CanvasTexture(canvas);
    texture.colorSpace=SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  },[]);
  useEffect(()=>()=>map.dispose(),[map]);

  return <group name="Lime rental sign" position={[0,.065,-.013]}>
    <Part at={[0,0,0]} size={[.084,.042,.0046]} color={frame} metalness={.45}/>
    <Part at={[0,.020,0]} size={[.088,.0025,.006]} color={alloy} metalness={.60}/>
    {[-1,1].map(side=><mesh key={side} position-z={side*.0025} rotation-y={side<0 ? Math.PI : 0}>
      <planeGeometry args={[.081,.0393]}/><meshBasicMaterial map={map}/>
    </mesh>)}
  </group>;
}

export function ScooterStand({ explorer }) {
  const [x,z] = scooterRack;
  const [width,depth] = scooterRackSize;
  const rental = useRef(null);
  useFrame(() => { rental.current.visible = !explorer.current.outdoor.riding; });
  return <group name="Lime scooter stand" position={[x,STREET+.004,z]}>
    <Block at={[0,.001,0]} size={[width,.004,depth]} color="#8b938d" finish="stone"/>
    <Part at={[0,.0035,0]} size={[width-.006,.001,depth-.005]} color="#3e5148"/>
    {[-.0465,-.0155,.0155,.0465].map(offset=>
      <Part key={offset} at={[offset,.0042,0]} size={[.0012,.0004,.034]} color="#a9c985"/>)}
    {[-.035,.035].map(offset=><group key={offset} position={[offset,0,-.013]}>
      <Part at={[0,.003,0]} size={[.008,.003,.008]} color={alloy} metalness={.52}/>
      <Tube at={[0,.025,0]} radius={.0024} length={.046} color={frame} metalness={.54}/>
    </group>)}
    <RentalSign/>
    {[-.031,0,.031].map((offset,index) => <group key={offset} position={[offset,.0044,0]}
      ref={index === 1 ? rental : undefined} rotation-y={Math.PI} scale={streetCharacterHeight}>
      <LimeScooter/>
    </group>)}
  </group>;
}
