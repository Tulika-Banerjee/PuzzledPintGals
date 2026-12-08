import React, { Suspense, useEffect, useLayoutEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { evergreenCanopy, foliageGrain } from './evergreenCanopy';
import AtlantaBench from './AtlantaBench';
import EvergreenStand from './EvergreenStand';
import { LakeGeese } from './AtlantaBirds';
import { finishMaterial } from './SurfaceFinish';
import { Block, mapAtlanta, noise, STREET } from './AtlantaSkyline';
import SceneFallback from '../SceneFallback';

function fitSite(latitude, longitude, footprintCenterRadius) {
  const [x,y,z] = mapAtlanta(latitude, longitude);
  const scale = Math.min(1, footprintCenterRadius / Math.hypot(x,z));
  return [x*scale,y,z*scale];
}

function triangles(faces) {
  const geometry = new THREE.BufferGeometry()
    .setAttribute('position',new THREE.Float32BufferAttribute(faces.flat(2),3));
  geometry.computeVertexNormals();
  return geometry;
}

const stadiumRadii = [.298,.301,.277,.287,.292,.312,.278,.289];
const stadiumHeights = [.222,.231,.197,.213,.227,.235,.204,.212];
const segment = Math.PI/4;
const ringPoint = (radius, height, angle) => [radius*Math.cos(angle),height,radius*Math.sin(angle)];
const stadiumAngle = index => index*segment;
const stadiumEdge = index => ringPoint(stadiumRadii[index%8],stadiumHeights[index%8],stadiumAngle(index));

function emblemMount(face) {
  const [a,b,c] = face.map(point => new THREE.Vector3(...point));
  // Weight the corners by the opposite edge lengths to find the triangle's incenter.
  const sides = [b.distanceTo(c),c.distanceTo(a),a.distanceTo(b)];
  const perimeter = sides[0] + sides[1] + sides[2];
  const normal = new THREE.Triangle(a,b,c).getNormal(new THREE.Vector3());
  const right = new THREE.Vector3(0,1,0).cross(normal).normalize();
  const up = new THREE.Vector3().crossVectors(normal,right);
  const basis = new THREE.Matrix4().makeBasis(right,up,normal);
  return {
    position:a.clone().multiplyScalar(sides[0]/perimeter)
      .addScaledVector(b,sides[1]/perimeter).addScaledVector(c,sides[2]/perimeter)
      .addScaledVector(normal,.0018),
    quaternion:new THREE.Quaternion().setFromRotationMatrix(basis),
  };
}

function StadiumEmblem({mount}) {
  const shapes = useMemo(()=>{
    const ring = new THREE.Shape().absarc(0,0,.043,0,Math.PI*2,false);
    ring.holes.push(new THREE.Path().absarc(0,0,.037,0,Math.PI*2,true));
    const points = Array.from({length:6},(_,i)=>{
      const angle = Math.PI/2 + i*Math.PI/3;
      const radius = i%2 ? .009 : .037;
      return new THREE.Vector2(Math.cos(angle)*radius,Math.sin(angle)*radius);
    });
    return [ring,new THREE.Shape(points)];
  },[]);
  return (
    <mesh name="Mercedes-Benz three-pointed star" position={mount.position} quaternion={mount.quaternion}>
      <shapeGeometry args={[shapes,40]}/>
      <meshStandardMaterial color="#ebf2f5" metalness={.25} roughness={.34}
        emissive="#ecf5ff" emissiveIntensity={0} userData={{nightLight:.8}}/>
    </mesh>
  );
}

function buildStadium() {
  const metal = [];
  const glass = [];
  const roof = [];
  const seams = [];
  for(let i=0;i<8;i++){
    const angle=stadiumAngle(i);
    const outer=stadiumEdge(i);
    const next=stadiumEdge(i+1);
    const ground=ringPoint(.224,.030,angle+.062);
    const nextGround=ringPoint(.224,.030,angle+segment+.062);
    const belt=ringPoint(.265,.098,angle+.115);
    const nextBelt=ringPoint(.265,.098,angle+segment+.115);
    const glassWing=i===0||i===1||i===7;
    (glassWing?glass:metal).push([ground,nextGround,belt],[nextGround,nextBelt,belt]);
    metal.push([belt,outer,next],[belt,next,nextBelt]);

    const inner=ringPoint(.117,.223,angle+.36);
    const nextInner=ringPoint(.117,.223,angle+segment+.36);
    const fold=ringPoint(.240,.248,angle+.18);
    roof.push([outer,inner,fold],[inner,nextInner,fold],[nextInner,next,fold],[next,outer,fold]);
    seams.push(...outer,...inner,...inner,...nextInner,...fold,...outer);
    seams.push(...outer,...belt,...belt,...nextBelt);
  }
  return {
    metal:triangles(metal),
    glass:triangles(glass),
    roof:triangles(roof),
    seams:new THREE.BufferGeometry().setAttribute('position',new THREE.Float32BufferAttribute(seams,3)),
    emblem:emblemMount(metal[0]),
  };
}

function MercedesBenzStadium({ streetLevel }) {
  const meshes = useMemo(buildStadium, []);
  const [x, y, z] = fitSite(33.75542,-84.40085,1.97);
  const position = [x+.32,y,z-.10];
  const glassFacadeYaw = 3*Math.PI/8;
  const outwardYaw = Math.atan2(position[0],position[2]) - glassFacadeYaw;
  return (
    <group name="Mercedes-Benz Stadium" position={position} rotation={[0,outwardYaw,0]} scale={1.78}>
      <mesh position={[0,.009,0]} receiveShadow userData={{walkSurface:streetLevel}}>
        <cylinderGeometry args={[.324,.33,.018,12]}/>
        <meshStandardMaterial color="#c5d5d9" roughness={.84}/>
      </mesh>
      <mesh geometry={meshes.metal} castShadow userData={{walkSolid:streetLevel}}>
        <meshStandardMaterial color="#778c96" metalness={.52} roughness={.34} side={THREE.DoubleSide} {...finishMaterial(streetLevel && "metal")}/>
      </mesh>
      <mesh geometry={meshes.glass} castShadow userData={{walkSolid:streetLevel}}>
        <meshStandardMaterial color="#7695a9" metalness={.63} roughness={.21} side={THREE.DoubleSide}
          emissive="#e4a659" emissiveIntensity={0} userData={{nightLight:.48}}/>
      </mesh>
      <mesh geometry={meshes.roof} name="Eight-panel stadium roof" castShadow receiveShadow>
        <meshStandardMaterial color="#d8e2e2" metalness={.32} roughness={.44} side={THREE.DoubleSide} {...finishMaterial(streetLevel && "metal")}/>
      </mesh>
      <lineSegments geometry={meshes.seams} renderOrder={1}>
        <lineBasicMaterial color="#617884" transparent opacity={.72}/>
      </lineSegments>
      <StadiumEmblem mount={meshes.emblem}/>
      {streetLevel && <group rotation-y={glassFacadeYaw}>
        <Block at={[0,.057,.291]} size={[.227,.074,.008]} color="#303d46" finish="metal" metalness={.53}/>
        <Block at={[0,.055,.296]} size={[.205,.061,.005]} color="#a48766" metalness={.29} glow={.58}/>
        {[-4,-3,-2,-1,0,1,2,3,4].map(i => <Block key={i} at={[i*.025,.056,.302]}
          size={[.0026,.063,.004]} color="#bac4c5" metalness={.71}/>)}
        <Block at={[0,.098,.308]} size={[.244,.008,.041]} color="#88949b" finish="metal" metalness={.62}/>
        {[-.104,-.052,0,.052,.104].map(x => <mesh key={x} position={[x,.066,.306]} rotation-z={-.43}>
          <boxGeometry args={[.0038,.073,.004]}/>
          <meshStandardMaterial color="#c0ccd0" metalness={.62}/>
        </mesh>)}
      </group>}
      <mesh position={[0,.113,0]} rotation={[-Math.PI/2,0,0]}>
        <ringGeometry args={[.125,.231,40]}/>
        <meshStandardMaterial color="#742e34" roughness={.91}/>
      </mesh>
      <mesh position={[0,.118,0]} rotation={[-Math.PI/2,0,0]}>
        <planeGeometry args={[.169,.119]}/>
        <meshStandardMaterial color="#59725e" roughness={.92} emissive="#909b69"
          emissiveIntensity={0} userData={{nightLight:.29}}/>
      </mesh>
      {[-.061,-.04,-.02,0,.02,.04,.061].map(x=>(
        <Block key={x} size={[.0018,.001,.092]} at={[x,.119,0]} color="#cad4ba" snow/>
      ))}
      <mesh position={[0,.213,0]} rotation={[-Math.PI/2,0,0]}>
        <torusGeometry args={[.111,.0035,6,40]}/>
        <meshStandardMaterial color="#b89f77" metalness={.32} emissive="#ffc46f"
          emissiveIntensity={0} userData={{nightLight:1.22}}/>
      </mesh>
    </group>
  );
}

const shoreline = [
  [-.224,-.045],[-.172,-.124],[-.060,-.136],[.106,-.088],[.174,-.028],[.155,.045],
  [.116,.064],[.094,.145],[.022,.181],[-.046,.155],[-.076,.096],[-.162,.088],[-.218,.027],
];
const parkOutline = [
  [-.35,-.24],[-.22,-.41],[-.04,-.435],[.083,-.34],[.205,-.165],[.264,.06],[.258,.33],
  [.205,.51],[.127,.66],[.038,.81],[-.12,.99],[-.32,1.14],[-.50,1.23],[-.71,1.16],
  [-.80,.97],[-.76,.72],[-.655,.45],[-.52,.22],[-.405,-.02],
];

function groundShape(outline) {
  const curve = new THREE.CatmullRomCurve3(
    outline.map(([x,z])=>new THREE.Vector3(x,0,z)), true
  );
  return new THREE.Shape(curve.getPoints(76).map(({x,z})=>new THREE.Vector2(x,-z)));
}

function Oval({at,radii,color,roughness=.89,finish,walkSurface=false}) {
  return (
    <mesh position={at} rotation={[-Math.PI/2,0,0]} scale={[radii[0],radii[1],1]} receiveShadow userData={{walkSurface}}>
      <circleGeometry args={[1,48]}/><meshStandardMaterial color={color} roughness={roughness} {...finishMaterial(finish)}/>
    </mesh>
  );
}

const bridgeStart = -.240;
const bridgeEnd = .139;
const bridgeWidth = .075;
const bridgeLength = bridgeEnd-bridgeStart;
const bridgeCenter = (bridgeStart+bridgeEnd)/2;
const deckHeight = x => .018+.005*(x-bridgeStart)/bridgeLength+.0415*(1-((x-bridgeCenter)/(bridgeLength/2))**2);
const railHeight = .042;

function ParkBridge() {
  const rails=useMemo(()=>[-.035,.035].map(z=>{
    const points=Array.from({length:21},(_,i)=>{
      const x=bridgeStart+i*bridgeLength/20;
      return new THREE.Vector3(x,deckHeight(x)+railHeight,z);
    });
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),24,.003,6);
  }),[]);
  return (
    <group position={[.113,0,.065]} rotation-y={.64} name="Clara Meer footbridge"
      userData={{ lakePassage:[bridgeStart+.002,bridgeEnd-.002,-.028,.028] }}>
      {Array.from({length:19},(_,i)=>{
        const dx=bridgeLength/19;
        const x=bridgeStart+dx*(i+.5);
        const slope=(deckHeight(x+dx/2)-deckHeight(x-dx/2))/dx;
        return <group key={i} position={[x,deckHeight(x),0]} rotation-z={Math.atan(slope)}>
          <Block walkSurface size={[Math.hypot(dx,slope*dx)+.0002,.008,bridgeWidth]} at={[0,-.004,0]}
            color={['#a68163','#967358','#a27b5e'][i%3]} finish="wood"/>
        </group>;
      })}
      {[bridgeStart+.018,bridgeEnd-.018].map(x=><Block key={x} walkSurface size={[.041,.039,.087]}
        at={[x,-.003,0]} color="#7f8175" finish="stone"/>)}
      {[-.148,-.042,.065].flatMap(x=>[-.027,.027].map(z=><Block key={x+':'+z}
        at={[x,(deckHeight(x)-.033)/2,z]} size={[.012,deckHeight(x)+.025,.012]} color="#765541" finish="wood"/>))}
      {rails.map((geometry,i)=><mesh key={i} geometry={geometry} castShadow>
        <meshStandardMaterial color="#765744" roughness={.87} {...finishMaterial('wood')}/>
      </mesh>)}
      {[-.218,-.161,-.104,-.047,.010,.067,.120].flatMap(x=>[-.035,.035].map(z=><Block key={x+':'+z}
        at={[x,deckHeight(x)+railHeight/2-.003,z]} size={[.005,.057,.005]} color="#795842" finish="wood"/>))}
    </group>
  );
}

const parkTrees = [
  [-.34,-.098,.089],[-.29,.058,.112],[-.244,.164,.092],[-.13,.212,.091],[-.355,.113,.068],
  [-.088,-.207,.115],[.053,-.231,.122],[.191,-.157,.100],[.267,-.092,.091],[.351,.104,.103],
  [.257,.198,.128],[.175,.236,.085],[.073,.242,.100],[-.218,-.202,.118],[.322,-.053,.093],
  [-.35,.31,.094],[-.31,.41,.111],[-.32,.54,.12],[-.24,.66,.106],[-.17,.74,.104],
  [-.04,.78,.091],[.10,.71,.11],[.17,.59,.096],[.21,.43,.106],[.22,.32,.085],
  [-.53,1.15,.093],[-.67,1.09,.115],[-.71,.98,.102],[-.73,.85,.11],[-.66,.73,.09],
  [-.57,.54,.1],[-.48,.43,.113],[-.345,1.06,.088],[-.215,1.00,.106],
];

const walkingParkTrees = parkTrees.map(([x,z,h],i) => {
  if (i === 2) return [-.203,.128,h];
  if (i === 3) return [-.10,.253,h];
  if (i === 6) return [.078,-.18,h];
  if (i === 7) return [.164,-.083,h];
  if (i === 15) return [-.212,.383,h];
  if (i === 16) return [-.31,.466,h];
  if (i === 31) return [-.50,.639,h];
  return [x,z,h];
});

function WinterParkTrees({ streetLevel }) {
  const trees = streetLevel ? walkingParkTrees : parkTrees;
  const fallback = <ParkSpruceFallback trees={trees} streetLevel={streetLevel}/>;
  return <group userData={{ parkTrees:trees }}>
    {streetLevel ? <EvergreenStand trees={trees} ground={.016} heightScale={1.18} fallback={fallback}/> : fallback}
  </group>;
}

function ParkSpruceFallback({ trees, streetLevel }) {
  const canopy=useMemo(evergreenCanopy,[]);
  useEffect(()=>()=>canopy.dispose(),[canopy]);
  const placements = useMemo(()=>trees.flatMap(([x,z,h],i)=>[0,1,2].map(layer=>{
    const scale = h*(.67-layer*.17);
    return {position:[x,.036+h*(.31+layer*.258),z],scale:[scale*.47,scale,scale*.47],turn:noise(i+layer)*Math.PI};
  })),[trees]);
  const populate = mesh => {
    if(!mesh)return;
    const marker=new THREE.Object3D();
    placements.forEach(({position,scale,turn},index)=>{
      marker.position.set(...position);
      marker.scale.set(...scale);
      marker.rotation.y=turn;
      marker.updateMatrix();
      mesh.setMatrixAt(index,marker.matrix);
    });
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
  };
  return (
    <>
      <instancedMesh ref={populate} args={[canopy,undefined,placements.length]} castShadow receiveShadow>
        <meshStandardMaterial color="#46685c" roughness={.94} onBeforeCompile={foliageGrain}/>
      </instancedMesh>
      {streetLevel && trees.map(([x,z,h],i)=><mesh key={i} position={[x,.019+h*.21,z]} castShadow>
        <cylinderGeometry args={[h*.021,h*.039,h*.43,7]}/>
        <meshStandardMaterial color="#715748" roughness={.87} {...finishMaterial('bark')}/>
      </mesh>)}
    </>
  );
}

const christmasBoughs = [
  [.064,.231,.113], [.146,.223,.095], [.229,.203,.076],
  [.306,.190,.060], [.380,.155,.044], [.445,.127,.032],
];
const boughProfile = [[0,0],[.69,0],[1,.055],[.89,.13],[.62,.40],[.32,.67],[.12,.88],[0,1]];
const snowProfile = [[.74,.28],[.64,.40],[.34,.67],[.14,.88],[0,1.015]];
const ornamentColors = ['#a84258','#d8b072','#e2a0a9','#f5e2ba'];

const christmasBulbs = christmasBoughs.flatMap(([base,height,radius],tier)=>{
  const count=12-tier;
  return Array.from({length:count},(_,i)=>{
    const angle = tier*.71+i/count*Math.PI*2;
    const y = base+height*(.097+.027*Math.sin(3*angle));
    return {position:ringPoint(radius*.993,y,angle), size:.0042, color:i%3===0?'#ffcf83':'#fff0ce'};
  });
});
const christmasOrnaments = christmasBoughs.slice(0,-1).flatMap(([base,height,radius],tier)=>
  Array.from({length:5},(_,i)=>{
    const angle = tier*.83+i*Math.PI*2/5+.24;
    return {
      position:ringPoint(radius*(.93+noise(i+tier)*.044),base+height*.058,angle),
      size:.0066+noise(i+4*tier)*.002,
      color:ornamentColors[(i+tier)%ornamentColors.length],
    };
  })
);

function setChristmasDecorations(mesh, placements) {
  if(!mesh)return;
  const marker=new THREE.Object3D();
  const tint=new THREE.Color();
  placements.forEach(({position,size,color},i)=>{
    marker.position.set(...position);
    marker.scale.setScalar(size);
    marker.updateMatrix();
    mesh.setMatrixAt(i,marker.matrix);
    mesh.setColorAt(i,tint.set(color));
  });
  mesh.instanceMatrix.needsUpdate=true;
  mesh.instanceColor.needsUpdate=true;
  mesh.computeBoundingSphere();
}

function ParkChristmasTreeFallback() {
  const foliage=useMemo(()=>boughProfile.map(([radius,y])=>new THREE.Vector2(radius,y)),[]);
  const snow=useMemo(()=>snowProfile.map(([radius,y])=>new THREE.Vector2(radius,y)),[]);
  const star=useMemo(()=>new THREE.Shape(Array.from({length:10},(_,i)=>{
    const angle=Math.PI/2+i*Math.PI/5;
    const radius=i%2?.016:.037;
    return new THREE.Vector2(Math.cos(angle)*radius,Math.sin(angle)*radius);
  })),[]);

  return (
    <group>
      <mesh position={[0,.005,0]} receiveShadow>
        <cylinderGeometry args={[.065,.072,.009,28]}/>
        <meshStandardMaterial color="#f0dfca" roughness={.9}/>
      </mesh>
      <mesh position={[0,.050,0]} castShadow>
        <cylinderGeometry args={[.012,.018,.09,9]}/>
        <meshStandardMaterial color="#725143" roughness={.94}/>
      </mesh>
      {christmasBoughs.map(([base,height,radius],i)=>(
        <group key={base} position={[0,base,0]} rotation={[0,i*.31,0]} scale={[radius,height,radius]}>
          <mesh castShadow receiveShadow>
            <latheGeometry args={[foliage,19]}/>
            <meshStandardMaterial color={i%2?'#356453':'#2c5448'} roughness={.93} onBeforeCompile={foliageGrain}/>
          </mesh>
          <mesh receiveShadow>
            <latheGeometry args={[snow,19]}/>
            <meshStandardMaterial color="#e3ece9" roughness={.94}/>
          </mesh>
        </group>
      ))}
      <instancedMesh name="Warm fairy lights" ref={mesh=>setChristmasDecorations(mesh,christmasBulbs)}
        args={[undefined,undefined,christmasBulbs.length]}>
        <sphereGeometry args={[1,8,6]}/>
        <meshStandardMaterial color="#fff3d7" roughness={.38} emissive="#ffc879"
          emissiveIntensity={0} userData={{nightLight:2.5}}/>
      </instancedMesh>
      <instancedMesh name="Glass baubles" ref={mesh=>setChristmasDecorations(mesh,christmasOrnaments)}
        args={[undefined,undefined,christmasOrnaments.length]}>
        <sphereGeometry args={[1,10,8]}/>
        <meshStandardMaterial metalness={.46} roughness={.25}/>
      </instancedMesh>
      <group name="Gold star topper" position={[0,.597,0]}>
        {[0,Math.PI/2].map(turn=>(
          <mesh key={turn} rotation={[0,turn,0]}>
            <extrudeGeometry args={[star,{depth:.004,bevelSize:.0018,bevelThickness:.0018,bevelSegments:1}]}/>
            <meshStandardMaterial color="#ffdc94" metalness={.48} roughness={.3} emissive="#ffbf65"
              emissiveIntensity={0} userData={{nightLight:1.64}}/>
          </mesh>
        ))}
      </group>
    </group>
  );
}

const christmasTreeModel=`${import.meta.env.BASE_URL}models/atlanta/christmas-spruce.glb`;

function ChristmasSpruce({ daylight }) {
  const { scene }=useGLTF(christmasTreeModel);
  const gl=useThree(state=>state.gl);
  const tree=useMemo(()=>{
    const model=scene.clone(true);
    const lights=[];
    model.traverse(part=>{
      if (!part.isMesh) return;
      part.castShadow=part.material.emissive?.getHex()===0;
      part.receiveShadow=true;
      if (part.material.emissive?.getHex()) {
        part.material=part.material.clone();
        lights.push([part.material,part.material.emissiveIntensity]);
      }
    });
    return {model,lights};
  },[scene]);

  useLayoutEffect(()=>{
    for (const [material,intensity] of tree.lights) material.emissiveIntensity=intensity*(.34+.66*(1-daylight));
    gl.shadowMap.needsUpdate=true;
  },[tree,daylight,gl]);
  useEffect(()=>()=>tree.lights.forEach(([material])=>material.dispose()),[tree]);

  return <primitive object={tree.model}/>;
}

function ParkChristmasTree({ daylight }) {
  const fallback=<ParkChristmasTreeFallback/>;
  return <group name="Piedmont Park Christmas tree" position={[-.43,.024,.69]}>
    <SceneFallback fallback={fallback}>
      <Suspense fallback={fallback}><ChristmasSpruce daylight={daylight}/></Suspense>
    </SceneFallback>
    <pointLight position={[0,.23,0]} color="#ffbc68" intensity={(1-daylight)*.024} distance={.34} decay={2}/>
  </group>;
}

const gazeboPosts = [[-.034,.034],[.034,.034],[.048,0],[.033,-.035],[-.033,-.035],[-.048,0]];

function WalkableGazebo() {
  const rise=.007;
  const length=.058;
  return <group name="Clara Meer gazebo" position={[-.26,.013,.82]} rotation-y={-Math.PI/2+.17}>
    <mesh position={[0,.006,0]} receiveShadow userData={{walkSurface:true}}>
      <cylinderGeometry args={[.058,.060,.012,8]}/>
      <meshStandardMaterial color="#d3c8ad" roughness={.84} {...finishMaterial('stone')}/>
    </mesh>
    <mesh name="Gazebo entrance ramp" position={[0,.00725,.077]} rotation-x={Math.atan2(rise,length)}
      receiveShadow userData={{walkSurface:true}}>
      <boxGeometry args={[.053,.0025,Math.hypot(length,rise)]}/>
      <meshStandardMaterial color="#d3c8ad" roughness={.84} {...finishMaterial('stone')}/>
    </mesh>
    {gazeboPosts.map(([x,z],index)=>
      <Block key={index} size={[.006,.090,.006]} at={[x,.057,z]} color="#cab590" finish="wood"/>)}
    {gazeboPosts.map(([x,z],index)=>{
      if (!index) return null;
      const [nx,nz]=gazeboPosts[(index+1)%gazeboPosts.length];
      return <group key={index} position={[(x+nx)/2,0,(z+nz)/2]} rotation-y={-Math.atan2(nz-z,nx-x)}>
        <Block size={[Math.hypot(nx-x,nz-z),.0045,.004]} at={[0,.028,0]} color="#a89478" finish="wood"/>
        <Block size={[Math.hypot(nx-x,nz-z),.0055,.004]} at={[0,.045,0]} color="#ad9c85" finish="wood"/>
      </group>;
    })}
    <mesh position={[0,.122,0]} castShadow>
      <coneGeometry args={[.064,.050,8]}/>
      <meshStandardMaterial color="#65756a" roughness={.75} {...finishMaterial('metal')}/>
    </mesh>
    <mesh position={[0,.149,0]}>
      <sphereGeometry args={[.0035,10,7]}/>
      <meshStandardMaterial color="#7e6b48" metalness={.46}/>
    </mesh>
  </group>;
}

function PiedmontPark({ streetLevel, explorer, daylight }) {
  const lake=useMemo(()=>groundShape(shoreline),[]);
  const parkGround=useMemo(()=>groundShape(parkOutline),[]);
  return (
    <group name="Piedmont Park" position={fitSite(33.78649,-84.37382,1.93)} rotation={[0,-.61,0]} scale={1.26}>
      <mesh name="Piedmont Park grounds" userData={{walkSurface:streetLevel}} position={[0,.012,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
        <shapeGeometry args={[parkGround]}/><meshStandardMaterial color={streetLevel ? "#afbdb0" : "#c6d5ce"} roughness={.89} {...finishMaterial(streetLevel && "park")}/>
      </mesh>
      <Oval walkSurface={streetLevel} at={[-.085,.014,.24]} radii={[.324,.585]} color="#a5b69c" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[.015,.019,.48]} radii={[.202,.29]} color="#d1c7ad" finish={streetLevel && "stone"}/>
      <Oval walkSurface={streetLevel} at={[.015,.021,.48]} radii={[.186,.275]} color="#b9c8a4" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[-.47,.016,.825]} radii={[.263,.355]} color="#d1c7ad" finish={streetLevel && "stone"}/>
      <Oval walkSurface={streetLevel} at={[-.47,.018,.825]} radii={[.244,.337]} color="#acbf9e" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[-.09,.016,-.039]} radii={[.312,.214]} color="#a0ac91" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[.098,.018,.022]} radii={[.242,.203]} color="#bbc8a4" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[.239,.020,-.051]} radii={[.129,.091]} color="#ded5bb" finish={streetLevel && "park"}/>
      <Oval walkSurface={streetLevel} at={[.239,.022,-.051]} radii={[.113,.076]} color="#a3ad92" finish={streetLevel && "park"}/>
      <mesh position={[0,.023,0]} rotation={[-Math.PI/2,0,0]} scale={[1.105,1.102,1]} receiveShadow userData={{walkSurface:streetLevel}}>
        <shapeGeometry args={[lake]}/><meshStandardMaterial color="#c9bda7" roughness={.86} {...finishMaterial(streetLevel && "stone")}/>
      </mesh>
      <mesh name="Lake Clara Meer" position={[0,.026,0]} rotation={[-Math.PI/2,0,0]}>
        <shapeGeometry args={[lake]}/>
        <meshPhysicalMaterial color="#6b9aaf" roughness={.2} metalness={.37} clearcoat={.72}
          clearcoatRoughness={.18} envMapIntensity={.76} {...finishMaterial(streetLevel && "metal")}/>
      </mesh>
      {streetLevel && <>
        <LakeGeese explorer={explorer}/>
        <AtlantaBench position={[-.295,.025,.278]} rotation={-.69} scale={.035} obstacle/>
        <AtlantaBench position={[.112,.027,.364]} rotation={.98} scale={.035} obstacle/>
      </>}
      <ParkBridge/>
      <WinterParkTrees streetLevel={streetLevel}/>
      <ParkChristmasTree daylight={daylight}/>
      {streetLevel ? <WalkableGazebo/> : <group position={[-.14,.024,.415]} name="Clara Meer gazebo">
        <mesh position={[0,.009,0]}><cylinderGeometry args={[.037,.043,.018,8]}/><meshStandardMaterial color="#d3c8ad"/></mesh>
        {Array.from({length:6},(_,i)=>(
          <Block key={i} at={[.03*Math.cos(i*Math.PI/3),.036,.03*Math.sin(i*Math.PI/3)]} size={[.004,.054,.005]} color="#ae9a7a"/>
        ))}
        <mesh position={[0,.077,0]} castShadow>
          <coneGeometry args={[.046,.047,8]}/><meshStandardMaterial color="#65756a" roughness={.75}/>
        </mesh>
      </group>}
    </group>
  );
}

export default function AtlantaLandmarks({ streetLevel, explorer, daylight }) {
  return (
    <>
      <MercedesBenzStadium streetLevel={streetLevel}/>
      <PiedmontPark streetLevel={streetLevel} explorer={explorer} daylight={daylight}/>
    </>
  );
}
