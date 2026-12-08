import React from 'react';
import DogHearts from './DogHearts';

const sides = [-1,1];

function Oval({ at, size, color, rotation, name }) {
  return <mesh name={name} position={at} scale={size} rotation={rotation}>
    <sphereGeometry args={[1,12,8]}/><meshStandardMaterial color={color} roughness={.76}/>
  </mesh>;
}

function Block({ at, size, color, rotation }) {
  return <mesh position={at} rotation={rotation}>
    <boxGeometry args={size}/><meshStandardMaterial color={color} roughness={.78}/>
  </mesh>;
}

function Face({ person }) {
  const { skin, hair, gender, outfit, hat } = person;
  const man = gender === 'man';
  return <group name="Face">
    <Oval at={[0,.718,0]} size={[.036,.045,.039]} color={skin}/>
    <Oval at={[0,.803,-.012]} size={[man ? .075 : .068,.085,.071]} color={skin}/>
    <Oval at={[0,.765,-.039]} size={[man ? .053 : .046,.042,.046]} color={skin}/>
    <Oval at={[0,.794,-.080]} size={[.013,.021,.015]} color={skin}/>
    <Oval name="Speaking mouth" at={[0,.765,-.079]} size={[.023,.005,.010]} color={man ? '#80594b' : '#994f51'}/>
    {sides.map(side => <group key={side}>
      <Oval at={[side*.067,.795,-.009]} size={[.015,.024,.016]} color={skin}/>
      <Oval at={[side*.027,.818,-.074]} size={[.015,.007,.007]} color="#e5d9cd"/>
      <Oval at={[side*.027,.818,-.080]} size={[.006,.006,.003]} color="#322b28"/>
      <Oval at={[side*.029,.833,-.075]} size={[.016,.004,.003]} rotation={[0,0,side*.12]} color={hair}/>
    </group>)}
    <Oval at={[0,.842,.013]} size={[.078,.067,.076]} color={hair}/>
    {outfit === 'coat' || outfit === 'trench' || outfit === 'server' ? <>
      <Oval at={[.022,.862,-.037]} size={[.068,.027,.049]} rotation={[0,0,.22]} color={hair}/>
      {!man && <Oval at={[.042,.778,.046]} size={[.038,.092,.045]} rotation={[.22,0,-.16]} color={hair}/>}
      {man && <Oval at={[0,.751,-.041]} size={[.052,.025,.040]} color={hair}/>}
    </> : <>
      <Oval at={[0,.866,.003]} size={[.084,.055,.081]} color={hat}/>
      <Oval at={[0,.838,-.003]} size={[.084,.017,.083]} color={hat}/>
      {outfit === 'puffer' ? <Oval at={[0,.925,.006]} size={[.022,.025,.021]} color={hat}/>
        : <Oval at={[0,.839,-.069]} size={[.076,.011,.045]} rotation={[.16,0,0]} color={hat}/>}
      {!man && <Oval at={[.051,.771,.044]} size={[.031,.061,.040]} color={hair}/>}
    </>}
  </group>;
}

export function StreetPerson({ person, personRef, size, seated = false, position, yaw, rightHand }) {
  const { name, coat, hat, skin, pants, outfit, gender, bag } = person;
  const broad = gender === 'man' ? 1.10 : .98;
  const long = outfit === 'coat' || outfit === 'trench';
  return <group ref={personRef} name={name} visible={seated} scale={size} position={position} rotation-y={yaw}>
    <group name="Detailed outfit">
    <Oval at={[0,long ? .537 : .555,0]} size={[.132*broad,long ? .230 : .192,.103]} color={coat}/>
    <Oval at={[0,.650,.004]} size={[.137*broad,.060,.094]} color={coat}/>
    {long ? <>
      <Block at={[0,.454,-.095]} size={[.222,.020,.014]} color={hat}/>
      {sides.map(side => <Block key={side} at={[side*.036,.626,-.086]} size={[.024,.106,.015]} rotation={[0,0,-side*.37]} color={hat}/>)}
    </> : outfit === 'server' ? <>
      <Block at={[0,.536,-.091]} size={[.163,.222,.025]} color={hat}/>
      <Block at={[0,.509,0]} size={[.248,.020,.205]} color={hat}/>
      <Block at={[.042,.488,-.106]} size={[.061,.044,.008]} color="#d1b18b"/>
    </> : <>
      {[.459,.512,.565,.615].map(y => <Oval key={y} at={[0,y,-.006]} size={[.128*broad,.032,.102]} color={coat}/>)}
      <Block at={[.003,.555,-.109]} size={[.009,.237,.009]} color={hat}/>
    </>}
    <Oval at={[0,.694,-.002]} size={[.088,.033,.072]} color={hat}/>
    <Block at={[-.047,.623,-.102]} size={[.029,.120,.016]} rotation={[.06,0,.22]} color={hat}/>
    {bag && <>
      <Block at={[0,.550,.109]} size={[.021,.265,.013]} rotation={[0,0,.65]} color={bag}/>
      <Block at={[.133,.414,.056]} size={[.093,.115,.066]} rotation={[.07,.16,.12]} color={bag}/>
      <Block at={[.139,.434,.094]} size={[.023,.020,.008]} color="#ba974e"/>
    </>}
    {person.role === 'student' && <group name="Student backpack">
      <Oval at={[0,.544,.132]} size={[.094,.120,.060]} color="#4d5669"/>
      <Block at={[0,.507,.176]} size={[.12,.039,.018]} color="#686577"/>
      {sides.map(side=><Block key={side} at={[side*.081,.602,-.099]} size={[.014,.132,.013]}
        rotation={[0,0,side*.12]} color="#6b6678"/>)}
    </group>}
    {seated ? <group name="Head motion" position-y={.78}><group position-y={-.78}><Face person={person}/></group></group>
      : <Face person={person}/>}
    {sides.map(side => <group key={side}>
      <group name="sleeve" position={[side*.125*broad,.664,0]} rotation-x={seated ? .52 : 0} rotation-z={side*.115}>
        <Oval at={[side*.013,-.083,0]} size={[.044,.103,.048]} color={coat}/>
        <group name="forearm" position={[side*.020,-.147,0]} rotation-x={seated ? .69 : .18}>
          <Oval at={[0,-.054,0]} size={[.039,.082,.039]} color={coat}/>
          <Oval at={[0,-.129,0]} size={[.030,.041,.026]} color={outfit === 'puffer' ? hat : skin}/>
          {side===1 && rightHand && <group position={[0,-.139,-.030]}>{rightHand}</group>}
          {side===1 && person.role==='shopper' && <group position={[0,-.188,0]} name="Holiday shopping bag">
            <Block at={[0,0,0]} size={[.067,.081,.044]} color="#587065"/>
            <Block at={[0,-.034,.024]} size={[.048,.012,.002]} color="#d9bb83"/>
            <Oval at={[0,.048,0]} size={[.024,.022,.006]} color="#d8b485"/>
          </group>}
        </group>
      </group>
      <group name="leg" position={[side*.062,.400,0]} rotation-x={seated ? Math.PI/2 : 0}>
        <Oval at={[0,-.091,0]} size={[.048,.114,.045]} color={pants}/>
        <group name="knee" position={[0,-.205,0]} rotation-x={seated ? -Math.PI/2 : 0}>
          <Oval at={[0,-.073,0]} size={[.037,.105,.036]} color={pants}/>
          <group name="shoe" position={[0,-.193,0]}>
            <Oval at={[0,-.019,-.029]} size={[.047,.032,.071]} color="#392f2f"/>
            <Block at={[0,-.042,-.030]} size={[.083,.013,.113]} color="#222528"/>
          </group>
        </group>
      </group>
    </group>)}
    </group>
    {!seated && <group name="Distant outfit" visible={false}>
      <Oval at={[0,.566,0]} size={[.160*broad,.211,.124]} color={coat}/>
      <Oval at={[0,.806,-.008]} size={[.074,.094,.071]} color={skin}/>
      <Oval at={[0,.861,.007]} size={[.084,.059,.078]} color={hat}/>
      {sides.map(side => <group key={side} name="Distant stride" position={[side*.061,.413,0]}>
        <Oval at={[0,-.200,-.009]} size={[.054,.216,.054]} color={pants}/>
      </group>)}
    </group>}
  </group>;
}

export function StreetDog({ config, dogRef, leashRef, explorer }) {
  return <group>
    <lineSegments frustumCulled={false}>
      <bufferGeometry><bufferAttribute ref={leashRef} attach="attributes-position" args={[new Float32Array(6),3]}/></bufferGeometry>
      <lineBasicMaterial color={config.leash}/>
    </lineSegments>
    <group ref={dogRef} name={config.name} scale={config.size}>
      {explorer && <DogHearts explorer={explorer} name={config.name}/>}
      <Oval at={[0,.273,.003]} size={[.10,.116,.245]} color={config.fur}/>
      {config.saddle && <Oval at={[0,.338,.055]} size={[.099,.055,.199]} color={config.saddle}/>}
      <Oval at={[0,.325,-.190]} size={[.102,.127,.093]} rotation={[-.38,0,0]} color={config.chest}/>
      <Oval at={[0,.399,-.255]} size={[.090,.095,.115]} color={config.fur}/>
      <Oval at={[0,.370,-.355]} size={[.066,.044,.074]} color={config.chest}/>
      <Oval at={[0,.386,-.415]} size={[.035,.024,.021]} color="#292426"/>
      <Oval at={[0,.345,-.210]} size={[.105,.022,.101]} color={config.leash}/>
      <group name="tail" position={[0,.335,.199]}>
        <Oval at={[0,.043,.073]} size={[.029,.028,.102]} rotation={[.50,0,0]} color={config.fur}/>
        {config.saddle && <Oval at={[0,.084,.143]} size={[.022,.022,.038]} rotation={[.50,0,0]} color={config.chest}/>}
      </group>
      {sides.map(side => <group key={side}>
        <Oval at={[side*.079,.381,-.231]} size={[.031,config.saddle ? .094 : .082,.054]}
          rotation={[.22,0,-side*.29]} color={config.ear}/>
        <Oval at={[side*.057,.432,-.333]} size={[.013,.015,.012]} color="#281d20"/>
        {[-.127,.138].map((z,i) => <group key={z} name="dog leg" position={[side*.062,.226,z]}>
          <Oval at={[0,-.102,0]} size={[.034,.111,.036]} color={i ? config.fur : config.chest}/>
          <Oval at={[0,-.203,-.020]} size={[.032,.023,.044]} color={config.fur}/>
        </group>)}
      </group>)}
    </group>
  </group>;
}
