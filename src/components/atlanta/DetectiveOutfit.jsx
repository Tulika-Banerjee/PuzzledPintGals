import React, { useEffect, useMemo } from 'react';
import { CanvasTexture, CatmullRomCurve3, DoubleSide, SRGBColorSpace, Vector2, Vector3 } from 'three';
import { legLength } from './walkingMotion';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const clasp = '#bd935a';
const skin = '#af775b';
const hair = '#17181d';

function Oval({ at, size, color, rotation, map, shine = .65 }) {
  return <mesh position={at} scale={size} rotation={rotation}>
    <sphereGeometry args={[1,24,16]}/>
    <meshStandardMaterial color={color} map={map} roughness={shine}/>
  </mesh>;
}

function Cord({ points, width, color, metalness = 0 }) {
  const curve = useMemo(() => new CatmullRomCurve3(points.map(point => new Vector3(...point))), [points]);
  return <mesh>
    <tubeGeometry args={[curve,20,width,6,false]}/>
    <meshStandardMaterial color={color} metalness={metalness} roughness={.63}/>
  </mesh>;
}

const backStrap = [[-.098,.727,.052],[-.061,.675,.105],[.014,.586,.113],[.096,.498,.105],[.153,.461,.063]];
const frontStrap = [[-.098,.727,.052],[-.078,.669,-.101],[.006,.585,-.111],[.100,.482,-.084],[.153,.461,.063]];
const frontSeam = [[.008,.662,-.101],[.014,.568,-.110],[.019,.432,-.117],[.017,.367,-.133]];
const bagEdge = [[-.053,.033,.041],[-.036,.001,.048],[.004,-.008,.049],[.038,.001,.048],[.052,.033,.04]];
const smile = [[-.020,.767,-.072],[-.011,.760,-.076],[0,.7585,-.078],[.011,.760,-.076],[.020,.767,-.072]];
const leftLid = [[-.042,.813,-.074],[-.034,.818,-.079],[-.026,.819,-.081],[-.017,.815,-.077]];
const rightLid = leftLid.map(([x,y,z])=>[-x,y,z]);
const coatProfile = [
  [.010,.344],[.115,.346],[.144,.361],[.146,.393],[.127,.466],[.109,.531],
  [.123,.593],[.131,.648],[.115,.684],[.084,.702],[.060,.706],[.009,.702],
].map(point => new Vector2(...point));

const coatShapes = {
  tailored: (radius,y) => [radius*(y<.52 ? .88 : 1), y],
  trench: (radius,y) => [radius*(y<.46 ? 1.16 : .95), y<.41 ? y-.049 : y],
  puffer: (radius,y) => [radius*(1.12+.09*Math.sin(y*105)),y],
  cape: (radius,y) => [radius*(y>.52 ? 1.24 : .89),y],
  trail: (radius,y) => [radius*.96,y<.47 ? y+( .47-y)*.43 : y],
};

function useTweed() {
  const texture = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 128;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#736249';
    ctx.fillRect(0,0,128,128);
    for (let column=0; column<128;column+=2) for (let row=0;row<128;row+=2) {
      const wave = (column % 32 < 16 ? column + row : row - column);
      const light = .07 + ((column*3+row*17)%21)/120;
      ctx.fillStyle = wave % 8 === 0 ? `rgba(231,216,183,${light})` : `rgba(44,33,28,${light})`;
      ctx.fillRect(column,row,2,2);
    }
    ctx.fillStyle = '#e0c8a034';
    for(let i=15;i<128;i+=32) {
      ctx.fillRect(i,0,1,128);
      ctx.fillRect(0,i,128,1);
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  },[]);
  useEffect(() => () => texture.dispose(),[texture]);
  return texture;
}

function Deerstalker({ tint }) {
  const tweed = useTweed();
  return <group name="Tweed deerstalker">
    <Oval at={[0,.884,.005]} size={[.100,.075,.101]} color={tint} map={tweed}/>
    <Oval at={[0,.851,-.087]} size={[.088,.013,.080]} rotation={[.14,0,0]} color={tint} map={tweed}/>
    <Oval at={[0,.849,.088]} size={[.078,.012,.070]} rotation={[-.14,0,0]} color={tint} map={tweed}/>
    {[-1,1].map(side => <Oval key={side} at={[side*.087,.844,.015]} size={[.018,.041,.062]}
      rotation={[.14,0,side*.2]} color={tint} map={tweed}/>)}
    <Oval at={[0,.958,0]} size={[.025,.008,.016]} color="#4c3d2c"/>
    <Oval at={[-.018,.950,.005]} size={[.018,.005,.010]} rotation={[0,-.15,-.25]} color="#54412f"/>
    <Oval at={[.018,.951,.003]} size={[.017,.005,.009]} rotation={[0,.18,.31]} color="#54412f"/>
  </group>;
}

function Hat({ appearance }) {
  const {style,hat,accent}=appearance;
  if(style==='deerstalker') return <Deerstalker tint={hat}/>;
  if(style==='baker') return <group name="Baker’s winter hat">
    <Oval at={[0,.851,.004]} size={[.088,.023,.084]} color={accent}/>
    {[-1,0,1].map(side=><Oval key={side} at={[side*.044,.902,.010]}
      size={[.052,.061,.075]} color={hat}/>)}
  </group>;
  if(style==='beret') return <group name="Plum beret">
    <Oval at={[.019,.875,.009]} size={[.113,.036,.099]} rotation={[0,.14,-.14]} color={hat}/>
    <Oval at={[.026,.913,.007]} size={[.012,.010,.013]} color={hat}/>
  </group>;
  return <group name={style==='trail' ? 'Trail beanie' : 'Pom-pom beanie'}>
    <Oval at={[0,.884,.007]} size={[.088,.070,.083]} color={hat}/>
    <Oval at={[0,.847,.004]} size={[.089,.017,.085]} color={accent}/>
    {style==='beanie' && <Oval at={[0,.955,.012]} size={[.028,.027,.028]} color={accent}/>}
    {style==='trail' && <Oval at={[0,.851,.073]} size={[.039,.011,.002]} color="#493c32"/>}
  </group>;
}

function Head({ appearance }) {
  return <group>
    <Oval at={[0,.717,0]} size={[.036,.049,.039]} color={skin}/>
    <Oval at={[0,.796,-.016]} size={[.066,.082,.066]} color={skin}/>
    <Oval at={[0,.791,-.074]} size={[.013,.024,.016]} color="#ba8164"/>
    <Cord points={smile} width={.0021} color="#723f3d"/>
    <Oval at={[0,.756,-.077]} size={[.010,.0027,.0025]} color="#ae6659"/>
    {[-1,1].map(side => <group key={side}>
      <Oval at={[side*.031,.779,-.065]} size={[.016,.012,.003]} rotation={[0,-side*.35,0]} color="#b67966"/>
      <Oval at={[side*.029,.813,-.074]} size={[.013,.0052,.0046]} color="#ead8c9"/>
      <Oval at={[side*.028,.814,-.078]} size={[.0049,.0052,.0023]} color="#493332"/>
      <Oval at={[side*.028-.001,.816,-.080]} size={[.0013,.0013,.001]} color="#f2e2d2"/>
      <Cord points={side<0 ? leftLid : rightLid} width={.0012} color="#493038"/>
      <Oval at={[side*.031,.827,-.072]} size={[.013,.0025,.003]} rotation={[0,0,side*.055]} color={hair}/>
    </group>)}
    <group name="Black hair" scale={[1,appearance.hair.startsWith('medium')?.91:1,1]}
      position-y={appearance.hair.startsWith('medium')?.075:0}>
      <Oval at={[0,.804,.033]} size={[.082,.089,.062]} color={hair} shine={.39}/>
      {[-1,1].map(side => <group key={side}>
        <Oval at={[side*.060,.756,.033]} size={[.032,appearance.hair==='curls' ? .060 : .095,.036]} rotation={[.11,0,side*-.12]} color={hair} shine={.44}/>
        {appearance.hair!=='curls' && <Oval at={[side*.037,.719,.059]} size={[.035,.078,.025]}
          rotation={[-.16,0,side*.19]} color="#202127" shine={.47}/>}
        <Oval at={[side*.065,.797,-.019]} size={[.014,.054,.031]} rotation={[.15,0,side*.09]} color="#1d1c21" shine={.37}/>
        {appearance.hair==='medium-waves' && [0,1,2].map(i=><Oval key={i} at={[side*(.059+i*.005),.749-i*.026,.038+i*.012]}
          size={[.025,.027,.025]} rotation={[.26,0,side*.35]} color="#232127" shine={.44}/>)}
        {appearance.hair==='medium-layered' && <Oval at={[side*.062,.704,.076]} size={[.029,.049,.030]}
          rotation={[.20,0,side*.25]} color="#29242a"/>}
      </group>)}
    </group>
    {appearance.hair==='curls' && <group name="Savani’s curls">
      {[.807,.770,.733,.699].flatMap((y,row)=>[-.066,-.033,0,.033,.066].map((x,column)=><Oval key={row+','+column}
        at={[x+(row%2 ? .006 : -.004),y,.077+.012*Math.cos(column)+.007*row]}
        size={[.025,.028,.024]} rotation={[.25,0,(column-2)*.17]} color={column%2 ? '#2b252b' : '#19191d'}/>))}
    </group>}
    {appearance.hair==='shoulder-long' && <group name="Shoulder-length hair">
      <Oval at={[0,.690,.075]} size={[.081,.089,.041]} rotation={[.21,0,.06]} color={hair} shine={.45}/>
      <Oval at={[.046,.643,.090]} size={[.032,.050,.026]} rotation={[.19,0,-.22]} color="#26232a"/>
    </group>}
    {appearance.hair==='medium-braid' && [0,1,2,3,4].map(i=><Oval key={i} at={[.049+.005*i,.774-.025*i,.080]}
      size={[.023-.002*i,.020,.024]} color="#27212a" rotation={[.22,0,-.26]}/>)}
    {appearance.glasses && <group name={appearance.glasses==='sunglasses' ? 'Ramyani’s sunglasses' : 'Savani’s glasses'}>
      {[-1,1].map(side=><group key={side} position={[side*.028,.813,-.089]}>
        <mesh><torusGeometry args={[.019,.0031,7,20]}/>
          <meshStandardMaterial color={appearance.glasses==='sunglasses' ? '#26242b' : '#765064'} metalness={.51}/>
        </mesh>
        {appearance.glasses==='sunglasses' && <mesh position-z={-.0009}>
          <circleGeometry args={[.0185,20]}/><meshStandardMaterial color="#33243b" metalness={.47} roughness={.24} side={DoubleSide}/>
        </mesh>}
      </group>)}
      <Cord points={[[ -.009,.816,-.089],[0,.820,-.092],[.009,.816,-.089]]} width={.0028}
        color={appearance.glasses==='sunglasses' ? '#29262c' : '#a77e69'}/>
    </group>}
    <Hat appearance={appearance}/>
  </group>;
}

function SlingBag({ appearance }) {
  const bulk = appearance.carry === 'canvas' ? [.117,.139,.047] :
    appearance.carry === 'book' ? [.138,.102,.041] : [.125,.112,.057];
  const shell = useMemo(() => new RoundedBoxGeometry(...bulk,3,.013),[appearance.carry]);
  const flap = useMemo(() => new RoundedBoxGeometry(bulk[0]-.004,.047,.012,2,.005),[appearance.carry]);
  useEffect(() => () => { shell.dispose(); flap.dispose(); },[shell,flap]);
  if (appearance.carry === 'climbing pack') return <group name="Climbing backpack">
    <Oval at={[0,.543,.138]} size={[.116,.141,.064]} color={appearance.bag}/>
    <Oval at={[0,.503,.181]} size={[.092,.073,.044]} color="#a66f48"/>
    <Oval at={[0,.536,.221]} size={[.075,.007,.004]} color="#f4d2a2"/>
    {[-1,1].map(side=><Cord key={side} points={[[side*.078,.704,.042],[side*.112,.659,-.09],
      [side*.087,.555,-.093],[side*.09,.49,.071]]} width={.010} color="#754e3b"/>)}
  </group>;
  return <group name={appearance.carry + ' bag'}>
    <Cord points={backStrap} width={.0105} color={appearance.bag}/>
    <Cord points={frontStrap} width={.0105} color={appearance.bag}/>
    <group position={[.137,.437,.100]} rotation={[.07,-.45,-.20]}>
      <mesh geometry={shell}><meshStandardMaterial color={appearance.bag} roughness={.59}/></mesh>
      <mesh geometry={flap} position={[0,.024,.032]}><meshStandardMaterial color={appearance.bag} roughness={.58}/></mesh>
      <Cord points={bagEdge} width={.0022} color="#ba8760"/>
      <mesh position={[.010,.008,.047]}>
        <boxGeometry args={[.016,.013,.005]}/><meshStandardMaterial color={clasp} metalness={.64} roughness={.36}/>
      </mesh>
    </group>
  </group>;
}

function Charm({ appearance }) {
  const {charm,accent}=appearance;
  if(!charm) return null;
  return <group name={`Bag charm ${charm}`} position={charm==='rock' ? [.066,.498,.219] : [.176,.433,.138]}>
    <Oval at={[0,0,0]} size={[.022,.022,.003]} color="#f0debd" shine={.46}/>
    {charm==='paw' ? <>
      <Oval at={[0,-.005,.004]} size={[.008,.006,.002]} color={accent}/>
      {[-1,0,1].map(side=><Oval key={side} at={[side*.007,.007+(.003*(1-Math.abs(side))),.004]}
        size={[.003,.004,.002]} color="#916a53"/>)}
    </> : charm==='coffee' ? <>
      <mesh position-z={.004}><boxGeometry args={[.018,.016,.003]}/><meshStandardMaterial color="#775043"/></mesh>
      <mesh position={[.011,.001,.004]}><torusGeometry args={[.006,.0017,5,12]}/>
        <meshStandardMaterial color="#775043"/></mesh>
    </> : charm==='rock' ? <mesh position-z={.006}>
      <icosahedronGeometry args={[.014,0]}/><meshStandardMaterial color="#768d83" roughness={.84}/>
    </mesh> : <mesh rotation-z={charm==='whisk' ? -.39 : .47} position-z={.005}>
      <boxGeometry args={charm==='whisk' ? [.005,.028,.004] : [.018,.018,.005]}/>
      <meshStandardMaterial color={accent} metalness={.29}/>
    </mesh>}
  </group>;
}

export function DetectiveTorso({ appearance }) {
  const profile = useMemo(()=>coatShapes[appearance.silhouette] ?
    coatProfile.map(({x,y})=>new Vector2(...coatShapes[appearance.silhouette](x,y))) : coatProfile,
    [appearance.silhouette]);
  return <>
    <mesh scale={[1,1,.77]}>
      <latheGeometry args={[profile,32]}/>
      <meshStandardMaterial color={appearance.coat} roughness={.86}/>
    </mesh>
    <Oval at={[0,.708,-.001]} size={[.085,.027,.074]} color="#aa6d54"/>
    <Cord points={frontSeam} width={.0024} color={appearance.seam}/>
    {[.46,.518,.579,.626].map(y => <Oval key={y} at={[.022,y,-.115]} size={[.008,.008,.0035]} color={appearance.accent}/>)}
    {appearance.silhouette!=='classic' && <group name="Winter scarf">
      <Oval at={[0,.702,.001]} size={[.089,.027,.079]} color={appearance.scarf}/>
      <Oval at={[-.034,.633,-.095]} size={[.029,.070,.014]} rotation={[0,0,-.24]} color={appearance.scarf}/>
    </group>}
    <Head appearance={appearance}/>
    <SlingBag appearance={appearance}/>
    <Charm appearance={appearance}/>
  </>;
}

export function DetectiveLeg({ knee, boot, appearance }) {
  return <>
    <Oval at={[0,-.101,0]} size={[.040,.121,.044]} color={appearance.wool}/>
    <group ref={knee} position={[0,-legLength.thigh,0]}>
      <Oval at={[0,-.085,0]} size={[.032,.110,.033]} color={appearance.wool}/>
      <group ref={boot} position={[0,-legLength.shin,0]}>
        <Oval at={[0,.007,-.015]} size={[.040,.038,.048]} color="#312523"/>
        <Oval at={[0,-.012,-.032]} size={[.044,.024,.065]} color="#50392f" shine={.49}/>
        <Oval at={[0,-.027,-.032]} size={[.044,.013,.065]} color="#262528"/>
      </group>
    </group>
  </>;
}

export function DetectiveArm({ side, elbow, appearance }) {
  return <>
    <Oval at={[side*.016,-.070,0]} size={[.038,.088,.039]} color={appearance.coat}/>
    <group ref={elbow} position={[side*.023,-.131,0]}>
      <Oval at={[side*.004,-.059,0]} size={[.031,.077,.033]} color={appearance.coat}/>
      <Oval at={[side*.007,-.112,0]} size={[.032,.017,.033]} color={appearance.seam}/>
      <Oval at={[side*.009,-.147,-.005]} size={[.024,.035,.021]} color="#5a4235"/>
    </group>
  </>;
}
