import { useTrackWarmup } from './useTrackWarmup';
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { milestones } from '../content/profile';
import { N, RY, ROAD_W, U_END, GAP, LIP_X, FLY, ROLL, route, ramp, cpU, newFrame, ACCENT, view } from './journey';
import { routeTexture, radialTexture } from './textures';
import DriftCar from './DriftCar';
import Skyway from './Skyway';

const HW = ROAD_W / 2;
const COLD = new THREE.Color('#3a414c');
const HOT = new THREE.Color('#ff3b30');
const TEAL = '#1aa7ad';

// The cross-sections the road is built from: a slab with kerbs, a chamfered underside, and the lit lines on top.
const KERB = [0.3, 0.34, 0.4];
const SLAB = [
  [-HW + 0.12, 0.07, ...KERB], [-HW, 0.07, ...KERB], [-HW, -0.16, 0.1, 0.12, 0.15], [-HW * 0.9, -0.5, 0.05, 0.06, 0.08], [-HW * 0.5, -0.8, 0.03, 0.035, 0.05],
  [HW * 0.5, -0.8, 0.03, 0.035, 0.05], [HW * 0.9, -0.5, 0.05, 0.06, 0.08], [HW, -0.16, 0.1, 0.12, 0.15], [HW, 0.07, ...KERB], [HW - 0.12, 0.07, ...KERB],
];
const TOP = [[-HW + 0.12, 0.002], [HW - 0.12, 0.002]];
const EDGE_L = [[-HW + 0.02, 0.078], [-HW + 0.1, 0.078]];
const EDGE_R = [[HW - 0.1, 0.078], [HW - 0.02, 0.078]];
const HALO = [[-2.5, -0.9], [2.5, -0.9]];
const LIT = [[-0.06, 0.012], [0.06, 0.012]];
const LIT_GLOW = [[-0.45, 0.01], [0.45, 0.01]];

// The 3D markers and the chapter rail share the same six checkpoints.
export default function Route({ low, still }) {
  const group = useRef();
  const gates = useRef([]);
  useTrackWarmup(group, still);


  const tex = useMemo(() => routeTexture(), []);
  const glow = useMemo(() => radialTexture(), []);
  const geo = useMemo(() => {
    const total = low ? 260 : 400;
    const span = U_END - (GAP.u1 - GAP.u0);
    const A = [0, GAP.u0, Math.round((total * GAP.u0) / span)];
    const B = [GAP.u1, U_END, Math.round((total * (U_END - GAP.u1)) / span)];
    const both = [A, B];
    return {
      top: route.sweep(both, TOP),
      slab: route.sweep(both, SLAB, true),
      edgeL: route.sweep(both, EDGE_L),
      edgeR: route.sweep(both, EDGE_R),
      halo: route.sweep(both, HALO),
      lit: route.sweep(both, LIT),
      litGlow: route.sweep(both, LIT_GLOW),
      slipTop: ramp.sweep([[0, 1, 70]], [[-HW + 0.12, 0.002], [HW - 0.12, 0.002]]),
      slipSlab: ramp.sweep([[0, 1, 70]], SLAB, true),
      slipEdgeL: ramp.sweep([[0, 1, 70]], EDGE_L),
      slipEdgeR: ramp.sweep([[0, 1, 70]], EDGE_R),
    };
  }, [low]);
  useEffect(() => () => [tex, glow].forEach((t) => t.dispose()), [tex, glow]);
  useEffect(() => () => Object.values(geo).forEach((g) => g.dispose()), [geo]);

  // where each gate, mast and panel anchor sits (route space). The last entry is the ahead destination.
  const spots = useMemo(() => {
    const f = newFrame();
    return Array.from({ length: N + 1 }, (_, i) => {
      // the plan ahead is not on the route: it waits on the night road beyond the landing, and is never reached
      if (i < N) route.frame(cpU(i), f);
      else {
        f.p.set(LIP_X + FLY + ROLL + 16, -RY + 0.03, 0);
        f.lat.set(0, 0, 1);
        f.up.set(0, 1, 0);
      }

      const q = new THREE.Matrix4().makeBasis(f.lat.clone(), f.up.clone(), new THREE.Vector3().crossVectors(f.lat, f.up));
      return {
        p: f.p.clone(),
        q: new THREE.Quaternion().setFromRotationMatrix(q),
        color: new THREE.Color(i < N ? ACCENT[milestones[i].kind] : '#edeff2'),

      };
    });
  }, []);
  // the launch line and the landing line, across the road at each end of the gap
  const ends = useMemo(() => {
    const f = newFrame();
    return [GAP.u0, GAP.u1, 0.9985].map((u) => {
      route.frame(u, f);
      const q = new THREE.Matrix4().makeBasis(f.lat.clone(), f.up.clone(), new THREE.Vector3().crossVectors(f.lat, f.up));
      return { p: f.p.clone().addScaledVector(f.up, 0.085), q: new THREE.Quaternion().setFromRotationMatrix(q) };
    });
  }, []);

  const mats = useRef([]);
  useLayoutEffect(() => {
    mats.current = [];
    group.current.traverse((o) => {
      if (!o.material) return;
      o.material.userData.base = o.material.opacity;
      o.material.transparent = true;
      mats.current.push(o.material);
    });
  }, []);

  useFrame(() => {
    const w = view.ws;
    const g = group.current;
    g.visible = view.deckLight > 0.01;
    if (view.layer) {
      const on = w > .60 ? '1' : '0';
      if (view.layer.dataset.on !== on) view.layer.dataset.on=on;
    }
    if (view.wrap && view.wrap.style.getPropertyValue('--scrim') !== (1-.6*w).toFixed(3))
      view.wrap.style.setProperty('--scrim',(1-.6*w).toFixed(3));
    if (!g.visible) return;

    g.position.set(0, RY, view.zr);
    g.rotation.y = Math.PI / 2; // the route runs away from the camera, like the road
    mats.current.forEach((m) => (m.opacity = m.userData.base * view.deckLight));

    const u = view.driveU;
    // the route lights up behind the car
    geo.lit.setDrawRange(0, route.drawCount(geo.lit, u));
    geo.litGlow.setDrawRange(0, route.drawCount(geo.litGlow, u));

    for (let i = 0; i < N; i++) {
      const reached = u >= cpU(i) - 0.003;
      const col = gates.current[i].material.color;
      col.copy(i === view.sel ? HOT : reached ? spots[i].color : COLD);
    }
  });

  const flat = { transparent: true, depthWrite: false, side: THREE.DoubleSide };
  return (
    <>
      <group ref={group} visible={false}>
        {/* the glow under the road, then the slip road, then the route: slab, surface, kerb lines, the lit progress line */}
        <mesh geometry={geo.halo} renderOrder={1}>
          <meshBasicMaterial color={TEAL} opacity={0.12} blending={THREE.AdditiveBlending} {...flat} />
        </mesh>
        <mesh geometry={geo.slipSlab} renderOrder={2}>
          <meshBasicMaterial vertexColors opacity={1} {...flat} />
        </mesh>
        <mesh geometry={geo.slipTop} renderOrder={3}>
          <meshBasicMaterial map={tex} opacity={0.95} {...flat} />
        </mesh>
        {[geo.slipEdgeL, geo.slipEdgeR].map((e, i) => (
          <mesh key={i} geometry={e} renderOrder={4}>
            <meshBasicMaterial color={TEAL} opacity={0.7} {...flat} />
          </mesh>
        ))}
        <mesh geometry={geo.slab} renderOrder={2}>
          <meshBasicMaterial vertexColors opacity={1} {...flat} />
        </mesh>
        <mesh geometry={geo.top} renderOrder={3}>
          <meshBasicMaterial map={tex} opacity={1} {...flat} />
        </mesh>
        {[geo.edgeL, geo.edgeR].map((e, i) => (
          <mesh key={i} geometry={e} renderOrder={4}>
            <meshBasicMaterial color={i ? '#ef8b68' : '#91d8e0'} opacity={0.68} {...flat} />
          </mesh>
        ))}
        <mesh geometry={geo.litGlow} renderOrder={4}>
          <meshBasicMaterial color="#e10600" opacity={0.12} blending={THREE.AdditiveBlending} {...flat} />
        </mesh>
        <mesh geometry={geo.lit} renderOrder={5}>
          <meshBasicMaterial color="#ff3b30" opacity={0.9} {...flat} />
        </mesh>

        {/* launch line and landing line across the road, either side of the gap */}
        {ends.map((e, i) => (
          <mesh key={i} position={e.p} quaternion={e.q} renderOrder={6}>
            <boxGeometry args={[ROAD_W - 0.25, 0.012, 0.14]} />
            <meshBasicMaterial color={i === 1 ? '#1aa7ad' : '#edeff2'} opacity={0.8} {...flat} />
          </mesh>
        ))}

        <Skyway glow={glow} still={still} />
        {spots.slice(0, N).map((s, i) => (
          <mesh key={i} ref={(el) => (gates.current[i] = el)} position={s.p} quaternion={s.q} renderOrder={6}>
            <boxGeometry args={[ROAD_W - 0.25, 0.03, 0.058]} />
            <meshBasicMaterial opacity={0.85} {...flat} />
          </mesh>
        ))}
        {/* the future destination: a hollow marker, never lit and never reached */}
        <mesh position={[spots[N].p.x, spots[N].p.y + 0.04, spots[N].p.z]} rotation-x={-Math.PI / 2} renderOrder={6}>
          <ringGeometry args={[0.7, 0.82, 40]} />
          <meshBasicMaterial color="#edeff2" opacity={0.45} {...flat} />
        </mesh>
      </group>
      <Suspense fallback={null}>
        <DriftCar low={low} still={still} />
      </Suspense>
    </>
  );
}
