import { Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Environment, Lightformer, MeshReflectorMaterial } from '@react-three/drei';
import { EffectComposer, Bloom, Vignette } from '@react-three/postprocessing';
import * as THREE from 'three';
import Car from './Car';
import NightSet from './NightSet';
import { drivePose, driftCamera, paintWake } from './drive';
import { TyreSmoke, SkidMarks } from './DriftFx';
import { FIXED, T, clock, revealAt } from './timeline';
import { groundTexture } from './textures';

const BEATS = ['ignition', 'reveal', 'title', 'ui', 'end'];

function quality() {
  const forced = new URLSearchParams(window.location.search).get('tier');
  if (forced) return forced;
  const small = window.matchMedia('(max-width: 720px)').matches;
  const weak = (navigator.hardwareConcurrency || 8) <= 4 || (navigator.deviceMemory || 8) <= 4;
  return small || weak ? 'medium' : 'high';
}

/** Advances the shared clock, tells the DOM when a beat is crossed and publishes how far the photo is uncovered (--rv on the hero).
 *  The one owner of the opening's time. Runs before everything else. */
function ClockDriver({ onBeat, onReady }) {
  const last = useRef(-1);
  const hero = useRef(null);
  const ready = useRef(false);
  useFrame(({ gl,size }, dt) => {
    clock.running = true;
    if (!clock.hold || clock.step > 0) {
      clock.step = Math.max(0, clock.step - 1);
      clock.t += FIXED ? 1 / 30 : Math.min(dt, 1 / 12);
    }
    hero.current ??= gl.domElement.closest('.hero');
    paintWake(hero.current,clock.t,size.width/size.height);
    if (clock.t >= T.reveal || clock.t < T.ignition) hero.current?.style.setProperty('--rv', revealAt(clock.t).toFixed(4));
    if (!ready.current) {
      ready.current = true;
      onReady?.();
    }
    let idx = -1;
    BEATS.forEach((b, i) => {
      if (clock.t >= T[b]) idx = i;
    });
    if (idx !== last.current) {
      last.current = idx;
      onBeat(idx >= 0 ? BEATS[idx] : null);
    }
  }, -1);
  return null;
}


function CameraRig() {
  const { camera, size } = useThree();
  const look = useMemo(() => new THREE.Vector3(), []);
  useFrame(() => {
    const pose = drivePose(clock.t);
    const rig = driftCamera(pose,size.width / size.height);
    camera.fov = rig.fov;
    camera.setViewOffset(size.width,size.height,rig.shift*size.width,0,size.width,size.height);
    camera.position.set(rig.x,rig.y,rig.z);
    look.set(rig.x,rig.targetY,pose.z);
    camera.lookAt(look);
  });
  return null;
}

function Floor({ tier }) {
  const map = useMemo(() => groundTexture(), []);
  return (
    <mesh rotation-x={-Math.PI / 2} receiveShadow>
      <planeGeometry args={[90, 90]} />
      {tier === 'high' ? (
        <MeshReflectorMaterial
          blur={[160, 50]}
          resolution={512}
          mixBlur={0.8}
          mixStrength={9}
          roughness={0.49}
          depthScale={1.1}
          minDepthThreshold={0.4}
          maxDepthThreshold={1.4}
          map={map}
          emissive="#8fa8b8" /* the street's ambient glow: lifts the asphalt grain out of the dark without lighting a patch */
          emissiveMap={map}
          emissiveIntensity={.24}
          color="#87909b"
          metalness={0.45}
          mirror={.88}
        />
      ) : (
        <meshStandardMaterial map={map} color="#87909b" roughness={0.55} metalness={0.2} />
      )}
    </mesh>
  );
}

function Lights() {
  const keyTarget = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0.4, 0.8, 1.6);
    return o;
  }, []);
  return (
    <>
      <ambientLight intensity={.62} />
      <pointLight position={[-2,3.8,-2.5]} intensity={13} distance={10} color="#d0e1ff" />
      <primitive object={keyTarget} />
      {/* key: high and front-right, a hard sodium-white pool */}
      <spotLight
        position={[5, 8, 7]}
        target={keyTarget}
        intensity={169}
        angle={0.55}
        penumbra={1}
        decay={1.7}
        color="#fff3e2"
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-bias={-0.0004}
      />
      {/* red rim from behind, kept off the bonnet and the floor */}
      <pointLight position={[0, 1.6, -4.5]} intensity={4} distance={6} color="#ff2410" />
      {/* cool fill from the left */}
      <pointLight position={[-6, 3, 5]} intensity={20} distance={16} color="#7fb8ff" />
      {/* the street's cyan neon, high and far on the right, so it rims the car's flank and does not make a hot patch on the road */}
      <pointLight position={[8, 2.4, -4]} intensity={16} distance={22} decay={1.4} color="#2fd8e8" />
    </>
  );
}

export default function Stage({ active, onBeat, onReady }) {
  const tier = useMemo(() => quality(), []);
  return (
    <Canvas
      className="stage"
      aria-hidden="true"
      shadows
      dpr={tier === 'high' ? [1, 1.5] : [1, 1.25]}
      frameloop={active ? 'always' : 'never'}
      gl={{ antialias: false, preserveDrawingBuffer: new URLSearchParams(location.search).has('capture'), powerPreference: 'high-performance' }}
      camera={{ fov: 31, position: [0.3, 1.6, 10.2], near: 0.1, far: 80 }}
    >
      <color attach="background" args={['#07090d']} />
      <fog attach="fog" args={["#07090d", 13, 37]} />
      <CameraRig />
      <NightSet />
      <Lights />
      <Environment resolution={256} frames={1}>
        <Lightformer form="rect" intensity={6.2} position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[14, .72, 1]} />
        <Lightformer form="rect" intensity={6.75} position={[1, 3, 7]} rotation-x={-.34} scale={[15, .42, 1]} />
        <Lightformer form="rect" intensity={5.8} position={[1, 4.5, 6]} rotation-x={-.5} scale={[15, .38, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[-9, 2.5, 2]} rotation-y={Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={1.6} position={[9, 2.5, 2]} rotation-y={-Math.PI / 2} scale={[10, 2, 1]} />
        <Lightformer form="rect" intensity={.21} color="#ff273a" position={[0, 1.5, -9]} scale={[16, .35, 1]} />
        <Lightformer form="rect" intensity={1.8} color="#2fd8e8" position={[8, 1.2, -4]} rotation-y={-Math.PI / 2.4} scale={[10, 0.5, 1]} />
        <Lightformer form="rect" color="#8ebbdf" intensity={3.2} position={[0,1.6,8]} rotation-x={-.08} scale={[20,.33,1]} />
        <Lightformer form="rect" color="#e4f1ff" intensity={4.8} position={[0,3.7,-5]} rotation-x={.52} scale={[19,.35,1]} />
      </Environment>
      <Suspense fallback={null}>
        <ClockDriver onBeat={onBeat} onReady={onReady} />
        <Car />
        <SkidMarks />
        <TyreSmoke />
      </Suspense>
      <Floor tier={tier} />
      {tier !== 'low' && (
        <EffectComposer multisampling={2}>
          <Bloom mipmapBlur luminanceThreshold={1.15} intensity={.58} radius={.59} />
          <Vignette offset={0.25} darkness={0.75} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
