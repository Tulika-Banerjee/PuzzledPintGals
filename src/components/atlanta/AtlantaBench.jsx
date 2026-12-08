import React, { Suspense, useMemo } from 'react';
import { useGLTF } from '@react-three/drei';
import SceneFallback from '../SceneFallback';

const benchUrl = import.meta.env.BASE_URL + 'models/atlanta/bench.glb';

function BenchAsset() {
  const { scene } = useGLTF(benchUrl, false, false);
  const model = useMemo(() => {
    const clone = scene.clone(true);
    clone.traverse(node => {
      if (node.isMesh) {
        node.castShadow = true;
        node.receiveShadow = true;
      }
    });
    return clone;
  },[scene]);
  return <primitive object={model}/>;
}

export default function AtlantaBench({ position, rotation = 0, scale = 1, fallback = null, obstacle = false }) {
  return <group name="Park bench" position={position} rotation-y={rotation} scale={scale}
    userData={obstacle ? { benchFootprint:[1.68,.61] } : undefined}>
    <SceneFallback fallback={fallback}>
      <Suspense fallback={fallback}><BenchAsset/></Suspense>
    </SceneFallback>
  </group>;
}
