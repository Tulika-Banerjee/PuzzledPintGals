import React, { useEffect, useMemo } from 'react';
import { CanvasTexture, DoubleSide, Matrix4, SRGBColorSpace, Shape } from 'three';
import { Block, noise } from './AtlantaSkyline';

const brick = '#a4573d';
const deepBrick = '#8b4b36';
const stone = '#c2b29a';
const steel = '#546266';
const floors = [.051,.084,.117,.150,.183,.216,.249];

function makeTexture(width,height,paint) {
  const canvas = document.createElement('canvas');
  canvas.width=width;
  canvas.height=height;
  paint(canvas.getContext('2d'),width,height);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace=SRGBColorSpace;
  texture.anisotropy=4;
  return texture;
}

function windowTexture(lit) {
  return makeTexture(192,96,(ctx,w,h)=>{
    ctx.fillStyle='#45403d';
    ctx.fillRect(0,0,w,h);
    for (let row=0;row<3;row++) for (let col=0;col<8;col++) {
      const n=noise(col+row*17);
      ctx.fillStyle=lit && col>=3 && col<=6 ? `hsl(${33+3*n} 45% ${57+8*n+row*3}%)`
        : `hsl(${204+5*n} 24% ${28+5*n+row*4}%)`;
      ctx.fillRect(6+col*23,6+row*29,21,26);
    }
    ctx.strokeStyle='#75736c';
    ctx.lineWidth=3;
    ctx.strokeRect(2,2,w-4,h-4);
  });
}

function WindowBank({ bays, levels=floors, width=.034, height=.023, maps }) {
  const entries=bays.flatMap((x,col)=>levels.map((y,row)=>({x,y,lit:(col*3+row*5)%8<2})));
  const glazing=[entries.filter(({lit})=>!lit),entries.filter(({lit})=>lit)];
  function place(mesh, points, yOffset=0, z=.002) {
    if (!mesh) return;
    const transform=new Matrix4();
    points.forEach(({x,y},index)=>mesh.setMatrixAt(index,transform.makeTranslation(x,y+yOffset,z)));
    mesh.instanceMatrix.needsUpdate=true;
    mesh.computeBoundingSphere();
  }
  return <>
    <instancedMesh args={[undefined,undefined,entries.length]} ref={mesh=>place(mesh,entries,-height/2-.0014,.001)}>
      <boxGeometry args={[width+.003,.0028,.003]}/><meshStandardMaterial color={stone}/>
    </instancedMesh>
    {glazing.map((points,i)=>points.length>0 && <instancedMesh key={i} args={[undefined,undefined,points.length]}
      ref={mesh=>place(mesh,points)}>
      <planeGeometry args={[width,height]}/>
      <meshStandardMaterial map={maps[i]} emissiveMap={i ? maps[i] : null} emissive={i ? '#f7a561' : '#000'}
        emissiveIntensity={0} userData={{nightLight:i ? .53 : 0}} roughness={.38} metalness={.13}/>
    </instancedMesh>)}
  </>;
}

function Beam({ from, to, thickness=.0016 }) {
  const dx=to[0]-from[0],dy=to[1]-from[1];
  return <group position={[(from[0]+to[0])/2,(from[1]+to[1])/2,0]} rotation-z={Math.atan2(dy,dx)}>
    <Block at={[0,0,0]} size={[Math.hypot(dx,dy),thickness,.0025]} color={steel} metalness={.64}/>
  </group>;
}

function Tower({ maps, blade }) {
  const arch=useMemo(()=>{
    const shape=new Shape();
    shape.moveTo(-.007,-.013);
    shape.lineTo(.007,-.013);
    shape.lineTo(.007,.004);
    shape.absarc(0,.004,.007,0,Math.PI,false);
    shape.lineTo(-.007,-.013);
    return shape;
  },[]);
  return <group name="Ponce City Market tower" position={[.104,0,-.087]}>
    <Block at={[0,.168,0]} size={[.067,.336,.114]} color={brick} finish="warehouseBrick"/>
    <Block at={[0,.361,0]} size={[.066,.044,.076]} color={deepBrick} finish="warehouseBrick"/>
    {[.335,.383].map(y=><Block key={y} at={[0,y,0]} size={[.075,.005,.087]} color={stone} finish="stone"/>)}
    <mesh position={[0,.394,0]} rotation-y={Math.PI/4} castShadow>
      <cylinderGeometry args={[.027,.061,.018,4]}/>
      <meshStandardMaterial color="#91a6a3" roughness={.51} metalness={.19}/>
    </mesh>
    <Block at={[0,.405,0]} size={[.039,.004,.039]} color="#dbe2da" snow/>
    <Block at={[0,.427,0]} size={[.0016,.043,.0016]} color="#b6b9aa" metalness={.45}/>
    <mesh position={[.011,.441,0]}>
      <planeGeometry args={[.022,.010]}/>
      <meshBasicMaterial map={blade.flag} transparent toneMapped={false} side={DoubleSide}/>
    </mesh>
    {[0,Math.PI,Math.PI/2,-Math.PI/2].map((angle,i)=><group key={angle} rotation-y={angle}>
      <group position-z={i<2 ? .0575 : .034}>
        <WindowBank bays={[-.016,.016]} levels={[.137,.174,.211,.248,.285,.314]} width={.012} height={.018} maps={maps}/>
      </group>
      <group position-z={i<2 ? .0395 : .034}>
        {[-.016,.016].map(x=><group key={x} position={[x,.358,0]}>
          <mesh scale={[1.22,1.14,1]}><shapeGeometry args={[arch]}/><meshStandardMaterial color={stone}/></mesh>
          <mesh position-z={.001}><shapeGeometry args={[arch]}/><meshStandardMaterial color="#37434b" roughness={.64}/></mesh>
          <Block at={[0,-.001,.002]} size={[.001,.021,.001]} color={steel}/>
        </group>)}
      </group>
    </group>)}
    <group name="BeltLine PONCE blade sign" position={[0,.226,-.071]} rotation-y={Math.PI/2}>
      <Block at={[0,0,0]} size={[.026,.106,.003]} color="#7a3d2b" finish="metal"/>
      {[0,Math.PI].map(turn=><mesh key={turn} rotation-y={turn} position-z={turn ? -.0017 : .0017}>
        <planeGeometry args={[.026,.106]}/><meshBasicMaterial map={blade.sign} toneMapped={false}/>
      </mesh>)}
    </group>
  </group>;
}

export default function PonceCityMarket() {
  const maps=useMemo(()=>{
    const roof=makeTexture(1024,192,(ctx,w,h)=>{
      ctx.translate(w/2,h/2);
      ctx.scale(.77,1);
      ctx.font='900 135px Arial, sans-serif';
      ctx.textAlign='center';
      ctx.textBaseline='middle';
      ctx.lineJoin='round';
      ctx.lineWidth=7;
      ctx.strokeStyle='#743929';
      ctx.strokeText('PONCE CITY MARKET',0,1,1260);
      const paint=ctx.createLinearGradient(0,-60,0,50);
      paint.addColorStop(0,'#e68b71');
      paint.addColorStop(1,'#cf5846');
      ctx.fillStyle=paint;
      ctx.fillText('PONCE CITY MARKET',0,1,1260);
    });
    const sign=makeTexture(96,392,(ctx,w,h)=>{
      ctx.fillStyle='#ba5e3f';
      ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#f0bc8a';
      ctx.lineWidth=4;
      ctx.strokeRect(7,7,w-14,h-14);
      ctx.fillStyle='#fff1c6';
      ctx.textAlign='center';
      ctx.font='bold 55px Arial';
      for (const [i,letter] of [...'PONCE'].entries()) ctx.fillText(letter,w/2,65+i*60);
      ctx.beginPath();
      ctx.arc(w/2,352,24,0,Math.PI*2);
      ctx.fill();
      ctx.strokeStyle='#45342a';
      ctx.lineWidth=4;
      ctx.beginPath();
      ctx.moveTo(w/2,337);
      ctx.lineTo(w/2,352);
      ctx.lineTo(w/2+12,352);
      ctx.stroke();
    });
    const flag=makeTexture(76,40,(ctx,w,h)=>{
      for(let i=0;i<13;i++) {
        ctx.fillStyle=i%2 ? '#efe9dd' : '#b05448';
        ctx.fillRect(0,i*h/13,w,h/13+.2);
      }
      ctx.fillStyle='#50607d';
      ctx.fillRect(0,0,w*.4,h*7/13);
    });
    return {roof,sign,flag,windows:[windowTexture(false),windowTexture(true)]};
  },[]);
  useEffect(()=>()=>[maps.roof,maps.sign,maps.flag,...maps.windows].forEach(map=>map.dispose()),[maps]);

  const courtyardBays=[-.103,-.059,-.015,.029,.073];
  const backBays=Array.from({length:10},(_,i)=>-.172+i*.038).filter(x=>Math.abs(x-.104)>.039);
  const rails=[-.111,-.076,-.041,-.006,.029,.064];
  return <>
    <object3D name="Walking entrance view" position={[.02,.10,.046]}/>
    <Block walkSurface at={[0,.004,-.006]} size={[.394,.009,.264]} color="#b3a597" finish="stone"/>
    <Block at={[0,.136,-.080]} size={[.381,.258,.110]} color={brick} finish="warehouseBrick"/>
    <Block at={[0,.264,-.080]} size={[.386,.007,.118]} color={deepBrick} finish="warehouseBrick"/>
    <Block at={[0,.268,-.080]} size={[.382,.003,.107]} color="#cbd1cc" snow/>
    <group position={[0,0,-.024]}>
      <WindowBank bays={courtyardBays} maps={maps.windows}/>
      {[-.128,-.081,-.037,.007,.051,.095].map(x=><React.Fragment key={x}>
        <Block at={[x,.145,.0005]} size={[.006,.238,.005]} color={deepBrick} finish="warehouseBrick"/>
        <Block at={[x,.258,.003]} size={[.007,.003,.005]} color={stone}/>
      </React.Fragment>)}
    </group>
    <group position={[0,0,-.1355]} rotation-y={Math.PI}>
      <WindowBank bays={backBays.map(x=>-x)} width={.030} maps={maps.windows}/>
    </group>
    {[-1,1].map(side=><group key={side} position={[side*.154,0,.030]}>
      <Block at={[0,.149,0]} size={[.074,.288,.181]} color={side>0 ? deepBrick : brick} finish="warehouseBrick"/>
      <Block at={[0,.294,-.011]} size={[.078,.008,.162]} color={brick} finish="warehouseBrick"/>
      <Block at={[0,.298,-.009]} size={[.073,.004,.158]} color="#d0d4ce" snow/>
      <Block at={[0,.304,.073]} size={[.076,.024,.035]} color={deepBrick} finish="warehouseBrick"/>
      <group position-z={.091}><WindowBank bays={[-.018,.018]} width={.028} maps={maps.windows}/></group>
      {[-1,1].map(face=><group key={face} position-x={face*.0375} rotation-y={face*Math.PI/2}>
        <WindowBank bays={[-.063,-.020,.023,.066]} width={.032} maps={maps.windows}/>
      </group>)}
    </group>)}
    <Tower maps={maps.windows} blade={maps}/>
    <group name="North Avenue rooftop letters" position={[0,0,-.034]}>
      {rails.map((x,i)=><React.Fragment key={x}>
        <Beam from={[x,.270]} to={[x,.334]}/>
        {i>0 && <>
          <Beam from={[rails[i-1],.274]} to={[x,.311]}/>
          <Beam from={[rails[i-1],.311]} to={[x,.274]}/>
        </>}
      </React.Fragment>)}
      {[.276,.295,.328].map(y=><Beam key={y} from={[-.116,y]} to={[.074,y]}/>)}
      <mesh position={[-.022,.322,.003]} name="PONCE CITY MARKET sign">
        <planeGeometry args={[.200,.050]}/><meshBasicMaterial map={maps.roof} transparent alphaTest={.13} toneMapped={false}/>
      </mesh>
    </group>
    <group name="Central Food Hall canopy" position={[.01,0,.011]}>
      {[-.078,-.039,0,.039,.078].map(x=><group key={x}>
        <Block at={[x,.054,.022]} size={[.003,.093,.003]} color={steel} finish="metal"/>
        <Block at={[x,.099,.012]} size={[.005,.0028,.055]} color={steel} finish="metal"/>
      </group>)}
      <Block at={[0,.102,.010]} size={[.170,.004,.056]} color="#64625a" finish="metal"/>
      <Block at={[0,.050,-.022]} size={[.157,.084,.004]} color="#414a4a"/>
      {[-.065,-.043,-.021,0,.021,.043,.065].map(x=><group key={x} position={[x,.049,-.019]}>
        <Block at={[0,0,0]} size={[.018,.076,.002]} color={Math.abs(x)<.025 ? '#9b8f73' : '#526b71'}
          glow={Math.abs(x)<.025 ? .38 : .14} roughness={.29} metalness={.22}/>
        <Block at={[0,.009,.002]} size={[.018,.0017,.002]} color={steel}/>
      </group>)}
      <Block at={[0,.098,.038]} size={[.175,.004,.004]} color="#a1988a"/>
      <Block walkSurface at={[0,.009,-.006]} size={[.162,.006,.027]} color={stone} finish="stone"/>
    </group>
    {[-1,1].map(side=><React.Fragment key={side}>
      <Block walkSurface at={[side*.077,.009,.084]} size={[.062,.003,.060]} color="#7c8a68" finish="park"/>
      {[.061,.109].map(z=><mesh key={z} position={[side*.123,.013,z]}>
        <cylinderGeometry args={[.007,.005,.013,12]}/>
        <meshStandardMaterial color="#a95843" roughness={.68}/>
      </mesh>)}
    </React.Fragment>)}
  </>;
}
