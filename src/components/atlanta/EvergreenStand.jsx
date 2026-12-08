import React, { Suspense, useLayoutEffect, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import { useThree } from '@react-three/fiber';
import { Color, Matrix4, Object3D, Vector3 } from 'three';
import SceneFallback from '../SceneFallback';

const modelUrl = `${import.meta.env.BASE_URL}models/atlanta/winter-spruce.glb`;

function SpruceBatch({ trees, ground, heightScale, lights, daylight }) {
  const { scene } = useGLTF(modelUrl, false, false);
  const renderer = useThree(state=>state.gl);
  const { meshes, lampPoints }=useMemo(()=>{
    const parts=[];
    const points=[];
    scene.updateMatrixWorld();
    scene.traverse(node=>{
      if (node.isMesh) parts.push(node);
      if (node.name.startsWith('SpruceLight')) points.push(node.getWorldPosition(new Vector3()));
    });
    return {meshes:parts,lampPoints:points};
  },[scene]);
  const instances=useMemo(()=>{
    const marker=new Object3D();
    return trees.map(([x,z,height],index)=>{
      const h=height*heightScale;
      const width=.87+(index%5)*.027;
      marker.position.set(x,ground,z);
      marker.rotation.y=index*2.39996;
      marker.scale.set(h*width,h,h*width);
      marker.updateMatrix();
      const tint=.87+(index%7)*.020;
      return { matrix:marker.matrix.clone(), color:new Color(tint,tint,tint) };
    });
  },[trees,ground,heightScale]);

  const lamps=useMemo(()=>{
    if (!lights) return [];
    return instances.flatMap(({matrix},index)=>index%3===1 ? lampPoints.map(point=>
      new Matrix4().makeScale(.0026,.0033,.0026).setPosition(point.clone().applyMatrix4(matrix))) : []);
  },[instances,lampPoints,lights]);

  useLayoutEffect(()=>{renderer.shadowMap.needsUpdate=true;},[renderer,instances]);
  return <group name="Blender spruce stands">
    {meshes.map(part=><instancedMesh key={part.uuid} name={part.name}
      args={[part.geometry,part.material,instances.length]} castShadow receiveShadow
      ref={mesh=>{
        if (!mesh) return;
        instances.forEach(({matrix,color},index)=>{
          mesh.setMatrixAt(index,matrix);
          mesh.setColorAt(index,color);
        });
        mesh.instanceMatrix.needsUpdate=true;
        mesh.instanceColor.needsUpdate=true;
        mesh.computeBoundingSphere();
      }} dispose={null}/>)}
    {lamps.length>0 && <instancedMesh name="Spruce fairy lights" args={[undefined,undefined,lamps.length]} ref={mesh=>{
      if (!mesh) return;
      lamps.forEach((matrix,index)=>mesh.setMatrixAt(index,matrix));
      mesh.instanceMatrix.needsUpdate=true;
      mesh.computeBoundingSphere();
    }}>
      <sphereGeometry args={[1,7,5]}/>
      <meshStandardMaterial color="#f3d296" emissive="#ffc77a" emissiveIntensity={(1-daylight)*2.5+.12}/>
    </instancedMesh>}
  </group>;
}

export default function EvergreenStand({ trees, ground, heightScale = 1, lights = false, daylight = 1, fallback }) {
  return <SceneFallback fallback={fallback}>
    <Suspense fallback={fallback}>
      <SpruceBatch {...{trees,ground,heightScale,lights,daylight}}/>
    </Suspense>
  </SceneFallback>;
}
