import PonceCityMarket from './PonceCityMarket';
import React, { useEffect, useMemo } from 'react';
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, RepeatWrapping, SRGBColorSpace, Vector3, Quaternion } from 'three';

import { finishMaterial } from './SurfaceFinish';
import { neighborhoodFacade } from './buildingScale';
import StreetStorefront from './StreetStorefront';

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

function paintStorefront(color, light, width, top, base, { doorRatio, doorWidth }, finish) {
  const floor = base-top;
  const threshold = base-floor*.023;
  const doorHeight = floor*doorRatio;
  const doorTop = threshold-doorHeight;
  const entryWidth = width*doorWidth;
  const entry = (width-entryWidth)/2;
  const jamb = width*.013;
  color.fillStyle = finish.stone;
  color.fillRect(0,top,width,floor);
  color.fillStyle = '#252932';
  color.fillRect(0,top+floor*.1,width,floor*.08);
  color.fillStyle = finish.mullion;
  color.fillRect(0,top+floor*.075,width,floor*.052);
  color.fillRect(0,base-floor*.065,width,floor*.065);

  const displayTop = doorTop-floor*.13;
  const bayWidth = entry-width*.082;
  const glass = color.createLinearGradient(0,displayTop,0,threshold);
  glass.addColorStop(0,'#7e9198');
  glass.addColorStop(.30,finish.glass);
  glass.addColorStop(1,'#28353a');
  for (const x of [width*.043,width-entry+width*.039]) {
    const sill = base-floor*.155;
    color.fillStyle = '#353e3c';
    color.fillRect(x-jamb,displayTop-jamb,bayWidth+2*jamb,sill-displayTop+2*jamb);
    color.fillStyle = glass;
    color.fillRect(x,displayTop,bayWidth,sill-displayTop);
    light.fillStyle = '#525252';
    light.fillRect(x,displayTop,bayWidth,sill-displayTop);
    color.fillStyle = finish.mullion;
    color.fillRect(x,displayTop+floor*.145,bayWidth,jamb);
    color.fillRect(x+bayWidth*.5,displayTop,jamb*.66,sill-displayTop);
  }

  color.fillStyle = '#272d2e';
  color.fillRect(entry-jamb,doorTop-jamb,entryWidth+2*jamb,doorHeight+jamb);
  color.fillStyle = glass;
  color.fillRect(entry,doorTop,entryWidth,doorHeight);
  light.fillStyle = '#858585';
  light.fillRect(entry,doorTop,entryWidth,doorHeight*.72);
  color.fillStyle = '#536062';
  color.fillRect(width*.5-jamb*.4,doorTop,jamb*.8,doorHeight);
  color.fillRect(entry,threshold-doorHeight*.135,entryWidth,doorHeight*.135);
  color.fillStyle = '#d0b792';
  for (const handle of [-1,1]) color.fillRect(width*.5+handle*entryWidth*.12,doorTop+doorHeight*.52,jamb*.58,doorHeight*.13);
}

function facadeTextures(finish, detailed, streetWall) {
  const {stone,glass,mullion,rows,cols,seed} = finish;
  const canvas = document.createElement('canvas');
  const mask = document.createElement('canvas');
  canvas.width = mask.width = streetWall ? 256 : detailed ? (cols > 24 ? 1024 : 512) : (cols > 24 ? 768 : 256);
  canvas.height = mask.height = streetWall ? 384 : detailed ? (rows > 20 ? 1024 : 512) : (rows > 20 ? 768 : 256);
  const color = canvas.getContext('2d');
  const light = mask.getContext('2d');
  const width = canvas.width / cols;
  const upperHeight = canvas.height*(1-(streetWall?.groundRatio ?? 0));
  const height = upperHeight / rows;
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
      if (detailed) {
        color.fillStyle = `rgba(30,24,24,${.06 + variation * .18})`;
        color.fillRect(col * width, row * height + height * .94, width, height * .06);
        color.fillStyle = '#24283175';
        color.fillRect(x - width * .036, y - height * .028, paneWidth + width * .072, paneHeight + height * .056);
      }
      color.fillStyle = glass;
      color.fillRect(x, y, paneWidth, paneHeight);
      if (detailed) {
        const reflection = color.createLinearGradient(x,y,x+paneWidth,y+paneHeight);
        reflection.addColorStop(0,'#a8c9e27f');
        reflection.addColorStop(.52,'#55778d38');
        reflection.addColorStop(1,'#111c286e');
        color.fillStyle = reflection;
        color.fillRect(x,y,paneWidth,paneHeight);
        color.fillStyle = '#252a347c';
        color.fillRect(x + paneWidth * .48,y,Math.max(1,width*.045),paneHeight);
      }
      color.fillStyle = `rgba(210,233,241,${.07 + variation * .22})`;
      color.fillRect(x, y, paneWidth, paneHeight * .64);
      color.fillStyle = mullion;
      color.fillRect(x, y + paneHeight, paneWidth, Math.max(1, height * .04));

      if (variation > .59) {
        const lamp = 52 + Math.floor(noise(row * 17 + col + seed) * 200);
        light.fillStyle = `rgb(${lamp},${lamp},${lamp})`;
        light.fillRect(x + 1, y + 1, paneWidth - 2, paneHeight - 2);
        if (detailed) {
          light.fillStyle = '#ffffff';
          light.fillRect(x + paneWidth * .14,y + paneHeight * .10,paneWidth * .48,paneHeight * .085);
          light.fillStyle = '#333333';
          light.fillRect(x + paneWidth * .48,y,Math.max(1,width*.045),paneHeight);
          light.fillRect(x + paneWidth * .20,y + paneHeight * .66,paneWidth * .24,paneHeight * .30);
        }
        light.fillStyle = '#303030';
        light.fillRect(x + paneWidth * .73, y + 1, Math.max(1, paneWidth * .16), paneHeight - 2);
      }
    }
  }
  if (streetWall) paintStorefront(color,light,canvas.width,upperHeight,canvas.height,streetWall,finish);
  const diffuse = new CanvasTexture(canvas);
  const emissive = new CanvasTexture(mask);
  diffuse.colorSpace = SRGBColorSpace;
  for (const texture of [diffuse, emissive]) {
    texture.wrapS = RepeatWrapping;
    texture.anisotropy = 4;
  }
  return {diffuse, emissive, detailed};
}

function useFacades(detailed) {
  const textures = useMemo(() => {
    const named = Object.fromEntries(Object.entries(finishes).map(([key,finish]) => [key,facadeTextures(finish,detailed)]));
    const neighborhood = detailed ? smallBuildings.map(([, , width, depth, height],i) => {
      const dimensions = neighborhoodFacade(width,depth,height);
      const finish = finishes[i%4===0 ? 'offices' : 'low'];
      return facadeTextures({ ...finish, ...dimensions, seed: finish.seed+i*11 },true,dimensions);
    }) : [];
    return { named, neighborhood };
  },[detailed]);
  useEffect(() => () => {
    [...Object.values(textures.named),...textures.neighborhood].forEach(({diffuse,emissive}) => {
      diffuse.dispose();
      emissive.dispose();
    });
  },[textures]);
  return textures;
}

export function Block({size,at, color, metalness=0, roughness=.56, glow=0, snow=false, finish, walkSurface=false}) {
  return (
    <mesh position={at} castShadow={!snow} receiveShadow userData={{walkSurface}}>
      <boxGeometry args={size}/>
      <meshStandardMaterial key={finish || "plain"} color={color} metalness={metalness} roughness={roughness}
        {...finishMaterial(finish)} emissive={glow ? color : '#000000'} emissiveIntensity={0} userData={{nightLight:glow}}/>
    </mesh>
  );
}

function StreetLobby({ width, depth, round }) {
  const front = depth / 2 + .003;
  return <group name="Street entrance details">
    {[-1,1].map(side => <group key={side} rotation-y={side === 1 ? 0 : Math.PI}>
      <Block size={[width*.67,.083,.008]} at={[0,.056,front]} color="#8b847e" finish="stone"/>
      <Block size={[width*.56,.069,.005]} at={[0,.055,front+.005]} color="#322f31" metalness={.35}/>
      <Block size={[width*.49,.060,.004]} at={[0,.055,front+.008]} color={round ? '#6d8792' : '#796247'} glow={.27} metalness={.37} roughness={.22}/>
      {[-.24,-.08,.08,.24].map(x => <Block key={x} size={[.003,.064,.007]} at={[width*x,.055,front+.011]} color="#c0a981" metalness={.56}/>)}
      <Block size={[width*.65,.006,.045]} at={[0,.094,front+.017]} color="#72625a" finish="metal" metalness={.44}/>
      <Block size={[width*.52,.002,.029]} at={[0,.09,front+.026]} color="#ffca82" glow={1.35}/>
    </group>)}
  </group>;
}

function Facade({size,at,textures,radius,lobby=false}) {
  return <>
    <mesh position={at} castShadow receiveShadow>
      {radius ? <cylinderGeometry args={[radius,radius,size[1],48]}/> : <boxGeometry args={size}/>}
      <meshStandardMaterial map={textures.diffuse} emissiveMap={textures.emissive} emissive="#ffc481"
        metalness={radius ? .58 : .24} roughness={radius ? .24 : .43} envMapIntensity={radius ? .88 : .47}
        emissiveIntensity={0} userData={{nightLight:1.7}} onBeforeCompile={varyFacadeRoughness}/>
    </mesh>
    {textures.detailed && lobby && <StreetLobby width={size[0]} depth={lobby === true ? size[2] : lobby} round={Boolean(radius)}/>}
  </>;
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

function RoofSetbacks({ tiers, color, cap }) {
  return tiers.map(([width,depth,bottom,height], index) => <React.Fragment key={bottom}>
    <Block size={[width,height,depth]} at={[0,bottom+height/2,0]} color={color} finish="stone"/>
    <Block size={[width+.012,.008,depth+.012]} at={[0,bottom+height,0]} color={cap} metalness={.36}/>
    {[-1,1].map(side => <Block key={side} size={[width*.66,height*.36,.004]}
      at={[0,bottom+height*.55,side*(depth/2+.002)]} color="#637376" glow={index*.16} metalness={.49}/>)}
  </React.Fragment>);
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
      <Facade size={[.463,shaft,.442]} at={[0,shaft/2,0]} textures={textures} lobby={.55}/>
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
      {textures.detailed && [0,1,2,3].map(level => {
        const low = lantern-.14+level*.085;
        const wide = .112-level*.020;
        return [-1,1].flatMap(side => [
          <Beam key={'x'+side+'-'+level} from={[-wide,low,side*wide]} to={[wide,low,side*wide]} radius={.0055} glow={.69}/>,
          <Beam key={'z'+side+'-'+level} from={[side*wide,low,-wide]} to={[side*wide,low,wide]} radius={.0055} glow={.69}/>,
          <Beam key={'d'+side+'-'+level} from={[side*wide,low,-wide]} to={[side*(wide-.020),low+.085,wide-.020]} radius={.0048} glow={.45}/>,
        ]);
      })}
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
      <Facade size={[.43,shaft,.385]} at={[0,shaft/2,0]} textures={textures} lobby={.50}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=>(
        <Block key={`${x},${z}`} size={[.055,shaft+.065,.05]} at={[x*.204,(shaft+.065)/2,z*.181]} color="#c1ae9a"/>
      )))}
      <Block size={[.422,.06,.38]} at={[0,shaft+.03,0]} color="#988375" finish={textures.detailed && "stone"}/>
      {textures.detailed && <RoofSetbacks tiers={[[.405,.360,shaft+.05,.058],[.34,.30,shaft+.108,.042]]}
        color="#ac9290" cap="#7b9484"/>}
      <Pyramid at={[0,shaft+.207,0]} width={.43} height={.30} color="#43695e"/>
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
      <Facade size={[.48,shaft,.385]} at={[0,shaft/2,0]} textures={textures} lobby/>
      <Block size={[.52,.055,.42]} at={[0,shaft-.028,0]} color="#c8afa0"/>
      {[-.127,.127].map(x=>(
        <group key={x} position={[x,shaft,0]}>
          <Block size={[.21,.086,.333]} at={[0,.043,0]} color="#cbb4a4" glow={.13}/>
          <Block size={[.165,.103,.258]} at={[0,.13,0]} color="#d2b696" glow={.55}/>
          {textures.detailed && <>
            <Block size={[.206,.013,.302]} at={[0,.091,0]} color="#a88e75"/>
            <Block size={[.178,.014,.281]} at={[0,.182,0]} color="#e3c9a9" glow={.28}/>
            {[-.059,0,.059].map(x => <Block key={x} size={[.011,.080,.011]} at={[x,.132,.132]} color="#ddc6a9"/>)}
          </>}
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
      <Facade size={[.40,shaft,.40]} at={[0,shaft/2,0]} radius={.20} textures={textures} lobby={.49}/>
      {textures.detailed && <mesh position={[0,shaft+.068,0]} rotation-x={Math.PI/2}>
        <torusGeometry args={[.212,.004,8,64]}/>
        <meshStandardMaterial color="#d0b999" emissive="#ffe1a8" emissiveIntensity={0} userData={{nightLight:.62}} metalness={.57}/>
      </mesh>}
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
      <Facade size={[w,height*.94,d]} at={[0,height*.47,0]} textures={textures[style]} lobby/>
      <Block size={[w*1.08,.036,d*1.08]} at={[0,height*.94,0]} color="#bbc8cc" metalness={.24}/>
      {step && <Block size={[w*.64,height*.072,d*.72]} at={[0,height*.963,0]} color="#a9b5b7"/>}
      <Block size={[w*.56,.016,d*.63]} at={[0,height+(step?.038:-.098),0]} color={SNOW} snow/>
    </group>
  );
}

function Promenade({ textures }) {
  const height = normalizeHeight(sites.promenade[2]);
  const shaft = height * .86;
  const tiers = [[.285,.283,shaft-.01,.050],[.249,.243,shaft+.040,.052],
    [.204,.194,shaft+.092,.054],[.156,.137,shaft+.146,.053]];
  return <group name="Promenade Tower" position={mapAtlanta(...sites.promenade)}>
    <Facade size={[.27,shaft,.28]} at={[0,shaft/2,0]} textures={textures.offices} lobby/>
    <RoofSetbacks tiers={tiers} color="#778889" cap="#a5bab1"/>
    <Pyramid at={[0,shaft+.233,0]} width={.156} height={.081} color="#647c72"/>
    <Beam from={[0,shaft+.25,0]} to={[0,height,0]} radius={.0038} color="#bcc5bc" glow={.36}/>
  </group>;
}

function Truist({ textures }) {
  const height = normalizeHeight(sites.truist[2]);
  const shaft = height * .873;
  const tiers = [[.376,.394,shaft-.016,.066],[.315,.340,shaft+.050,.081],
    [.249,.267,shaft+.131,.078],[.178,.196,shaft+.209,.055]];
  return <group name="Truist Plaza" position={mapAtlanta(...sites.truist)}>
    <Facade size={[.363,shaft,.4]} at={[0,shaft/2,0]} textures={textures.truist} lobby/>
    <RoofSetbacks tiers={tiers} color="#a3a2a0" cap="#c0c9c7"/>
    <Block size={[.139,.026,.151]} at={[0,shaft+.273,0]} color="#a7b6bd" finish="metal"/>
    {[-1,1].flatMap(x => [-1,1].map(z => <Block key={x+','+z}
      size={[.014,.115,.013]} at={[x*.108,shaft+.194,z*.114]} color="#dfd4c2" glow={.25}/>))}
  </group>;
}

function MidtownPeachtree({textures}) {
  const height=normalizeHeight(sites.peachtree1100[2]);
  const shaft=height*.82;
  return (
    <group name="1100 Peachtree" position={mapAtlanta(...sites.peachtree1100)}>
      <Facade at={[0,shaft/2,0]} size={[.30,shaft,.28]} textures={textures.truist} lobby/>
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
      const x=.143+.034*t*t;
      const z=.125*(1-.67*t*t);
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
      <Facade at={[0,shaft/2,0]} size={[.287,shaft,.256]} textures={textures.offices} lobby/>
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

export default function AtlantaSkyline({ streetLevel }) {
  const {named:textures,neighborhood}=useFacades(streetLevel);
  return (
    <group name="Atlanta skyline">
      <Westin textures={textures.westin}/>
      <Peachtree textures={textures.peachtree}/>
      <BankOfAmerica textures={textures.bank}/>
      <OneAtlantic textures={textures.atlantic}/>
      <Truist textures={textures}/>
      <Office site={sites.georgia} name="Georgia-Pacific Tower" style="bank" footprint={[.38,.32]} rotation={.26} step textures={textures}/>
      <Office site={sites.bell} name="AT&T Midtown Center" style="offices" footprint={[.49,.38]} rotation={-.06} step textures={textures}/>
      <SymphonyTower textures={textures}/>
      <MidtownPeachtree textures={textures}/>
      <Promenade textures={textures}/>
      {smallBuildings.map(([x,z,w,d,h],i)=>(
        streetLevel && i === 7 ? <group key={i} name="Ponce City Market" position={[-.38,STREET,.48]}><PonceCityMarket/></group> :
        <group key={i} name={'Background '+i} position={[x,STREET,z]} rotation={[0,(noise(i)-.5)*.16,0]}>
          <Facade size={[w,h,d]} at={[0,h/2,0]} textures={neighborhood[i] ?? (i%4===0 ? textures.offices : textures.low)}/>
          {streetLevel && i === 19 && <StreetStorefront name="Starbucks" width={w} depth={d} front={1}/>}
          {streetLevel && i === 20 && <StreetStorefront name="Publix" width={w} depth={d} front={-1}/>}
          <Block size={[w*1.04,.025,d*1.04]} at={[0,h+.012,0]} color={SNOW} snow/>
        </group>
      ))}
    </group>
  );
}
