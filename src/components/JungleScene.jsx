import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Environment, Float, Lightformer } from '@react-three/drei';
import { Bloom, ChromaticAberration, EffectComposer, GodRays, Noise, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import { scrollSignal } from '../hooks/useMotion.js';


function makeLeafGeometry(kind) {
  const rows = kind === 'monstera' ? 34 : 40;
  const columns = 22;
  const positions = [];
  const uvs = [];
  const colors = [];
  const indices = [];
  const holes = kind === 'monstera'
    ? [[0.35, -0.5], [0.35, 0.5], [0.56, -0.48], [0.56, 0.48], [0.74, -0.33], [0.74, 0.33]]
    : [];

  for (let row = 0; row <= rows; row += 1) {
    const t = row / rows;
    const length = kind === 'monstera' ? 2.08 : 2.5;
    const endTaper = Math.pow(Math.sin(Math.PI * t), kind === 'monstera' ? 0.72 : 0.62);
    for (let column = 0; column <= columns; column += 1) {
      const across = (column / columns) * 2 - 1;
      let width = kind === 'monstera' ? 0.68 : 0.42;
      if (kind === 'palm') {
        const cuts = Math.pow(Math.abs(Math.sin(t * Math.PI * 8.5)), 0.35);
        width *= 0.68 + cuts * 0.32;
      }
      width *= endTaper;
      const x = across * width + Math.sin(t * Math.PI) * 0.16;
      const y = (t - 0.5) * length;
      const rib = Math.exp(-Math.abs(across) * 14);
      const curl = 0.24 * Math.sin(t * Math.PI) + across * across * 0.18 + rib * 0.09;
      const z = curl + Math.sin(t * 19 + across * 4) * Math.abs(across) * 0.025;
      positions.push(x, y, z);
      uvs.push(column / columns, t);
      const edge = Math.pow(Math.abs(across), 2.2);
      const mid = 1 - edge * 0.12 + rib * 0.13;
      colors.push(0.7 * mid, 0.88 * mid, 0.66 * mid);
    }
  }

  const holeAt = (t, across) => holes.some(([ht, hv]) => ((t - ht) / 0.055) ** 2 + ((across - hv) / 0.17) ** 2 < 1);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      const t = (row + 0.5) / rows;
      const across = ((column + 0.5) / columns) * 2 - 1;
      if (holeAt(t, across)) continue;
      const a = row * (columns + 1) + column;
      const b = a + columns + 1;
      indices.push(a, b, a + 1, b, b + 1, a + 1);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

function makeWindMaterial() {
  const material = new THREE.MeshPhysicalMaterial({
    color: '#b2c597',
    vertexColors: true,
    roughness: 0.4,
    metalness: 0.02,
    clearcoat: 0.82,
    clearcoatRoughness: 0.28,
    iridescence: 0.12,
    sheen: 0.18,
    side: THREE.DoubleSide,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uJungleTime = { value: 0 };
    shader.uniforms.uJungleWind = { value: 0.2 };
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      '#include <common>\nuniform float uJungleTime;\nuniform float uJungleWind;',
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
       float leafHeight = clamp(position.y + 1.25, 0.0, 2.5);
       float instanceSeed = float(gl_InstanceID) * 0.731;
       float rustle = sin(uJungleTime * 1.37 + leafHeight * 2.8 + instanceSeed);
       transformed.x += rustle * uJungleWind * leafHeight * 0.055;
       transformed.z += cos(uJungleTime * 0.91 + instanceSeed + position.x * 2.0) * uJungleWind * leafHeight * 0.035;`,
    );
    material.userData.jungleShader = shader;
  };
  material.customProgramCacheKey = () => 'crema-organic-wind-v2';
  return material;
}

function randomUnit(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function LeafLayer({ kind, count, foreground = false, seed = 1 }) {
  const mesh = useRef();
  const geometry = useMemo(() => makeLeafGeometry(kind), [kind]);
  const material = useMemo(() => makeWindMaterial(), []);
  const records = useMemo(() => Array.from({ length: count }, (_, index) => {
    const r1 = randomUnit(seed + index * 3.17);
    const r2 = randomUnit(seed + index * 7.31 + 1);
    const r3 = randomUnit(seed + index * 11.73 + 2);
    let x = r1 * 13 - 6.5;
    if (foreground && Math.abs(x) < 3.25) x = x < 0 ? -3.25 - r1 : 3.25 + r1;
    const z = foreground ? -0.5 - r3 * 3.2 : -5.2 - r3 * 9.5;
    return {
      position: new THREE.Vector3(x, r2 * 8.4 - 4.2, z),
      rotation: new THREE.Euler((r1 - 0.5) * 1.7, (r2 - 0.5) * 2.7, (r3 - 0.5) * 1.8),
      scale: new THREE.Vector3(0.62 + r2 * (foreground ? 1.05 : 0.72), 0.58 + r1 * 0.8, 0.75 + r3 * 0.9),
      phase: r1 * Math.PI * 2,
      tone: 0.72 + r3 * 0.48,
    };
  }), [count, foreground, seed]);
  const dummy = useMemo(() => new THREE.Object3D(), []);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  useFrame(({ clock }, delta) => {
    const targetWind = 0.16 + scrollSignal.current * 0.85;
    const shader = material.userData.jungleShader;
    if (shader) {
      shader.uniforms.uJungleTime.value = clock.elapsedTime;
      shader.uniforms.uJungleWind.value = THREE.MathUtils.damp(shader.uniforms.uJungleWind.value, targetWind, 2.8, delta);
    }
    if (!mesh.current) return;
    for (let index = 0; index < records.length; index += 1) {
      const item = records[index];
      const sway = Math.sin(clock.elapsedTime * 0.7 + item.phase) * (0.035 + scrollSignal.current * 0.16);
      dummy.position.copy(item.position);
      dummy.rotation.set(item.rotation.x + sway * 0.3, item.rotation.y + sway, item.rotation.z + sway * 0.48);
      dummy.scale.copy(item.scale);
      dummy.updateMatrix();
      mesh.current.setMatrixAt(index, dummy.matrix);
    }
    mesh.current.instanceMatrix.needsUpdate = true;
  });

  return <instancedMesh ref={mesh} args={[geometry, material, count]} frustumCulled={false} castShadow receiveShadow />;
}

function makeVines() {
  return Array.from({ length: 17 }, (_, index) => {
    const side = index % 2 === 0 ? -1 : 1;
    const x = side * (2.6 + randomUnit(index + 41) * 4.7);
    const top = 5 + randomUnit(index + 12) * 3;
    const length = 2.5 + randomUnit(index + 55) * 3.7;
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, top, -3.5),
      new THREE.Vector3(x + side * 0.2, top - length * 0.32, -3.1),
      new THREE.Vector3(x - side * 0.16, top - length * 0.68, -2.7),
      new THREE.Vector3(x + side * 0.24, top - length, -2.4),
    ]);
    return new THREE.TubeGeometry(curve, 32, 0.012 + randomUnit(index + 6) * 0.014, 5, false);
  });
}

function Vines() {
  const group = useRef();
  const geometries = useMemo(makeVines, []);
  const material = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#334b35', roughness: 0.58, clearcoat: 0.35 }), []);
  useEffect(() => () => {
    geometries.forEach((geometry) => geometry.dispose());
    material.dispose();
  }, [geometries, material]);
  useFrame(({ clock }, delta) => {
    if (!group.current) return;
    const wind = 0.018 + scrollSignal.current * 0.09;
    group.current.rotation.z = THREE.MathUtils.damp(group.current.rotation.z, Math.sin(clock.elapsedTime * 0.72) * wind, 2, delta);
    group.current.rotation.x = THREE.MathUtils.damp(group.current.rotation.x, Math.cos(clock.elapsedTime * 0.53) * wind * 0.5, 2, delta);
  });
  return <group ref={group}>{geometries.map((geometry, index) => <mesh key={index} geometry={geometry} material={material} />)}</group>;
}

function Pollen() {
  const points = useRef();
  const geometry = useMemo(() => {
    const result = new THREE.BufferGeometry();
    const values = new Float32Array(360 * 3);
    for (let index = 0; index < 360; index += 1) {
      values[index * 3] = randomUnit(index + 71) * 14 - 7;
      values[index * 3 + 1] = randomUnit(index + 73) * 10 - 5;
      values[index * 3 + 2] = -1 - randomUnit(index + 79) * 12;
    }
    result.setAttribute('position', new THREE.BufferAttribute(values, 3));
    return result;
  }, []);
  const material = useMemo(() => new THREE.PointsMaterial({ color: '#d3c996', size: 0.026, transparent: true, opacity: 0.58, sizeAttenuation: true, depthWrite: false }), []);
  useEffect(() => () => { geometry.dispose(); material.dispose(); }, [geometry, material]);
  useFrame(({ clock }) => {
    if (points.current) {
      points.current.rotation.y = Math.sin(clock.elapsedTime * 0.08) * 0.035;
      points.current.position.y = Math.sin(clock.elapsedTime * 0.25) * 0.08;
    }
  });
  return <points ref={points} geometry={geometry} material={material} />;
}

function JungleWorld() {
  const camera = useRef();
  const light = useRef();
  const chromatic = useRef(new THREE.Vector2(0.00018, 0.00018));
  const easedShake = useRef(0);
  const desired = useMemo(() => new THREE.Vector3(), []);
  const fog = useMemo(() => new THREE.FogExp2('#07160f', 0.027), []);

  useFrame(({ pointer, clock }, delta) => {
    if (!camera.current) return;
    easedShake.current = THREE.MathUtils.damp(easedShake.current, scrollSignal.current, 3.2, delta);
    const turbulence = easedShake.current;
    const time = clock.elapsedTime;
    const noiseX = Math.sin(time * 7.1) * 0.58 + Math.sin(time * 11.6 + 1.7) * 0.24;
    const noiseY = Math.cos(time * 6.2 + 0.9) * 0.62 + Math.sin(time * 9.3) * 0.22;
    desired.set(
      pointer.x * 0.52 + noiseX * turbulence * 0.045,
      pointer.y * 0.34 + noiseY * turbulence * 0.035,
      7.3,
    );
    camera.current.position.lerp(desired, 1 - Math.exp(-delta * 1.5));
    camera.current.lookAt(pointer.x * 0.18, pointer.y * 0.11, -2);
    camera.current.rotation.z = THREE.MathUtils.damp(camera.current.rotation.z, noiseX * turbulence * 0.003, 2.4, delta);
    chromatic.current.setScalar(0.00015 + turbulence * 0.0009);
  });

  return (
    <>
      <color attach="background" args={['#07160f']} />
      <primitive attach="fog" object={fog} />
      <perspectiveCamera ref={camera} makeDefault position={[0, 0, 7.3]} fov={48} near={0.1} far={45} />
      <ambientLight intensity={0.48} color="#a4b498" />
      <directionalLight position={[-4, 9, 3]} intensity={3.2} color="#e7d8a2" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[4, 1, 2]} intensity={8} distance={13} color="#567d51" />
      <pointLight position={[-5, -2, -2]} intensity={4} distance={10} color="#8d9b66" />
      <Environment resolution={64}>
        <Lightformer form="rect" intensity={3.8} position={[-4, 7, -5]} scale={[5, 3, 1]} color="#f0dc9d" />
        <Lightformer form="rect" intensity={2} position={[5, 4, -2]} scale={[2, 6, 1]} color="#9cb68a" />
        <Lightformer form="circle" intensity={1.8} position={[0, 2, 4]} scale={3} color="#d5d9b8" />
      </Environment>
      <LeafLayer kind="monstera" count={64} seed={4} />
      <LeafLayer kind="palm" count={70} foreground seed={19} />
      <LeafLayer kind="monstera" count={30} foreground seed={44} />
      <Vines />
      <Pollen />
      <mesh ref={light} position={[-2.8, 5.2, -6]}>
        <sphereGeometry args={[0.14, 20, 20]} />
        <meshBasicMaterial color="#f4dda1" toneMapped={false} />
      </mesh>
      <EffectComposer multisampling={0}>
        <GodRays sun={light} samples={36} density={0.82} decay={0.94} weight={0.18} exposure={0.14} clampMax={1} blur />
        <Bloom luminanceThreshold={0.86} intensity={0.2} mipmapBlur />
        <ChromaticAberration offset={chromatic.current} radialModulation modulationOffset={0.55} />
        <Vignette offset={0.24} darkness={0.62} />
        <Noise opacity={0.026} />
      </EffectComposer>
    </>
  );
}

export default function JungleScene() {
  return (
    <div className="jungle-canvas" aria-hidden="true">
      <Canvas
        dpr={[1, 1.5]}
        gl={{ alpha: false, antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 0, 7.3], fov: 48 }}
      >
        <JungleWorld />
      </Canvas>
      <div className="jungle-canvas__shade" />
    </div>
  );
}
