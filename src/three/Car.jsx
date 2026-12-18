import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import Pilot from './Pilot';
import { useGLTF } from '@react-three/drei';
import * as THREE from 'three';
import { clock, carState } from './timeline';
import { drivePose } from './drive';
import { wheelPivots, TYRE_R, WHEEL_DEFS } from './wheels';
import { radialTexture } from './textures';

// A host that can't serve .glb can point at the same file under another name (window.__CAR_URL).
const URL = (typeof window !== 'undefined' && window.__CAR_URL) || `${import.meta.env.BASE_URL}models/sunny-m6.glb`;

export default function Car() {
  const { scene } = useGLTF(URL);
  const outer = useRef();
  const inner = useRef();
  const beam = useRef();

  const { model, wheels } = useMemo(() => {
    const m = scene.clone(true);
    m.traverse((o) => {
      if (!o.isMesh) return;
      o.castShadow = o.material.name !== 'Crystal';
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      mats.forEach((mat, i) => {
        if (mat.name === 'Obsidian') {
          const paint = new THREE.MeshPhysicalMaterial({
            name: 'Obsidian',
            color: '#161922',
            side: THREE.DoubleSide,
            metalness: 0.55,
            roughness: 0.205,
            clearcoat: 1,
            clearcoatRoughness: 0.095,
          });
          if (Array.isArray(o.material)) o.material[i] = paint;
          else o.material = paint;
        } else {
          if (mat.name === 'Crystal') {
            o.material = mat.clone();
            o.material.depthWrite = false;
            o.material.envMapIntensity = 0.58;
          }
        }
      });
    });
    return { model: m, wheels: wheelPivots(m) };
  }, [scene]);

  useFrame(() => {
    const p = drivePose(clock.t);
    const yaw = p.yaw;
    const roll = .018 * p.slip;
    const pitch = -.003;
    outer.current.position.set(p.x, 0, p.z);
    outer.current.rotation.y = yaw;
    inner.current.rotation.set(pitch, 0, roll);
    for (const w of wheels) {
      w.pivot.position.y = TYRE_R + pitch * w.centre.z - roll * w.centre.x;
      w.pivot.rotation.y = w.front ? p.steer : 0;
      w.pivot.rotation.x = ((w.front?p.frontRoll:p.rearRoll)/TYRE_R) % (2*Math.PI);
    }
    beam.current.intensity = BEAM;
    Object.assign(carState, { x: p.x, z: p.z, yaw, slip: p.slip, speed: p.speed, slipSpeed: p.slipSpeed });
  });

  return (
    <group ref={outer} position={[-20, 0, 0]}>
      <ContactShadows />
      <group ref={inner}>
        <primitive object={model} />
        <Pilot driving />
        <Plates />
        <pointLight position={[.31,1.33,.34]} intensity={.125} distance={1.08} color="#ffeada" />
        <pointLight position={[.75,1.24,-.32]} intensity={.155} distance={.86} color="#76ebff" />
        {/* headlights: real light on the wet floor */}
        <Headlights beam={beam} />
        <pointLight position={[0,.47,-2.65]} distance={3.5} color="#ff170b" intensity={.72} />
      </group>
    </group>
  );
}

function Plates() {
  const map=useMemo(()=>{
    const c=document.createElement('canvas');
    c.width=512;
    c.height=112;
    const g=c.getContext('2d');
    g.fillStyle='#111821';
    g.fillRect(0,0,512,112);
    g.font='italic 900 86px Arial';
    g.fillStyle='#d9eef8';
    g.fillText('SUNNY',74,88);
    g.fillStyle='#ff3135';
    g.fillRect(395,71,17,17);
    const tex=new THREE.CanvasTexture(c);
    tex.colorSpace=THREE.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  },[]);
  return [1,-1].map(s=><mesh key={s} position={s>0?[0,.41,2.481]:[0,.53,-2.462]} rotation-y={s>0?0:Math.PI}>
    <planeGeometry args={[.512,.112]} />
    <meshBasicMaterial map={map} toneMapped={false} />
  </mesh>);
}
const BEAM = 26;

/** A soft dark pool under each tyre, laid on the road and carried with the car's heading (not its pitch or roll), so the tyres sit on the wet surface. */
function ContactShadows() {
  const map = useMemo(() => radialTexture(64), []);
  return (
    <>
      <mesh position={[0,.004,0]} rotation-x={-Math.PI/2}>
        <planeGeometry args={[3.35,7.4]} />
        <meshBasicMaterial transparent opacity={.92} map={map} color="#000" depthWrite={false} toneMapped={false} />
      </mesh>
      {WHEEL_DEFS.map((w) => (
        <mesh key={w.id} position={[w.centre.x, 0.006, w.centre.z]} rotation-x={-Math.PI / 2} renderOrder={1}>
          <planeGeometry args={[0.62, 0.95]} />
          <meshBasicMaterial map={map} color="#000" transparent opacity={0.7} depthWrite={false} polygonOffset polygonOffsetFactor={-1} toneMapped={false} />
        </mesh>
      ))}
    </>
  );
}

function Headlights({ beam }) {
  const target = useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 0, 10);
    return o;
  }, []);
  return (
    <>
      <primitive object={target} />
      <spotLight
        ref={beam}
        position={[0, 0.7, 2.3]}
        target={target}
        color="#dcebff"
        intensity={BEAM}
        angle={0.36}
        penumbra={0.95}
        distance={15}
        decay={1.6}
      />
    </>
  );
}

useGLTF.preload(URL);
