import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Block, mapAtlanta, Pyramid, STREET } from './AtlantaSkyline';

const brick = '#a14b3b';
const darkerBrick = '#78392f';
const sandstone = '#c4ab91';
const slate = '#394d56';
const snow = '#e1ebed';
const brass = '#e5ba69';

function useSign(label, color, font) {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = 96;
    const context = canvas.getContext('2d');
    context.font = font;
    context.fillStyle = color;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(label, 192, 49, 366);
    const sign = new THREE.CanvasTexture(canvas);
    sign.colorSpace = THREE.SRGBColorSpace;
    return sign;
  }, [label, color, font]);
  useEffect(() => () => texture.dispose(), [texture]);
  return texture;
}

function Sign({texture, at, size, rotation=0}) {
  return (
    <mesh position={at} rotation={[0,rotation,0]} renderOrder={1}>
      <planeGeometry args={size}/>
      <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#ffca79"
        transparent alphaTest={.32} emissiveIntensity={0} userData={{nightLight:.95}}/>
    </mesh>
  );
}

function ArchedWindow({at,width=.022,height=.060}) {
  return (
    <group position={at}>
      <Block size={[width+.007,height-.007,.004]} at={[0,-.004,0]} color={sandstone}/>
      <Block size={[width,height-.016,.006]} at={[0,-.005,.002]} color="#3a4651" glow={.40}/>
      <mesh position={[0,height*.275,.004]}>
        <circleGeometry args={[width*.5,12,0,Math.PI]}/>
        <meshStandardMaterial color="#34434c" roughness={.39}/>
      </mesh>
    </group>
  );
}

function TechTower() {
  const sign = useSign('T E C H', '#f4d196', '900 75px Georgia');
  const plaque = useSign('GT', '#ffda84', '900 87px Georgia');
  const [x, y, z] = mapAtlanta(33.772389,-84.394722);
  return (
    <group name="Georgia Tech Tower" position={[x,y,z+.30]} rotation={[0,Math.atan2(x,z+.30),0]} scale={1.62}>
      <Block size={[.55,.019,.32]} at={[0,.009,0]} color="#dbe7e8" snow/>
      <Block size={[.49,.165,.223]} at={[0,.103,0]} color={brick}/>
      <Block size={[.505,.026,.234]} at={[0,.041,0]} color={sandstone}/>
      <Block size={[.499,.014,.232]} at={[0,.185,0]} color={darkerBrick}/>
      {[-.172,.172].map(x=>(
        <group key={x} position={[x,0,0]}>
          <Pyramid at={[0,.234,0]} width={.24} height={.11} color={slate}/>
          {[-.056,0,.056].map(column=>(
            <React.Fragment key={column}>
              <ArchedWindow at={[column,.089,.114]} height={.044}/>
              <ArchedWindow at={[column,.152,.114]} height={.041}/>
            </React.Fragment>
          ))}
        </group>
      ))}
      <Block size={[.152,.369,.136]} at={[0,.198,.035]} color={brick}/>
      <Block size={[.165,.016,.147]} at={[0,.313,.035]} color={darkerBrick}/>
      <Block size={[.186,.012,.164]} at={[0,.374,.035]} color={sandstone}/>
      <Pyramid at={[0,.433,.035]} width={.156} height={.138} color={slate}/>
      {[-1,1].flatMap(x=>[-1,1].map(z=>(
        <group key={`${x},${z}`} position={[x*.075,.356,.035+z*.068]}>
          <mesh><cylinderGeometry args={[.012,.015,.058,8]}/><meshStandardMaterial color={darkerBrick}/></mesh>
          <mesh position={[0,.053,0]}><coneGeometry args={[.021,.05,10]}/><meshStandardMaterial color={slate}/></mesh>
        </group>
      )))}
      {[-.034,.034].flatMap(x=>[.208,.269,.330].map(y=><ArchedWindow key={`${x},${y}`} at={[x,y,.104]} width={.022} height={.037}/>))}
      <Sign texture={sign} at={[0,.392,.118]} size={[.162,.041]}/>
      <Sign texture={sign} at={[.084,.392,.035]} size={[.146,.041]} rotation={Math.PI/2}/>
      <group name="GT entrance plaque">
        <Block at={[0,.166,.116]} size={[.087,.030,.007]} color="#704a37" metalness={.35}/>
        <Sign texture={plaque} at={[0,.166,.121]} size={[.17,.024]}/>
      </group>
      <mesh position={[0,.497,.035]}><coneGeometry args={[.009,.045,8]}/><meshStandardMaterial color={brass} metalness={.66}/></mesh>
    </group>
  );
}

const domeRadius = .300;
const domeRise = .141;
const domeTop = .133;
const ribCount = 32;

function DomeRibs() {
  const ribs = useMemo(() => {
    const positions = [];
    const point = (heading, pitch) => [
      Math.cos(heading) * (domeRadius+.0016) * Math.sin(pitch),
      domeTop+(domeRise+.0017)*Math.cos(pitch),
      Math.sin(heading) * (domeRadius+.0016) * Math.sin(pitch),
    ];
    for(let rib=0; rib<ribCount; rib++){
      const heading=2*Math.PI*rib/ribCount;
      for(let part=0; part<14; part++){
        positions.push(...point(heading,part*Math.PI/28),...point(heading,(part+1)*Math.PI/28));
      }
    }
    return new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  }, []);
  return <lineSegments geometry={ribs}><lineBasicMaterial color="#d3dadd" transparent opacity={.44}/></lineSegments>;
}

function McCamishPavilion() {
  const sign = useSign('MCCAMISH PAVILION', '#f3e5c4', '800 37px Arial');
  const [x, y, z] = mapAtlanta(33.78083,-84.39278);
  return (
    <group name="McCamish Pavilion" position={[x-.045,y,z+.075]} rotation={[0,Math.atan2(x-.045,z+.075),0]} scale={1.49}>
      <mesh position={[0,.008,0]} receiveShadow>
        <cylinderGeometry args={[.334,.342,.017,48]}/><meshStandardMaterial color={snow} roughness={.86}/>
      </mesh>
      <mesh position={[0,.075,0]} castShadow receiveShadow>
        <cylinderGeometry args={[.292,.297,.116,48]}/><meshStandardMaterial color="#77746b" roughness={.79}/>
      </mesh>
      <mesh position={[0,domeTop,0]} scale={[1,domeRise/domeRadius,1]} castShadow>
        <sphereGeometry args={[domeRadius,48,18,0,Math.PI*2,0,Math.PI/2]}/>
        <meshStandardMaterial color="#91a1aa" metalness={.57} roughness={.43}/>
      </mesh>
      <DomeRibs/>
      <mesh position={[0,domeTop,0]} rotation={[-Math.PI/2,0,0]}>
        <torusGeometry args={[.300,.006,8,52]}/><meshStandardMaterial color="#b2b5b3" metalness={.52}/>
      </mesh>
      <Block size={[.334,.113,.151]} at={[0,.069,.236]} color="#727a7c"/>
      <Block size={[.342,.016,.161]} at={[0,.128,.238]} color="#b7c6c9" snow/>
      {Array.from({length:8},(_,i)=>(
        <Block key={i} size={[.032,.075,.012]} at={[(i-3.5)*.039,.070,.313]} color="#878778" metalness={.32} glow={.73}/>
      ))}
      <Sign texture={sign} at={[0,.120,.321]} size={[.284,.045]}/>
    </group>
  );
}

function FoxTheatre() {
  const [east,,depth] = mapAtlanta(33.77250,-84.38556);
  const sign = useSign('F O X', '#fff0c0', '900 75px Georgia');
  return (
    <group name="Fox Theatre" position={[east+.046,STREET,depth+.23]} rotation={[0,.09,0]}>
      <Block size={[.34,.19,.26]} at={[0,.096,0]} color="#b99369"/>
      <Block size={[.349,.018,.268]} at={[0,.196,0]} color="#ded3b7" snow/>
      <Block size={[.231,.026,.091]} at={[0,.10,.155]} color="#80514d" glow={.91}/>
      <Block size={[.234,.014,.099]} at={[0,.116,.153]} color={brass} metalness={.39} glow={.62}/>
      <Sign texture={sign} at={[0,.10,.204]} size={[.214,.031]}/>
      {[-.136,.136].map(x=>(
        <group key={x} position={[x,.19,.092]}>
          <Block size={[.043,.099,.046]} at={[0,.038,0]} color="#a98a63"/>
          <Pyramid width={.058} height={.062} at={[0,.116,0]} color="#9e8c64" glow={.28}/>
        </group>
      ))}
    </group>
  );
}

export default function AtlantaCampus() {
  return (
    <>
      <TechTower/>
      <McCamishPavilion/>
      <FoxTheatre/>
    </>
  );
}
