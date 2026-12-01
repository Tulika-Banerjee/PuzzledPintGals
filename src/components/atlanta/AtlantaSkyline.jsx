import React, { useEffect, useMemo } from 'react';
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Vector3, Quaternion } from 'three';

export const STREET = -1.37;
const ORIGIN = [33.772, -84.386];
const GOLD = '#dca354';
const SNOW = '#e5edf0';

// North points right and east points towards the opening camera. Peachtree's
// north–south axis is compressed to bring both districts into the same globe.
export function mapAtlanta(latitude, longitude) {
  const east = (longitude - ORIGIN[1]) * 390;
  const distance = Math.abs(east);
  const compressed = distance > 1.12 ? 1.12 + .94 * (1 - Math.exp(-(distance - 1.12) / 1.30)) : distance;
  return [(latitude - ORIGIN[0]) * 120, STREET, Math.sign(east) * compressed];
}

const normalizeHeight = meters => meters * .0105;
const sites = {
  bank: [33.77086, -84.38613, 311.8],
  atlantic: [33.78708, -84.38737, 249.9],
  peachtree: [33.75900, -84.38674, 234.7],
  westin: [33.75943, -84.38857, 220.4],
  truist: [33.76250, -84.38722, 264.3],
  georgia: [33.75766, -84.38666, 212.4],
  bell: [33.77412, -84.38802, 206.4],
  symphony: [33.78643, -84.38329, 199.6],
  promenade: [33.78855, -84.38564, 210.0],
  peachtree1100: [33.78422, -84.38376, 127.4],
};
export const BANK = mapAtlanta(...sites.bank);

export function noise(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return value - Math.floor(value);
}

const finishes = {
  bank: { stone:'#a27259', glass:'#3a484e', mullion:'#99745f', rows:44, cols:12, seed:1 },
  atlantic: { stone:'#c7b7a4', glass:'#45666e', mullion:'#b0a294', rows:37, cols:10, seed:2 },
  peachtree: { stone:'#c0aa9c', glass:'#506670', mullion:'#a18f83', rows:34, cols:13, seed:3 },
  westin: { stone:'#344e5a', glass:'#426776', mullion:'#6e8b93', rows:52, cols:44, seed:4 },
  offices: { stone:'#6d8490', glass:'#465e6b', mullion:'#9aaeb4', rows:34, cols:13, seed:5 },
  truist: { stone:'#c1aea1', glass:'#536973', mullion:'#a19891', rows:40, cols:12, seed:6 },
  low: { stone:'#b9a18d', glass:'#435763', mullion:'#9b8775', rows:10, cols:9, seed:7 },
};

function facadeTextures({stone,glass,mullion,rows,cols,seed}) {
  const canvas = document.createElement('canvas');
  const mask = document.createElement('canvas');
  canvas.width = mask.width = cols > 24 ? 768 : 256;
  canvas.height = mask.height = rows > 20 ? 768 : 256;
  const color = canvas.getContext('2d');
  const light = mask.getContext('2d');
  const width = canvas.width / cols;
  const height = canvas.height / rows;
  color.fillStyle = stone;
  color.fillRect(0, 0, canvas.width, canvas.height);
  light.fillStyle = '#000';
  light.fillRect(0, 0, mask.width, mask.height);

  for (let row=0; row<rows; row++) {
    for (let col=0; col<cols; col++) {
      const variation = noise(seed + row * 157 + col * 7);
      const inset = width * (seed === 4 ? .065 : col % 4 === 0 ? .18 : .12);
      const x = col * width + inset;
      const y = row * height + height * .16;
      const paneWidth = width - 2 * inset;
      const paneHeight = height * (seed === 4 ? .76 : .67);
      color.fillStyle = glass;
      color.fillRect(x, y, paneWidth, paneHeight);
      color.fillStyle = `rgba(210,233,241,${.07 + variation * .22})`;
      color.fillRect(x, y, paneWidth, paneHeight * .64);
      color.fillStyle = mullion;
      color.fillRect(x, y + paneHeight, paneWidth, Math.max(1, height * .04));

      if (variation > .59) {
        const lamp = 52 + Math.floor(noise(row * 17 + col + seed) * 200);
        light.fillStyle = `rgb(${lamp},${lamp},${lamp})`;
        light.fillRect(x + 1, y + 1, paneWidth - 2, paneHeight - 2);
        light.fillStyle = '#303030';
        light.fillRect(x + paneWidth * .73, y + 1, Math.max(1, paneWidth * .16), paneHeight - 2);
      }
    }
  }
  const diffuse = new CanvasTexture(canvas);
  const emissive = new CanvasTexture(mask);
  diffuse.colorSpace = SRGBColorSpace;
  for (const texture of [diffuse, emissive]) {
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = 4;
  }
  return {diffuse, emissive};
}

function useFacades() {
  const textures = useMemo(() => Object.fromEntries(
    Object.entries(finishes).map(([key,finish]) => [key, facadeTextures(finish)])
  ), []);
  useEffect(() => () => {
    Object.values(textures).forEach(({diffuse,emissive}) => {diffuse.dispose(); emissive.dispose();});
  }, [textures]);
  return textures;
}

export function Block({size,at, color, metalness=0, roughness=.56, glow=0, snow=false}) {
  return (
    <mesh position={at} castShadow={!snow} receiveShadow>
      <boxGeometry args={size}/>
      <meshStandardMaterial color={color} metalness={metalness} roughness={roughness}
        emissive={glow ? color : '#000000'} emissiveIntensity={0} userData={{nightLight:glow}}/>
    </mesh>
  );
}

function Facade({size,at,textures,radius}) {
  return (
    <mesh position={at} castShadow receiveShadow>
      {radius ? <cylinderGeometry args={[radius,radius,size[1],48]}/> : <boxGeometry args={size}/>}
      <meshStandardMaterial map={textures.diffuse} emissiveMap={textures.emissive} emissive="#ffc481"
        metalness={radius ? .58 : .24} roughness={radius ? .24 : .43} envMapIntensity={radius ? .88 : .47}
        emissiveIntensity={0} userData={{nightLight:1.7}} onBeforeCompile={varyFacadeRoughness}/>
    </mesh>
  );
}

function varyFacadeRoughness(shader) {
  // Dark panes are smoother than the lighter masonry and mullions around them.
  shader.fragmentShader = shader.fragmentShader.replace('#include <roughnessmap_fragment>',
    '#include <roughnessmap_fragment>\nroughnessFactor *= mix(.52,1.36,smoothstep(.07,.32,dot(diffuseColor.rgb,vec3(.21,.72,.07))));');
}

function Beam({from,to,radius=.009,color=GOLD,glow=0}) {
  const a = new Vector3(...from);
  const b = new Vector3(...to);
  const direction = b.clone().sub(a);
  const rotation = new Quaternion().setFromUnitVectors(new Vector3(0,1,0),direction.clone().normalize());
  return (
    <mesh position={a.lerp(b,.5)} quaternion={rotation}>
      <cylinderGeometry args={[radius,radius,direction.length(),5]}/>
      <meshStandardMaterial color={color} metalness={.59} roughness={.3} emissive={color}
        emissiveIntensity={0} userData={{nightLight:glow}}/>
    </mesh>
  );
}

export function Pyramid({at,width,height,color,glow=0}) {
  return (
    <mesh position={at} rotation={[0,Math.PI/4,0]} castShadow>
      <coneGeometry args={[width / Math.SQRT2,height,4]}/>
      <meshStandardMaterial color={color} metalness={.43} roughness={.42} emissive={color}
        emissiveIntensity={0} userData={{nightLight:glow}}/>
    </mesh>
  );
}

function BankOfAmerica({textures}) {
  const height = normalizeHeight(sites.bank[2]);
  const shaft = height * .78;
  const sets = [[.46,.063],[.38,.066],[.306,.072],[.23,.075],[.147,.085]];
  const crown = sets.map(([width,tall],index) => [width, shaft + sets.slice(0,index).reduce((sum,set)=>sum+set[1],0), tall]);
  const lantern = shaft + sets.reduce((sum,set)=>sum+set[1],0);
  return (
    <group name="Bank of America Plaza" position={BANK} rotation={[0,Math.PI/4,0]}>
      <Block size={[.62,.12,.55]} at={[0,.06,0]} color="#897269"/>
      <Facade size={[.463,shaft,.442]} at={[0,shaft/2,0]} textures={textures}/>
      {[-1,1].flatMap(x => [-1,1].map(z => (
        <Block key={`${x},${z}`} size={[.025,shaft,.028]} at={[x*.227,shaft/2,z*.216]} color="#a47562"/>
      )))}
      {crown.map(([width,y,tall]) => <Block key={y} size={[width,tall,width]} at={[0,y+tall/2,0]} color={GOLD} metalness={.58} glow={.6}/>)}
      {[-1,1].flatMap(x=>[-1,1].map(z=>(
        <Beam key={`${x},${z}`} from={[x*.113,lantern-.15,z*.113]} to={[x*.018,height-.06,z*.018]} radius={.013} glow={1.35}/>
      )))}
      {[.05,.14,.23,.32].map((increment,i)=>(
        <Block key={increment} size={[.18-i*.037,.013,.18-i*.037]} at={[0,lantern+increment,0]} color={GOLD} metalness={.62} glow={1.2}/>
      ))}
      <Beam from={[0,lantern,0]} to={[0,height,0]} radius={.014} glow={1.6}/>
      <mesh position={[0,height-.015,0]}><sphereGeometry args={[.019,10,7]}/><meshBasicMaterial color="#ffe9b8"/></mesh>
    </group>
  );
}

function OneAtlantic({textures}) {
  const height = normalizeHeight(sites.atlantic[2]);
  const shaft = height * .85;
  return (
    <group name="One Atlantic Center" position={mapAtlanta(...sites.atlantic)}>
      <Block size={[.62,.115,.50]} at={[0,.058,0]} color="#9f8e80"/>
      <Facade size={[.43,shaft,.385]} at={[0,shaft/2,0]} textures={textures}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=>(
        <Block key={`${x},${z}`} size={[.055,shaft+.065,.05]} at={[x*.204,(shaft+.065)/2,z*.181]} color="#c1ae9a"/>
      )))}
      <Block size={[.422,.06,.38]} at={[0,shaft+.03,0]} color="#8f8271"/>
      <Pyramid at={[0,shaft+.193,0]} width={.44} height={.29} color="#355951"/>
      <Beam from={[0,height-.13,0]} to={[0,height,0]} radius={.012} color="#ccb187" glow={.33}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=>(
        <Pyramid key={`${x},${z}`} at={[x*.197,shaft+.122,z*.174]} width={.074} height={.17} color="#49645a"/>
      )))}
    </group>
  );
}

function Peachtree({textures}) {
  const height = normalizeHeight(sites.peachtree[2]);
  const shaft = height-.28;
  return (
    <group name="191 Peachtree Tower" position={mapAtlanta(...sites.peachtree)} rotation={[0,-.14,0]}>
      <Facade size={[.48,shaft,.385]} at={[0,shaft/2,0]} textures={textures}/>
      <Block size={[.52,.055,.42]} at={[0,shaft-.028,0]} color="#c8afa0"/>
      {[-.127,.127].map(x=>(
        <group key={x} position={[x,shaft,0]}>
          <Block size={[.21,.086,.333]} at={[0,.043,0]} color="#cbb4a4" glow={.13}/>
          <Block size={[.165,.103,.258]} at={[0,.13,0]} color="#d2b696" glow={.55}/>
          <Pyramid at={[0,.225,0]} width={.171} height={.11} color="#a38c79" glow={.16}/>
          {[-1,1].map(sign=><Block key={sign} size={[.024,.126,.026]} at={[sign*.08,.17,.131]} color="#d9c4a7" glow={.25}/>)}
        </group>
      ))}
    </group>
  );
}

function Westin({textures}) {
  const height = normalizeHeight(sites.westin[2]);
  const shaft = height-.165;
  return (
    <group name="Westin Peachtree Plaza" position={mapAtlanta(...sites.westin)}>
      <Block size={[.52,.13,.49]} at={[0,.065,0]} color="#877e75"/>
      <Facade size={[.40,shaft,.40]} at={[0,shaft/2,0]} radius={.20} textures={textures}/>
      {[0,.038,.117,.151].map((tier,i)=>(
        <mesh key={tier} position={[0,shaft+tier,0]} castShadow>
          <cylinderGeometry args={[i===3?.18:.211,.21,i===1?.055:.027,40]}/>
          <meshStandardMaterial color={i===3?'#c3cdd0':'#6d8b9b'} metalness={.58} roughness={.28}
            emissive="#ffcd93" emissiveIntensity={0} userData={{nightLight:i===1?.5:0}}/>
        </mesh>
      ))}
    </group>
  );
}

function Office({site,style,footprint,rotation=0,step=false,textures,name}) {
  const height=normalizeHeight(site[2]);
  const [w,d]=footprint;
  return (
    <group name={name} position={mapAtlanta(...site)} rotation={[0,rotation,0]}>
      <Facade size={[w,height*.94,d]} at={[0,height*.47,0]} textures={textures[style]}/>
      <Block size={[w*1.08,.036,d*1.08]} at={[0,height*.94,0]} color="#bbc8cc" metalness={.24}/>
      {step && <Block size={[w*.64,height*.072,d*.72]} at={[0,height*.963,0]} color="#a9b5b7"/>}
      <Block size={[w*.56,.016,d*.63]} at={[0,height+(step?.038:-.098),0]} color={SNOW} snow/>
    </group>
  );
}

function MidtownPeachtree({textures}) {
  const height=normalizeHeight(sites.peachtree1100[2]);
  const shaft=height*.82;
  return (
    <group name="1100 Peachtree" position={mapAtlanta(...sites.peachtree1100)}>
      <Facade at={[0,shaft/2,0]} size={[.30,shaft,.28]} textures={textures.truist}/>
      {[.30,.248,.191,.126].map((width,i)=>(
        <Block key={width} at={[0,shaft+.043+i*.051,0]} size={[width,.054,width*.83]}
          color={i%2?'#b2af9e':'#c2bcaa'} metalness={.32} glow={(i+1)*.17}/>
      ))}
      <Block at={[0,height-.018,0]} size={[.095,.034,.076]} color="#dcceae" glow={.64}/>
    </group>
  );
}

function SymphonyTower({textures}) {
  const height=normalizeHeight(sites.symphony[2]);
  const shaft=height*.83;
  const veil=useMemo(()=>{
    const position=[];
    const index=[];
    for(let i=0;i<=20;i++){
      const t=i/20;
      const x=.143-.045*t*t;
      const z=.115+t*.029;
      position.push(x,shaft-.18+t*(height-shaft+.18),-z,x,shaft-.18+t*(height-shaft+.18),z);
      if(i<20)index.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2);
    }
    const geometry=new BufferGeometry().setAttribute('position',new Float32BufferAttribute(position,3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return geometry;
  },[height,shaft]);
  return (
    <group name="1180 Peachtree" position={mapAtlanta(...sites.symphony)} rotation={[0,-.18,0]}>
      <Facade at={[0,shaft/2,0]} size={[.287,shaft,.256]} textures={textures.offices}/>
      <Block at={[0,shaft+.013,0]} size={[.263,.024,.237]} color="#c2d0d4" snow/>
      {[-1,1].map(side=>(
        <mesh key={side} geometry={veil} scale={[side,1,1]}>
          <meshStandardMaterial color="#88b0bd" metalness={.66} roughness={.21} side={DoubleSide}
            emissive="#6c91a9" emissiveIntensity={0} userData={{nightLight:.4}}/>
        </mesh>
      ))}
    </group>
  );
}

const smallBuildings=[
  [-2.07,-.32,.32,.32,.58],[-1.74,.36,.29,.31,.73],[-1.22,.22,.32,.29,.61],
  [-1.12,-.75,.3,.38,.93],[-.9,-.77,.28,.29,1.12],[-.65,-.75,.3,.32,.84],
  [-.68,.18,.24,.2,.48],[-.38,.48,.28,.28,.56],[-.44,-.64,.22,.4,.68],
  [.05,-.65,.32,.3,.93],[.46,.09,.22,.25,.61],
  [.6,-.67,.28,.24,.88],[.78,-.24,.24,.27,.73],[1.02,-.22,.28,.35,.97],
  [1.03,.5,.3,.3,.7],[1.35,-.44,.31,.26,1.1],[1.53,.17,.24,.32,.85],
  [1.75,.37,.24,.32,.93],[2.09,.16,.29,.26,.83],[.64,.59,.28,.3,.41],
  [-1.17,.84,.31,.24,.34],[-.85,.62,.31,.25,.39],[.77,.99,.26,.21,.33],
];

export default function AtlantaSkyline() {
  const textures=useFacades();
  return (
    <group name="Atlanta skyline">
      <Westin textures={textures.westin}/>
      <Peachtree textures={textures.peachtree}/>
      <BankOfAmerica textures={textures.bank}/>
      <OneAtlantic textures={textures.atlantic}/>
      <Office site={sites.truist} name="Truist Plaza" style="truist" footprint={[.363,.4]} step textures={textures}/>
      <Office site={sites.georgia} name="Georgia-Pacific Tower" style="bank" footprint={[.38,.32]} rotation={.26} step textures={textures}/>
      <Office site={sites.bell} name="AT&T Midtown Center" style="offices" footprint={[.49,.38]} rotation={-.06} step textures={textures}/>
      <SymphonyTower textures={textures}/>
      <MidtownPeachtree textures={textures}/>
      <Office site={sites.promenade} name="Promenade Tower" style="offices" footprint={[.27,.28]} step textures={textures}/>
      {smallBuildings.map(([x,z,w,d,h],i)=>(
        <group key={i} position={[x,STREET,z]} rotation={[0,(noise(i)-.5)*.16,0]}>
          <Facade size={[w,h,d]} at={[0,h/2,0]} textures={i%4===0?textures.offices:textures.low}/>
          <Block size={[w*1.04,.025,d*1.04]} at={[0,h+.012,0]} color={SNOW} snow/>
        </group>
      ))}
    </group>
  );
}
