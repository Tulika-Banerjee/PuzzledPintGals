import React, { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { useTexture } from '@react-three/drei';
import { CatmullRomCurve3, Color, MathUtils, Object3D, SRGBColorSpace, Vector3 } from 'three';

const STOP_DISTANCE = 5.7;
const VIEW_DISTANCE = 4.45;
const BACKDROP = '#111d2b';
const PHOTO_WIDTH = 2.06;
const PHOTO_HEIGHT = 2.1;
const CAPTION_HEIGHT = .48;
const PAPER = '#fff1dc';
const FONT_FALLBACK = '"Apple Chancery", "Segoe Script", cursive';

function createTunnel(count) {
  const distance = (count - 1) * STOP_DISTANCE + VIEW_DISTANCE + 12;
  const segments = Math.ceil(distance / 3);
  const curve = new CatmullRomCurve3(Array.from({ length: segments + 1 }, (_, index) => {
    const depth = index * distance / segments;
    return new Vector3(Math.sin(depth * .125) * 1.24, Math.sin(depth * .09) * .46, -depth);
  }));
  const length = curve.getLength();
  const pointAt = (depth, point) => curve.getPointAt(MathUtils.clamp(depth / length, 0, 1), point);
  const pose = new Object3D();
  const stops = Array.from({ length: count }, (_, index) => {
    const depth = index * STOP_DISTANCE;
    const position = pointAt(depth + VIEW_DISTANCE);
    const offset = index === count - 1 ? .56 : .82;
    position.x += index === 0 ? .22 : index % 2 ? -offset : offset;
    position.y += index % 3 === 1 ? .18 : -.08;
    pose.position.copy(position);
    pose.lookAt(pointAt(depth));
    pose.rotateZ(index % 2 ? -.085 : .07);
    return { position, rotation: pose.quaternion.clone() };
  });
  const palette = ['#d5b487', '#85b8aa', '#c993a1'].map(color => new Color(color));
  const rings = [];
  const lights = [];
  for (let depth = 1.7; depth < distance; depth += 2.15) {
    pose.position.copy(pointAt(depth));
    pose.lookAt(pointAt(depth + 1.15));
    pose.rotateZ(rings.length * .12);
    pose.updateMatrix();
    rings.push({ matrix: pose.matrix.clone(), color: palette[Math.floor(rings.length / 4) % palette.length] });
    for (let i = 0; i < 6; i++) {
      const angle = i * (Math.PI / 3) + depth * .22;
      const radius = 2.6 + .35 * Math.sin(depth + i);
      const light = new Vector3(Math.cos(angle) * radius, Math.sin(angle) * radius, Math.sin(i + depth) * .65);
      lights.push(...light.applyMatrix4(pose.matrix).toArray());
    }
  }
  return { pointAt, stops, rings, lights: new Float32Array(lights) };
}

function TunnelWalls({ rings, lights }) {
  const mesh = useRef(null);
  useLayoutEffect(() => {
    const wall = mesh.current;
    rings.forEach(({ matrix, color }, i) => {
      wall.setMatrixAt(i, matrix);
      wall.setColorAt(i, color);
    });
    wall.instanceMatrix.needsUpdate = true;
    wall.instanceColor.needsUpdate = true;
    wall.computeBoundingSphere();
  }, [rings]);

  return <>
    <instancedMesh ref={mesh} args={[undefined, undefined, rings.length]}>
      <torusGeometry args={[3.38, .023, 6, 64, Math.PI * 1.85]} />
      <meshBasicMaterial toneMapped={false} />
    </instancedMesh>
    <points>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[lights, 3]} /></bufferGeometry>
      <pointsMaterial size={.055} color="#fff1d3" transparent opacity={.62} depthWrite={false} />
    </points>
  </>;
}

function HandwrittenText({ text, width, height, position, color, scriptReady }) {
  const lettering = useMemo(() => {
    const canvas = document.createElement('canvas');
    canvas.width = Math.ceil(width * 384);
    canvas.height = Math.ceil(height * 384);
    const context = canvas.getContext('2d');
    const family = scriptReady ? `"Sacramento", ${FONT_FALLBACK}` : FONT_FALLBACK;
    const lines = text.split('\n');
    const maxFontSize = Math.min(106, canvas.height * .77 / lines.length);
    context.font = `${maxFontSize}px ${family}`;
    const maxWidth = canvas.width * .88;
    const textWidth = Math.max(...lines.map(line => context.measureText(line).width));
    const fontSize = Math.min(maxFontSize, maxFontSize * maxWidth / textWidth);
    context.font = `${fontSize}px ${family}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillStyle = color;
    const center = canvas.height * (lines.length === 1 ? .53 : .5);
    const lineHeight = fontSize * 1.08;
    lines.forEach((line, index) => {
      const y = center + (index - (lines.length - 1) / 2) * lineHeight;
      context.fillText(line, canvas.width / 2, y);
    });
    return canvas;
  }, [text, width, height, color, scriptReady]);

  return <mesh position={position}>
    <planeGeometry args={[width, height]} />
    <meshBasicMaterial toneMapped={false} transparent depthWrite={false}>
      <canvasTexture key={Number(scriptReady)} attach="map" args={[lettering]} colorSpace={SRGBColorSpace} />
    </meshBasicMaterial>
  </mesh>;
}

function Polaroid({ width = PHOTO_WIDTH, height = PHOTO_HEIGHT, texture, uv, caption, scriptReady, placeholder }) {
  return <>
    <mesh>
      <boxGeometry args={[width, height + CAPTION_HEIGHT, .05]} />
      <meshBasicMaterial color={PAPER} toneMapped={false} />
    </mesh>
    {(texture || placeholder) && <mesh position={[0, CAPTION_HEIGHT / 2, .026]}>
      <planeGeometry args={[width, height]}>
        {uv && <bufferAttribute attach="attributes-uv" args={[uv, 2]} />}
      </planeGeometry>
      <meshBasicMaterial map={texture || null} color={placeholder ? '#cbd9cd' : '#ffffff'} toneMapped={false} />
    </mesh>}
    {caption && <HandwrittenText text={caption} width={width} height={CAPTION_HEIGHT}
      position={[0, -height / 2, .032]} color="#593b42" scriptReady={scriptReady} />}
  </>;
}

function PhotoPrint({ photo, scriptReady }) {
  const texture = useTexture(photo.url);
  texture.colorSpace = SRGBColorSpace;
  const { crop } = photo;
  const uv = useMemo(() => {
    if (!crop) return undefined;
    const right = crop.left + crop.width;
    const top = 1 - crop.top;
    const bottom = top - crop.height;
    return new Float32Array([crop.left, top, right, top, crop.left, bottom, right, bottom]);
  }, [crop]);
  const aspect = crop?.aspect ?? texture.image.width / texture.image.height;
  const width = Math.min(PHOTO_WIDTH, PHOTO_HEIGHT * aspect);
  const height = width / aspect;
  return <Polaroid width={width} height={height} texture={texture} uv={uv} caption={photo.caption} scriptReady={scriptReady} />;
}

function TunnelPhoto({ photo, stop, load, scriptReady, onSelect }) {
  const backing = <Polaroid placeholder={!photo.url} />;
  return <group position={stop.position} quaternion={stop.rotation} onClick={event => {
    event.stopPropagation();
    onSelect();
  }}>
    {load && photo.url ? <Suspense fallback={backing}>
      <PhotoPrint photo={photo} scriptReady={scriptReady} />
    </Suspense> : backing}
  </group>;
}

function TunnelFarewell({ text, stop, scriptReady }) {
  const aspect = useThree(({ size }) => size.width / Math.max(1, size.height));
  const width = MathUtils.clamp(aspect * 3.65 + .18, 1.65, 3.8);
  const lines = `✦\n${text.replace(' these memories', '\nthese memories').replace(" here's", "\nhere's")}`;
  return <group position={stop.position} quaternion={stop.rotation}>
    <HandwrittenText text={lines} width={width} height={1.65} position={[0, 0, 0]}
      color="#f4dcbc" scriptReady={scriptReady} />
  </group>;
}

function DriveCamera({ tunnel, drive, onStop }) {
  const invalidate = useThree(state => state.invalidate);
  const smoothed = useRef({ position: drive.current.position, x: 0, y: 0, stop: -1 });
  const gaze = useMemo(() => new Vector3(), []);

  useEffect(() => {
    const input = drive.current;
    input.wake = invalidate;
    invalidate();
    return () => { input.wake = null; };
  }, [drive, invalidate]);

  useFrame(({ camera }, delta) => {
    const input = drive.current;
    const state = smoothed.current;
    const dt = Math.min(delta, .05) || 1 / 60;
    const targetPosition = Math.min(input.position, tunnel.stops.length - 1);
    state.position = Math.min(MathUtils.damp(state.position, targetPosition, 7.5, dt), tunnel.stops.length - 1);
    state.x = MathUtils.damp(state.x, input.x, 6, dt);
    state.y = MathUtils.damp(state.y, input.y, 6, dt);

    const index = Math.floor(state.position);
    const next = Math.min(tunnel.stops.length - 1, index + 1);
    tunnel.pointAt(state.position * STOP_DISTANCE, camera.position);
    camera.position.x += state.x * .23;
    camera.position.y += state.y * .16;
    gaze.copy(tunnel.stops[index].position).lerp(tunnel.stops[next].position, state.position - index);
    camera.lookAt(gaze);
    const portraitFov = MathUtils.radToDeg(2 * Math.atan(1.29 / (VIEW_DISTANCE * camera.aspect)));
    const speed = Math.abs(state.position - targetPosition);
    const fov = Math.max(44, Math.min(76, portraitFov)) + Math.min(4, speed * 1.4);
    if (Math.abs(camera.fov - fov) > .04) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }

    const stop = Math.round(state.position);
    if (stop !== state.stop) {
      state.stop = stop;
      onStop(stop);
    }
    if (speed > .002 || Math.abs(state.x - input.x) > .002 || Math.abs(state.y - input.y) > .002) invalidate();
  });
  return null;
}

export default function MemoryTunnel({ photos, drive, scrollRef, onSelect }) {
  const tunnel = useMemo(() => createTunnel(photos.length), [photos.length]);
  const [near, setNear] = useState(0);
  const [scriptReady, setScriptReady] = useState(false);
  const farewell = photos.at(-1)?.farewell;

  useEffect(() => {
    let active = true;
    document.fonts.load('106px "Sacramento"')
      .then(faces => { if (active && faces.length) setScriptReady(true); })
      .catch(() => {});
    return () => { active = false; };
  }, []);

  return <Canvas frameloop="demand" dpr={[1, 1.6]} eventSource={scrollRef}
    camera={{ fov: 44, near: .08, far: 55, position: [0, 0, 0] }} gl={{ antialias: true }}>
    <color attach="background" args={[BACKDROP]} />
    <fog attach="fog" args={[BACKDROP, 8, 32]} />
    <DriveCamera tunnel={tunnel} drive={drive} onStop={setNear} />
    <TunnelWalls rings={tunnel.rings} lights={tunnel.lights} />
    {farewell && <TunnelFarewell text={farewell} stop={tunnel.stops.at(-1)} scriptReady={scriptReady} />}
    {photos.map((photo, index) => !photo.farewell && <TunnelPhoto key={photo.day ?? photo.id} photo={photo} stop={tunnel.stops[index]}
      load={index >= near - 3 && index <= near + 5} scriptReady={scriptReady} onSelect={() => onSelect(index)} />)}
  </Canvas>;
}
