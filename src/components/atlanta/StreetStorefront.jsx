import React, { useEffect, useMemo } from 'react';
import { CanvasTexture, SRGBColorSpace } from 'three';

function useStoreSign(grocery, green) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 768;
    canvas.height = 160;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = green;
    ctx.fillRect(0,0,768,160);
    ctx.lineWidth = 5;
    ctx.strokeStyle = grocery ? '#dbe9cf' : '#b88d59';
    ctx.strokeRect(14,12,740,136);
    ctx.fillStyle = grocery ? '#f2f7e6' : '#fff4df';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = grocery ? 'bold 96px Georgia' : 'bold 67px sans-serif';
    ctx.fillText(grocery ? 'Publix' : 'STARBUCKS',384,76,690);
    ctx.font = '600 17px sans-serif';
    ctx.fillText(grocery ? 'F O O D   &   P H A R M A C Y' : 'C O F F E E',384,129,620);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 6;
    return texture;
  }, [green,grocery]);
  useEffect(() => () => map.dispose(), [map]);
  return map;
}

function Part({ at, size, color, rotation, glow = 0 }) {
  return <mesh position={at} rotation={rotation} receiveShadow>
    <boxGeometry args={size}/>
    <meshStandardMaterial color={color} roughness={.66} emissive={color} emissiveIntensity={glow}/>
  </mesh>;
}

function Display({ grocery, x, width, green }) {
  return <group position-x={x}>
    <Part at={[0,.044,.007]} size={[width,.067,.008]} color={grocery ? '#e4c495' : '#b88d60'} glow={.31}/>
    {grocery ? [.027,.044,.061].map((y,row) => <group key={y}>
      <Part at={[0,y,.011]} size={[width*.86,.004,.008]} color="#7d594c"/>
      {[-.31,-.11,.10,.30].map((column,i) => <Part key={column} at={[column*width,y+.006,.0135]}
        size={[width*.15,.008+(i%2)*.004,.005]} color={['#a44145','#dfac4b','#718b56','#c0724e'][(i+row)%4]}/>)}
    </group>) : <>
      <Part at={[0,.045,.013]} size={[width*.87,.019,.009]} color="#845539"/>
      <Part at={[0,.057,.014]} size={[width*.91,.005,.007]} color="#edd4a5"/>
      {[-.26,0,.25].map(column => <Part key={column} at={[column*width,.065,.013]}
        size={[.007,.011,.005]} color="#f3e8ce"/>)}
      <Part at={[.20*width,.029,.013]} size={[width*.26,.013,.007]} color="#513b31"/>
    </>}
    <mesh position={[0,.044,.017]}>
      <planeGeometry args={[width,.066]}/>
      <meshPhysicalMaterial color="#b9d6ce" roughness={.20} metalness={.18} transparent opacity={.19} depthWrite={false}/>
    </mesh>
    <Part at={[0,.039,.018]} size={[.003,.071,.004]} color={green}/>
    <Part at={[0,.048,.018]} size={[width,.0024,.004]} color={green}/>
    <Part at={[0,.011,.015]} size={[width,.009,.008]} color={grocery ? '#ced2b4' : '#70513c'}/>
  </group>;
}

export default function StreetStorefront({ name, width, depth, front }) {
  const grocery = name === 'Publix';
  const green = grocery ? '#426d53' : '#1c4638';
  const frame = grocery ? '#d1d3bb' : '#a67f5a';
  const sign = useStoreSign(grocery,green);
  const doorW = width * (grocery ? .24 : .20);
  return <group name={name} position={[0,0,front*(depth/2+.001)]} rotation-y={front < 0 ? Math.PI : 0}>
    <Part at={[0,.056,.003]} size={[width*.98,.111,.007]} color={grocery ? '#e0dbca' : '#745346'}/>
    {[-1,1].map(side => <Display key={side} grocery={grocery} x={side*width*.291} width={width*.30} green={green}/>)}
    <Part at={[0,.034,.012]} size={[doorW,.061,.012]} color="#947657" glow={.14}/>
    <Part at={[0,.047,.019]} size={[doorW*.89,.030,.002]} color="#cdd6b3" glow={.17}/>
    {[0,-1,1].map(side => <Part key={side} at={[side*doorW*.49,.036,.020]}
      size={[side ? .005 : .003,.066,.006]} color={green}/>)}
    {[-1,1].map(side => <React.Fragment key={side}>
      <Part at={[doorW*.15*side,.036,.024]} size={[.003,.014,.004]} color="#e4c48a" glow={.15}/>
      <Part at={[width*.461*side,.044,.014]} size={[.009,.088,.013]} color={frame}/>
      <Part at={[width*.20*side,.044,.011]} size={[.009,.088,.009]} color={frame}/>
      <Part at={[width*.441*side,.066,.024]} size={[.008,.016,.008]} color="#eecc94" glow={.7}/>
    </React.Fragment>)}
    <Part at={[0,.099,.008]} size={[width*.93,.028,.006]} color={green}/>
    <mesh position={[0,.099,.012]}>
      <planeGeometry args={[width*.89,.025]}/><meshBasicMaterial map={sign}/>
    </mesh>
    <Part at={[0,.081,.015]} size={[width*.96,.006,.029]} color={green} rotation={[.09,0,0]}/>
    <Part at={[0,.076,.029]} size={[width*.96,.004,.005]} color={grocery ? '#9dbb89' : '#bc976b'}/>
    <Part at={[0,.002,.015]} size={[width*.94,.005,.022]} color="#b7b0a0"/>
  </group>;
}
