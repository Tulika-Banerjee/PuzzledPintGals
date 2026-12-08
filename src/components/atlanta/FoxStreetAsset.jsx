import React, { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import { useGLTF } from '@react-three/drei';

const modelUrl = import.meta.env.BASE_URL + 'models/atlanta/fox-theatre.glb';

export default function FoxStreetAsset({ daylight, onReady }) {
  const { scene } = useGLTF(modelUrl, false, false);
  const { gl } = useThree();
  const arcadeLight = useRef(null);
  const asset = useMemo(() => {
    const model = scene.clone(true);
    const materials = new Set();
    const lamps = [];
    let pavement;
    model.traverse(node => {
      if (!node.isMesh) return;
      node.material = node.material.clone();
      materials.add(node.material);
      const isPool = node.material.name === 'Pavement light pools';
      node.castShadow = !isPool;
      node.receiveShadow = !isPool;
      if (isPool) {
        pavement = node;
        pavement.material.depthWrite = false;
        pavement.renderOrder = 1;
      } else if (node.material.emissiveIntensity > 0 && node.material.emissive.getHex() !== 0) {
        lamps.push([node.material, node.material.emissiveIntensity]);
      }
    });
    return { model, materials, lamps, pavement };
  }, [scene]);

  useLayoutEffect(() => {
    onReady(true);
    gl.shadowMap.needsUpdate = true;
    return () => {
      onReady(false);
      gl.shadowMap.needsUpdate = true;
    };
  }, [gl, onReady]);

  useLayoutEffect(() => () => {
    for (const material of asset.materials) material.dispose();
  }, [asset]);

  useFrame(() => {
    const night = 1 - daylight;
    if (asset.pavement) asset.pavement.material.opacity = night * .69;
    for (const [material, intensity] of asset.lamps) {
      material.emissiveIntensity = intensity * (.20 + .8 * night);
    }
    arcadeLight.current.intensity = night * .021;
  });

  return <group position={[0,.009,0]} userData={{skipWalkingSolids:true}}>
    <primitive object={asset.model} scale={.01}/>
    <pointLight ref={arcadeLight} position={[0,.093,.237]} color="#ffbb73" distance={.38} decay={2}/>
  </group>;
}
