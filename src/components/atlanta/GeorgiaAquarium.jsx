import React, { useEffect, useMemo } from 'react';
import { BufferGeometry, CanvasTexture, CatmullRomCurve3, DoubleSide, Float32BufferAttribute, SRGBColorSpace, Vector3 } from 'three';
import { Block, STREET } from './AtlantaSkyline';
import { finishMaterial } from './SurfaceFinish';

const xSamples = Array.from({length:29},(_,index) => -.325 + index*.65/28);
const glassLevels = [.077,.126,.179,.232,.285,.331];
const trim = '#9aadb6';

function bow(x,y) {
  return .088 + .101*(1-(x/.365)**2) + .047*(y-.074)/.26;
}

function useBowGlass() {
  const geometry = useMemo(() => {
    const vertices = [], indices = [];
    for (const y of glassLevels) for (const x of xSamples) vertices.push(x,y,bow(x,y));
    for (let row=1;row<glassLevels.length;row++) for (let column=1;column<xSamples.length;column++) {
      const a=(row-1)*xSamples.length+column-1, b=a+1, c=a+xSamples.length, d=c+1;
      indices.push(a,b,c,b,d,c);
    }
    const result = new BufferGeometry();
    result.setAttribute('position',new Float32BufferAttribute(vertices,3));
    result.setIndex(indices);
    result.computeVertexNormals();
    return result;
  },[]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return geometry;
}

function Beam({ points, radius=.003, color=trim }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map(point => new Vector3(...point))),[points]);
  return <mesh>
    <tubeGeometry args={[curve,16,radius,5,false]}/>
    <meshStandardMaterial color={color} metalness={.42} roughness={.40}/>
  </mesh>;
}

function WaveCanopy() {
  const geometry = useMemo(() => {
    const vertices = [], triangles = [];
    for (const [i,x] of xSamples.entries()) {
      const arch = Math.cos(x/.325*Math.PI/2);
      const wave = .10+.026*arch+.013*Math.sin(x*8);
      vertices.push(x,wave+.012,bow(x,.10),x,wave,.206+.051*arch);
      if (i) triangles.push(i*2-2,i*2-1,i*2,i*2,i*2-1,i*2+1);
    }
    const canopy = new BufferGeometry();
    canopy.setAttribute('position',new Float32BufferAttribute(vertices,3));
    canopy.setIndex(triangles);
    canopy.computeVertexNormals();
    return canopy;
  },[]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <>
    <mesh geometry={geometry}>
      <meshStandardMaterial color="#e1e8ea" metalness={.53} roughness={.42} side={DoubleSide}/>
    </mesh>
    <Beam points={xSamples.map(x => {
      const arch=Math.cos(x/.325*Math.PI/2);
      return [x,.1+.026*arch+.013*Math.sin(x*8),.206+.051*arch];
    })} radius={.0053} color="#e4e9e6"/>
    {[-.244,-.154,-.050,.059,.168,.263].map(x => {
      const top=.1+.026*Math.cos(x/.325*Math.PI/2)+.013*Math.sin(x*8);
      return <mesh key={x} position={[x,top/2,.192+Math.cos(x/.325*Math.PI/2)*.026]}>
        <cylinderGeometry args={[.0058,.0065,top,12]}/>
        <meshStandardMaterial color="#c6d1d2" metalness={.43} roughness={.39}/>
      </mesh>;
    })}
  </>;
}

function AquariumSigns() {
  const [letters,fish] = useMemo(() => [false,true].map(icon => {
    const canvas = document.createElement('canvas');
    canvas.width = icon ? 256 : 1024;
    canvas.height = icon ? 256 : 118;
    const ctx = canvas.getContext('2d');
    if (icon) {
      ctx.strokeStyle='#c8eef7';
      ctx.fillStyle='#c8eef7';
      ctx.lineWidth=25;
      ctx.lineCap='round';
      ctx.beginPath();
      ctx.arc(116,125,67,.56,Math.PI*1.71);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(163,132);ctx.lineTo(224,92);ctx.lineTo(225,171);ctx.closePath();ctx.fill();
      ctx.beginPath();ctx.arc(81,109,7,0,Math.PI*2);ctx.fill();
    } else {
      ctx.font='800 74px sans-serif';
      ctx.textAlign='center'; ctx.textBaseline='middle';
      ctx.fillStyle='#b34e40';
      ctx.strokeStyle='#ffe2c8'; ctx.lineWidth=3;
      ctx.strokeText('GEORGIA AQUARIUM',512,61,990);
      ctx.fillText('GEORGIA AQUARIUM',512,61,990);
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }),[]);
  useEffect(() => () => {letters.dispose();fish.dispose();},[letters,fish]);
  return <>
    <mesh position={[-.012,.267,bow(0,.285)+.005]}>
      <planeGeometry args={[.105,.105]}/><meshBasicMaterial map={fish} transparent alphaTest={.32}/>
    </mesh>
    <mesh position={[0,.135,.263]}>
      <planeGeometry args={[.38,.046]}/><meshBasicMaterial map={letters} transparent alphaTest={.4}/>
    </mesh>
  </>;
}

export default function GeorgiaAquarium() {
  const glazing = useBowGlass();
  return <group name="Georgia Aquarium" position={[-.805,STREET,1.807]} rotation-y={Math.PI}>
    <Block size={[.631,.292,.296]} at={[0,.150,-.011]} color="#315365" roughness={.57} finish="metal"/>
    <Block size={[.576,.017,.323]} at={[0,.326,-.002]} color="#cfd8da" roughness={.65} finish="metal"/>
    <Block size={[.535,.006,.307]} at={[-.006,.338,-.008]} color="#dfebec" snow/>
    {[-1,1].map(side => <group key={side}>
      <Block size={[.048,.256,.264]} at={[side*.313,.131,-.02]} color={side > 0 ? '#758f9e' : '#a2b2b9'} finish="metal"/>
      {[-.120,-.074,-.028,.018,.064].map(z => <Block key={z} size={[.005,.202,.0016]}
        at={[side*.338,.147,z]} color="#436070" metalness={.57}/>)}
    </group>)}
    <mesh geometry={glazing} castShadow receiveShadow>
      <meshStandardMaterial color="#236b86" metalness={.59} roughness={.26} side={DoubleSide} envMapIntensity={1.05}
        emissive="#247d9a" emissiveIntensity={.13} userData={{nightLight:.53}} {...finishMaterial('metal')}/>
    </mesh>
    {glassLevels.map((y,i) => <Beam key={y} points={xSamples.map(x => [x,y,bow(x,y)+.001])}
      radius={i === 0 || i === glassLevels.length-1 ? .004 : .0017}/>)}
    {xSamples.filter((_,index) => index%2===0).map((x,i) => <Beam key={x}
      points={glassLevels.map(y => [x,y,bow(x,y)+.0015])} radius={i%3===0 ? .0024 : .00135}/>)}
    <Block size={[.505,.082,.011]} at={[0,.042,.146]} color="#3d4547" roughness={.50}/>
    {[-.218,-.142,-.071,0,.071,.142,.218].map((x,i) => <group key={x} position={[x,0,.157]}>
      <Block size={[.062,.064,.004]} at={[0,.041,0]} color={i%2 ? '#a9ac92' : '#80a7a3'} glow={.44} roughness={.29}/>
      <Block size={[.004,.066,.005]} at={[-.031,.041,.002]} color="#687f82" metalness={.52}/>
      <Block size={[.003,.015,.004]} at={[.019,.033,.004]} color="#eee0bc" metalness={.55}/>
    </group>)}
    <WaveCanopy/>
    <AquariumSigns/>
    <object3D name="Walking entrance view" position={[0,.09,.21]}/>
  </group>;
}
