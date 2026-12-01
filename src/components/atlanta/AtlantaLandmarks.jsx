import React, { useMemo } from 'react';
import * as THREE from 'three';
import { Block, mapAtlanta, noise, STREET } from './AtlantaSkyline';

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

function MercedesBenzStadium() {
  const meshes = useMemo(buildStadium, []);
  const [x, y, z] = fitSite(33.75542,-84.40085,1.97);
  const position = [x+.32,y,z-.10];
  const glassFacadeYaw = 3*Math.PI/8;
  const outwardYaw = Math.atan2(position[0],position[2]) - glassFacadeYaw;
  return (
    <group name="Mercedes-Benz Stadium" position={position} rotation={[0,outwardYaw,0]} scale={1.78}>
      <mesh position={[0,.009,0]} receiveShadow>
        <cylinderGeometry args={[.324,.33,.018,12]}/>
        <meshStandardMaterial color="#c5d5d9" roughness={.84}/>
      </mesh>
      <mesh geometry={meshes.metal} castShadow>
        <meshStandardMaterial color="#778c96" metalness={.52} roughness={.34} side={THREE.DoubleSide}/>
      </mesh>
      <mesh geometry={meshes.glass} castShadow>
        <meshStandardMaterial color="#7695a9" metalness={.63} roughness={.21} side={THREE.DoubleSide}
          emissive="#e4a659" emissiveIntensity={0} userData={{nightLight:.48}}/>
      </mesh>
      <mesh geometry={meshes.roof} name="Eight-panel stadium roof" castShadow receiveShadow>
        <meshStandardMaterial color="#d8e2e2" metalness={.32} roughness={.44} side={THREE.DoubleSide}/>
      </mesh>
      <lineSegments geometry={meshes.seams} renderOrder={1}>
        <lineBasicMaterial color="#617884" transparent opacity={.72}/>
      </lineSegments>
      <StadiumEmblem mount={meshes.emblem}/>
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

function Oval({at,radii,color,roughness=.89}) {
  return (
    <mesh position={at} rotation={[-Math.PI/2,0,0]} scale={[radii[0],radii[1],1]} receiveShadow>
      <circleGeometry args={[1,48]}/><meshStandardMaterial color={color} roughness={roughness}/>
    </mesh>
  );
}

function ParkBridge() {
  const curves=useMemo(()=>[-.026,-.018,.018,.026].map((side,index)=>{
    const top=index===0||index===3;
    const path=new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.076,top?.056:.041,side),
      new THREE.Vector3(-.035,top?.081:.066,side),
      new THREE.Vector3(.02,top?.088:.073,side),
      new THREE.Vector3(.067,top?.067:.052,side),
    ]);
    return new THREE.TubeGeometry(path,14,top?.0028:.004,5);
  }),[]);
  return (
    <group position={[.113,.006,.065]} rotation={[0,.64,0]} name="Clara Meer footbridge">
      <Block size={[.159,.011,.046]} at={[-.006,.047,0]} color="#9b7860"/>
      {curves.map((geometry,i)=>(
        <mesh key={i} geometry={geometry}>
          <meshStandardMaterial color={i===0||i===3?'#715646':'#967252'} roughness={.9}/>
        </mesh>
      ))}
      {[-.057,-.017,.03,.058].flatMap((x,i)=>[-.024,.024].map(z=>(
        <Block key={`${x},${z}`} size={[.004,.035+(i===1||i===2?.012:0),.004]} at={[x,.061,z]} color="#795842"/>
      )))}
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

function WinterParkTrees() {
  const placements = useMemo(()=>parkTrees.flatMap(([x,z,h],i)=>[0,1,2].map(layer=>{
    const scale = h*(.67-layer*.17);
    return {position:[x,.036+h*(.31+layer*.258),z],scale:[scale*.47,scale,scale*.47],turn:noise(i+layer)*Math.PI};
  })),[]);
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
    <instancedMesh ref={populate} args={[undefined,undefined,placements.length]} castShadow receiveShadow>
      <coneGeometry args={[1,1,8]}/><meshStandardMaterial color="#46685c" roughness={.94}/>
    </instancedMesh>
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

function ParkChristmasTree() {
  const foliage=useMemo(()=>boughProfile.map(([radius,y])=>new THREE.Vector2(radius,y)),[]);
  const snow=useMemo(()=>snowProfile.map(([radius,y])=>new THREE.Vector2(radius,y)),[]);
  const star=useMemo(()=>new THREE.Shape(Array.from({length:10},(_,i)=>{
    const angle=Math.PI/2+i*Math.PI/5;
    const radius=i%2?.016:.037;
    return new THREE.Vector2(Math.cos(angle)*radius,Math.sin(angle)*radius);
  })),[]);

  return (
    <group name="Piedmont Park Christmas tree" position={[-.43,.024,.69]}>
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
            <meshStandardMaterial color={i%2?'#356453':'#2c5448'} roughness={.93}/>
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

function PiedmontPark() {
  const lake=useMemo(()=>groundShape(shoreline),[]);
  const parkGround=useMemo(()=>groundShape(parkOutline),[]);
  return (
    <group name="Piedmont Park" position={fitSite(33.78649,-84.37382,1.93)} rotation={[0,-.61,0]} scale={1.26}>
      <mesh name="Piedmont Park grounds" position={[0,.012,0]} rotation={[-Math.PI/2,0,0]} receiveShadow>
        <shapeGeometry args={[parkGround]}/><meshStandardMaterial color="#c6d5ce" roughness={.89}/>
      </mesh>
      <Oval at={[-.085,.014,.24]} radii={[.324,.585]} color="#a5b69c"/>
      <Oval at={[.015,.019,.48]} radii={[.202,.29]} color="#d1c7ad"/>
      <Oval at={[.015,.021,.48]} radii={[.186,.275]} color="#b9c8a4"/>
      <Oval at={[-.47,.016,.825]} radii={[.263,.355]} color="#d1c7ad"/>
      <Oval at={[-.47,.018,.825]} radii={[.244,.337]} color="#acbf9e"/>
      <Oval at={[-.09,.016,-.039]} radii={[.312,.214]} color="#a0ac91"/>
      <Oval at={[.098,.018,.022]} radii={[.242,.203]} color="#bbc8a4"/>
      <Oval at={[.239,.020,-.051]} radii={[.129,.091]} color="#ded5bb"/>
      <Oval at={[.239,.022,-.051]} radii={[.113,.076]} color="#a3ad92"/>
      <mesh position={[0,.023,0]} rotation={[-Math.PI/2,0,0]} scale={[1.105,1.102,1]} receiveShadow>
        <shapeGeometry args={[lake]}/><meshStandardMaterial color="#c9bda7" roughness={.86}/>
      </mesh>
      <mesh name="Lake Clara Meer" position={[0,.026,0]} rotation={[-Math.PI/2,0,0]}>
        <shapeGeometry args={[lake]}/>
        <meshPhysicalMaterial color="#6b9aaf" roughness={.2} metalness={.37} clearcoat={.72}
          clearcoatRoughness={.18} envMapIntensity={.76}/>
      </mesh>
      <ParkBridge/>
      <WinterParkTrees/>
      <ParkChristmasTree/>
      <group position={[-.069,.029,.176]} name="Clara Meer gazebo">
        <mesh position={[0,.009,0]}><cylinderGeometry args={[.037,.043,.018,8]}/><meshStandardMaterial color="#d3c8ad"/></mesh>
        {Array.from({length:6},(_,i)=>(
          <Block key={i} at={[.03*Math.cos(i*Math.PI/3),.036,.03*Math.sin(i*Math.PI/3)]} size={[.004,.054,.005]} color="#ae9a7a"/>
        ))}
        <mesh position={[0,.07,0]} castShadow>
          <coneGeometry args={[.045,.035,8]}/><meshStandardMaterial color="#65756a" roughness={.75}/>
        </mesh>
      </group>
    </group>
  );
}

export default function AtlantaLandmarks() {
  return (
    <>
      <MercedesBenzStadium/>
      <PiedmontPark/>
    </>
  );
}
