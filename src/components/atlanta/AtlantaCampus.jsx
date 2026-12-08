import React, { Suspense, useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import SceneFallback from '../SceneFallback';
import FoxStreetAsset from './FoxStreetAsset';
import TechTowerAsset from './TechTowerAsset';
import { finishMaterial } from './SurfaceFinish';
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

function Gable({ x }) {
  const geometry = useMemo(() => {
    const end = new THREE.Shape();
    end.moveTo(-.115,0);
    end.lineTo(0,.087);
    end.lineTo(.115,0);
    end.closePath();
    return new THREE.ExtrudeGeometry(end,{depth:.240,bevelEnabled:false});
  },[]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <group position={[x,.184,-.117]}>
    <mesh geometry={geometry} castShadow receiveShadow>
      <meshStandardMaterial color="#9b5740" {...finishMaterial('brick')}/>
    </mesh>
    {[-1,1].map(side => <mesh key={side} position={[side*.057,.048,.119]} rotation-z={-side*.65}>
      <boxGeometry args={[.151,.013,.254]}/>
      <meshStandardMaterial color="#526168" roughness={.63} {...finishMaterial('metal')}/>
    </mesh>)}
    <ArchedWindow at={[0,.032,.244]} width={.020} height={.029}/>
  </group>;
}

function TowerPortal() {
  const geometry = useMemo(() => {
    const arch = new THREE.Shape();
    arch.moveTo(-.04,0);
    arch.lineTo(-.04,.08);
    arch.absarc(0,.08,.04,Math.PI,0,true);
    arch.lineTo(.04,0);
    arch.lineTo(.025,0);
    arch.lineTo(.025,.08);
    arch.absarc(0,.08,.025,0,Math.PI,false);
    arch.lineTo(-.025,0);
    arch.closePath();
    return new THREE.ExtrudeGeometry(arch,{depth:.009,bevelSize:.0016,bevelThickness:.0016,bevelSegments:2,steps:1});
  },[]);
  useEffect(() => () => geometry.dispose(),[geometry]);
  return <mesh geometry={geometry} position={[0,.017,.121]} castShadow receiveShadow>
    <meshStandardMaterial color="#cab39b" roughness={.73} {...finishMaterial('stone')}/>
  </mesh>;
}

function TechTower({ streetLevel, daylight }) {
  const [streetReady,setStreetReady]=useState(false);
  const sign = useSign('T E C H', '#f4d196', '900 75px Georgia');
  const plaque = useSign('GT', '#ffda84', '900 87px Georgia');
  const [x, y, z] = mapAtlanta(33.772389,-84.394722);
  return (
    <group name="Georgia Tech Tower" position={[x,y,z+.30]} rotation={[0,Math.atan2(x,z+.30),0]} scale={1.62}>
      {/* The street survey still uses these simpler shapes for collisions. */}
      <group visible={!streetLevel || !streetReady}>
        <Block walkSurface={streetLevel} size={[.55,.019,.32]} at={[0,.009,0]} color={streetLevel ? '#a29b8f' : '#dbe7e8'} finish={streetLevel && 'stone'} snow={!streetLevel}/>
        <Block size={[.49,.165,.223]} at={[0,.103,0]} color={streetLevel ? "#94604a" : brick} finish={streetLevel && "brick"}/>
        <Block size={[.505,.026,.234]} at={[0,.041,0]} color={sandstone} finish={streetLevel && "stone"}/>
        <Block size={[.499,.014,.232]} at={[0,.185,0]} color={darkerBrick} finish={streetLevel && "brick"}/>
        {[-.172,.172].map(x=>(
          <group key={x} position={[x,0,0]}>
            {!streetLevel && <Pyramid at={[0,.234,0]} width={.24} height={.11} color={slate}/>}
            {[-.056,0,.056].map(column=>(
              <React.Fragment key={column}>
                <ArchedWindow at={[column,.089,.114]} height={.044}/>
                <ArchedWindow at={[column,.152,.114]} height={.041}/>
              </React.Fragment>
            ))}
          </group>
        ))}
        {streetLevel && [-.172,.172].map(x => <Gable key={x} x={x}/>)}
        <Block size={[.152,.369,.136]} at={[0,.198,.035]} color={streetLevel ? "#94604a" : brick} finish={streetLevel && "brick"}/>
        <Block size={[.165,.016,.147]} at={[0,.313,.035]} color={darkerBrick} finish={streetLevel && "brick"}/>
        <Block size={[.186,.012,.164]} at={[0,.374,.035]} color={sandstone} finish={streetLevel && "stone"}/>
        <Pyramid at={[0,.433,.035]} width={.156} height={.138} color={slate}/>
        {[-1,1].flatMap(x=>[-1,1].map(z=>(
          <group key={`${x},${z}`} position={[x*.075,.356,.035+z*.068]}>
            <mesh><cylinderGeometry args={[.012,.015,.058,8]}/><meshStandardMaterial color={darkerBrick} {...finishMaterial(streetLevel && "brick")}/></mesh>
            <mesh position={[0,.053,0]}><coneGeometry args={[.021,.05,10]}/><meshStandardMaterial color={slate}/></mesh>
          </group>
        )))}
        {[-.034,.034].flatMap(x=>[.208,.269,.330].map(y=><ArchedWindow key={`${x},${y}`} at={[x,y,.104]} width={.022} height={.037}/>))}
        <Sign texture={sign} at={[0,.392,.118]} size={[.162,.041]}/>
        <Sign texture={sign} at={[.084,.392,.035]} size={[.146,.041]} rotation={Math.PI/2}/>
        <group name="GT entrance plaque">
          {streetLevel && <TowerPortal/>}
          <Block at={[0,.063,.113]} size={[.056,.104,.009]} color={sandstone}/>
          <Block at={[0,.059,.119]} size={[.042,.092,.006]} color="#51382d"/>
          <Block at={[0,.078,.123]} size={[.030,.047,.002]} color="#ce9961" glow={.65}/>
          <Block at={[0,.079,.125]} size={[.002,.049,.004]} color="#805335"/>
          <Block at={[0,.032,.125]} size={[.014,.004,.004]} color={brass}/>
          <Block at={[0,.166,.116]} size={[.087,.030,.007]} color="#704a37" metalness={.35}/>
          <Sign texture={plaque} at={[0,.166,.121]} size={[.17,.024]}/>
        </group>
        <mesh position={[0,.497,.035]}><coneGeometry args={[.009,.045,8]}/><meshStandardMaterial color={brass} metalness={.66}/></mesh>
      </group>
      {streetLevel && <SceneFallback fallback={null}>
        <Suspense fallback={null}><TechTowerAsset daylight={daylight} onReady={setStreetReady}/></Suspense>
      </SceneFallback>}
      {streetLevel && streetReady && <group userData={{skipWalkingSolids:true}}>
        <Block at={[0,.166,.116]} size={[.073,.025,.004]} color="#513b29" metalness={.35}/>
        <Sign texture={plaque} at={[0,.166,.119]} size={[.087,.021]}/>
      </group>}
      {streetLevel && <pointLight position={[0,.11,.153]} color="#ffc58b" intensity={(1-daylight)*.019} distance={.35} decay={2}/>}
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

function McCamishPavilion({ streetLevel }) {
  const sign = useSign('MCCAMISH PAVILION', '#f3e5c4', '800 37px Arial');
  const [x, y, z] = mapAtlanta(33.78083,-84.39278);
  const position = streetLevel ? [.98,y,-1.51] : [x-.045,y,z+.075];
  const heading = streetLevel ? .08 : Math.atan2(position[0], position[2]);
  return (
    <group name="McCamish Pavilion" position={position} rotation-y={heading} scale={1.49}>
      <mesh position={[0,.008,0]} receiveShadow userData={{walkSurface:streetLevel}}>
        <cylinderGeometry args={[.334,.342,.017,48]}/><meshStandardMaterial color={snow} roughness={.86}/>
      </mesh>
      <mesh position={[0,.075,0]} castShadow receiveShadow>
        <cylinderGeometry args={[.292,.297,.116,48]}/><meshStandardMaterial color="#77746b" roughness={.79} {...finishMaterial(streetLevel && "stone")}/>
      </mesh>
      <mesh position={[0,domeTop,0]} scale={[1,domeRise/domeRadius,1]} castShadow>
        <sphereGeometry args={[domeRadius,48,18,0,Math.PI*2,0,Math.PI/2]}/>
        <meshStandardMaterial color="#91a1aa" metalness={.57} roughness={.43} {...finishMaterial(streetLevel && "metal")}/>
      </mesh>
      <DomeRibs/>
      <mesh position={[0,domeTop,0]} rotation={[-Math.PI/2,0,0]}>
        <torusGeometry args={[.300,.006,8,52]}/><meshStandardMaterial color="#b2b5b3" metalness={.52}/>
      </mesh>
      <Block size={[.334,.113,.151]} at={[0,.069,.236]} color="#727a7c" finish={streetLevel && "stone"}/>
      <Block size={[.342,.016,.161]} at={[0,.128,.238]} color="#b7c6c9" snow/>
      {Array.from({length:8},(_,i)=>(
        <Block key={i} size={[.032,.075,.012]} at={[(i-3.5)*.039,.070,.313]} color="#878778" metalness={.32} glow={.73}/>
      ))}
      {streetLevel && <>
        <object3D name="Walking entrance" position={[0,0,.451]}/>
        <object3D name="Walking entrance view" position={[0,.115,.362]}/>
        <Block walkSurface size={[.47,.008,.147]} at={[0,.009,.367]} color="#a9aaa1" finish="stone"/>
        <Block size={[.305,.086,.008]} at={[0,.066,.317]} color="#625e50" finish="metal" metalness={.38}/>
        <Block size={[.271,.062,.008]} at={[0,.064,.322]} color="#79604a" metalness={.42} roughness={.19} glow={.46}/>
        {[-4,-3,-2,-1,0,1,2,3,4].map(i => <Block key={i} size={[.003,.066,.007]}
          at={[i*.034,.064,.328]} color="#9b9a8c" metalness={.48}/>)}
        {[-.044,-.021,.021,.044].map(x => <group key={x} position={[x,.061,.337]}>
          <Block size={[.008,.002,.004]} at={[0,0,0]} color="#d2b47e" metalness={.68}/>
          <Block size={[.003,.016,.0045]} at={[0,.002,.003]} color="#ad9974" metalness={.64}/>
        </group>)}
        <Block size={[.355,.011,.076]} at={[0,.105,.348]} color="#798d95" finish="metal" metalness={.65}/>
        <Block size={[.302,.002,.04]} at={[0,.099,.358]} color="#e9c081" glow={.85}/>
        {[-.19,.19].map(side=><group key={side} position={[side,0,.342]}>
          <Block size={[.013,.112,.013]} at={[0,.056,0]} color="#59636a" finish="metal" metalness={.5}/>
          <Block size={[.039,.013,.041]} at={[0,.009,0]} color="#aaa597" finish="stone"/>
        </group>)}
      </>}
      <Sign texture={sign} at={[0,.120,.321]} size={[.284,.045]}/>
    </group>
  );
}

function FoxArch({ at }) {
  const arch = useMemo(() => {
    const shape = new THREE.Shape();
    shape.moveTo(-.5,0);
    shape.lineTo(-.5,.54);
    shape.quadraticCurveTo(-.48,.80,0,1);
    shape.quadraticCurveTo(.48,.80,.5,.54);
    shape.lineTo(.5,0);
    shape.closePath();
    return shape;
  },[]);
  return <group position={at}>
    <mesh scale={[.071,.105,1]}>
      <shapeGeometry args={[arch,16]}/><meshStandardMaterial color="#d9b98e"/>
    </mesh>
    <mesh position={[0,.003,.001]} scale={[.054,.088,1]}>
      <shapeGeometry args={[arch,16]}/><meshStandardMaterial color="#35282b" emissive="#e6a15e" userData={{nightLight:.29}}/>
    </mesh>
    <Block at={[0,.025,.002]} size={[.002,.052,.004]} color="#ac855c"/>
  </group>;
}

function FoxTheatre({ streetLevel, daylight }) {
  const [streetReady, setStreetReady] = useState(false);
  const [east,,depth] = mapAtlanta(33.77250,-84.38556);
  const marquee = useSign('FOX THEATRE', '#fff2c5', '900 57px Georgia');
  const letters = [useSign('F','#fff2dc','900 88px Georgia'),useSign('O','#fff2dc','900 88px Georgia'),useSign('X','#fff2dc','900 88px Georgia')];
  return (
    <group name="Fox Theatre" position={[east+.046,STREET,depth+.23]} rotation={[0,.09,0]}>
      <group visible={!streetLevel || !streetReady}>
        <Block size={[.39,.227,.27]} at={[0,.117,0]} color="#ad805d"/>
        <Block size={[.40,.018,.285]} at={[0,.232,0]} color="#d9c4a4" snow/>
        <Block size={[.29,.141,.051]} at={[.015,.086,.132]} color="#b79571"/>
        {[.036,.127,.175,.214].map(y => <Block key={y} size={[.391,.005,.008]} at={[0,y,.137]} color="#d5bb97"/>)}
        {[-.072,.006,.084].map(x => <FoxArch key={x} at={[x,.005,.16]}/>)}
        <Block size={[.275,.041,.105]} at={[.006,.125,.181]} color="#7d292e"/>
        <Block size={[.281,.006,.109]} at={[.006,.148,.181]} color="#dbab66" metalness={.35}/>
        <Block size={[.276,.005,.108]} at={[.006,.102,.181]} color="#daab66" glow={.42}/>
        <Sign texture={marquee} at={[.007,.126,.236]} size={[.235,.030]}/>
        {[-1,1].map(side => <group key={side} position={[side*.158,.20,.108]}>
          <Block size={[.050,.135,.060]} at={[0,.037,0]} color="#b69671"/>
          {[.004,.058,.092,.103].map(y => <Block key={y} size={[.058,.005,.067]} at={[0,y,0]} color="#dfc29a"/>)}
          <mesh position={[0,.124,0]} scale={[.034,.047,.036]}>
            <sphereGeometry args={[1,18,12,0,Math.PI*2,0,Math.PI*.73]}/><meshStandardMaterial color="#777557" metalness={.29}/>
          </mesh>
          <mesh position={[0,.175,0]}><sphereGeometry args={[.007,10,8]}/><meshStandardMaterial color="#d7a966" metalness={.6}/></mesh>
        </group>)}
        <Block size={[.062,.209,.022]} at={[-.131,.267,.176]} color="#cb9b61" glow={.42}/>
        <Block size={[.054,.201,.024]} at={[-.131,.267,.179]} color="#a12f38" glow={.52}/>
        {letters.map((letter,i) => <Sign key={i} texture={letter} at={[-.131,.327-i*.058,.192]} size={[.147,.039]}/>)}
        {Array.from({length:19},(_,i) => <mesh key={i} position={[-.123+i*.014,.104,.237]}>
          <sphereGeometry args={[.0023,7,5]}/><meshStandardMaterial color="#fff2c2" emissive="#ffc370" userData={{nightLight:2.3}}/>
        </mesh>)}
      </group>
      {streetLevel && <mesh name="Fox Theatre sidewalk surface" position={[0,.0136,.199]} visible={false}
        userData={{walkSurface:true}}>
        <boxGeometry args={[.416,.001,.135]}/><meshBasicMaterial/>
      </mesh>}
      {streetLevel && <SceneFallback fallback={null}>
        <Suspense fallback={null}><FoxStreetAsset daylight={daylight} onReady={setStreetReady}/></Suspense>
      </SceneFallback>}
    </group>
  );
}

export default function AtlantaCampus({ streetLevel, daylight }) {
  return (
    <>
      <TechTower streetLevel={streetLevel} daylight={daylight}/>
      <McCamishPavilion streetLevel={streetLevel}/>
      <FoxTheatre streetLevel={streetLevel} daylight={daylight}/>
    </>
  );
}
