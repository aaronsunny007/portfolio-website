import * as THREE from 'three';

// The generator exports four complete hubs with axle centres in metres.
export const TYRE_R = 0.345;
const AXLES = { front: 1.485, rear: -1.34 };
const HALF_TRACK = { front: 0.79, rear: 0.805 };

export const WHEEL_DEFS = [
  { id: 'fl', front: true, side: -1 },
  { id: 'fr', front: true, side: 1 },
  { id: 'rl', front: false, side: -1 },
  { id: 'rr', front: false, side: 1 },
].map((w) => ({
  ...w,
  centre: new THREE.Vector3(w.side * HALF_TRACK[w.front ? 'front' : 'rear'], TYRE_R, w.front ? AXLES.front : AXLES.rear),
}));

export function wheelPivots(root) {
  return WHEEL_DEFS.map(w => {
    const pivot = root.getObjectByName('Wheel_' + w.id);
    if (!pivot) throw new Error('Missing wheel pivot for ' + w.id);
    pivot.rotation.order = 'YXZ';
    return { ...w, pivot };
  });
}
